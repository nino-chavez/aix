'use client';

/**
 * Brand Context
 * Global state management for multi-brand support
 * Manages selected brand across the application
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type { Brand, BrandGroup, BrandContextValue } from '@/types/brands';
import { createClient } from '@/lib/supabase/client';

const BrandContext = createContext<BrandContextValue | undefined>(undefined);

const SELECTED_BRAND_KEY = 'aiq_selected_brand_id';
const SELECTED_GROUP_KEY = 'aiq_selected_group_id';
const BRAND_CACHE_KEY = 'aiq_brands_cache';
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

interface BrandProviderProps {
  children: React.ReactNode;
  initialBrands?: Brand[];
  initialGroups?: BrandGroup[];
}

export function BrandProvider({ children, initialBrands = [], initialGroups = [] }: BrandProviderProps) {
  const [brands, setBrands] = useState<Brand[]>(initialBrands);
  const [groups, setGroups] = useState<BrandGroup[]>(initialGroups);
  const [selectedBrand, setSelectedBrandState] = useState<Brand | null>(null);
  const [selectedGroup, setSelectedGroupState] = useState<BrandGroup | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);
  
  // Refs to prevent concurrent calls
  const loadingGroupsRef = useRef(false);
  const initializedRef = useRef(false);

  // Lazy-load Supabase client only when needed and only in browser
  const getSupabaseClient = React.useCallback(() => {
    if (typeof window === 'undefined') {
      throw new Error('Supabase client can only be created in browser environment');
    }
    return createClient();
  }, []);

  // Load brands from database
  const loadBrands = useCallback(async () => {
    try {
      setIsLoading(true);

      // Check if we're in a browser environment
      if (typeof window === 'undefined') {
        return initialBrands;
      }

      // Check cache first
      try {
        const cachedData = localStorage.getItem(BRAND_CACHE_KEY);
        if (cachedData) {
          const { brands: cachedBrands, timestamp } = JSON.parse(cachedData);
          if (Date.now() - timestamp < CACHE_DURATION) {
            setBrands(cachedBrands);
            return cachedBrands;
          }
        }
      } catch (cacheError) {
        // Ignore cache errors
        console.warn('Cache read error:', cacheError);
      }

      // Get Supabase client (lazy-loaded)
      const supabase = getSupabaseClient();

      // Check authentication first
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        console.warn('No session found, skipping brand load');
        return [];
      }

      // Get selected client engagement from context if available
      // This allows filtering brands by engagement
      let clientEngagementId: string | null = null;
      try {
        // Try to get from localStorage (set by ClientEngagementContext)
        const storedEngagementId = localStorage.getItem('aiq_selected_client_engagement_id');
        if (storedEngagementId) {
          clientEngagementId = storedEngagementId;
        }
      } catch {
        // Ignore localStorage errors
      }

      // Fetch from database
      // RLS policies will automatically filter by org_id
      let brandsQuery = supabase
        .from('brand_definitions')
        .select('*')
        .eq('is_active', true);

      // Filter by client engagement if one is selected
      if (clientEngagementId) {
        brandsQuery = brandsQuery.eq('client_engagement_id', clientEngagementId);
      }

      const { data: brandsData, error: brandsError } = await brandsQuery
        .order('brand_name', { ascending: true });

      if (brandsError) {
        // Log detailed error for debugging
        console.error('Error loading brands:', {
          message: brandsError.message,
          details: brandsError.details,
          hint: brandsError.hint,
          code: brandsError.code,
        });
        throw brandsError;
      }

      const fetchedBrands = brandsData || [];
      setBrands(fetchedBrands);

      // Update cache
      try {
        localStorage.setItem(BRAND_CACHE_KEY, JSON.stringify({
          brands: fetchedBrands,
          timestamp: Date.now(),
        }));
      } catch (cacheError) {
        // Ignore cache write errors
        console.warn('Cache write error:', cacheError);
      }

      return fetchedBrands;
    } catch (error) {
      console.error('Error loading brands:', error);
      // Return empty array on error to prevent breaking the UI
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [getSupabaseClient, initialBrands]);

  // Load groups from database
  const loadGroups = useCallback(async () => {
    // Prevent concurrent calls
    if (loadingGroupsRef.current) {
      return;
    }

    // Check if we're in a browser environment
    if (typeof window === 'undefined') {
      return;
    }

    loadingGroupsRef.current = true;
    setIsLoadingGroups(true);

    try {
      // Get Supabase client (lazy-loaded)
      const supabase = getSupabaseClient();

      // Check authentication first
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        console.warn('No session found, skipping brand groups load');
        setGroups([]);
        return;
      }

      const { data: groupsData, error: groupsError } = await supabase
        .from('brand_groups')
        .select('*')
        .order('name', { ascending: true });

      if (groupsError) {
        console.error('Error loading brand groups:', {
          message: groupsError.message,
          details: groupsError.details,
          hint: groupsError.hint,
          code: groupsError.code,
        });
        // Don't throw - allow UI to continue without groups
        // Set empty array to prevent retries
        setGroups([]);
        return;
      }

      setGroups(groupsData || []);
    } catch (error) {
      console.error('Error loading brand groups:', error);
      // Set empty array to prevent retries
      setGroups([]);
    } finally {
      loadingGroupsRef.current = false;
      setIsLoadingGroups(false);
    }
  }, [getSupabaseClient]);

  // Refresh brands (clear cache and reload)
  const refreshBrands = useCallback(async () => {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      // Reset loading refs to allow fresh loads
      loadingGroupsRef.current = false;
      localStorage.removeItem(BRAND_CACHE_KEY);
      await Promise.all([loadBrands(), loadGroups()]);
    } catch (error) {
      console.error('Error refreshing brands:', error);
    }
  }, [loadBrands, loadGroups]);

  // Set selected brand and persist to localStorage + URL
  const setSelectedBrand = useCallback((brand: Brand | null) => {
    setSelectedBrandState(brand);
    // Clear group selection when selecting a brand
    if (brand) {
      setSelectedGroupState(null);
      localStorage.removeItem(SELECTED_GROUP_KEY);
    }
    if (brand) {
      localStorage.setItem(SELECTED_BRAND_KEY, brand.id);
      // Update URL parameter
      const url = new URL(window.location.href);
      url.searchParams.set('brand', brand.id);
      url.searchParams.delete('group');
      window.history.replaceState({}, '', url.toString());
    } else {
      localStorage.removeItem(SELECTED_BRAND_KEY);
      // Remove URL parameter
      const url = new URL(window.location.href);
      url.searchParams.delete('brand');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  // Set selected group and persist to localStorage + URL
  const setSelectedGroup = useCallback((group: BrandGroup | null) => {
    setSelectedGroupState(group);
    // Clear brand selection when selecting a group
    if (group) {
      setSelectedBrandState(null);
      localStorage.removeItem(SELECTED_BRAND_KEY);
    }
    if (group) {
      localStorage.setItem(SELECTED_GROUP_KEY, group.id);
      // Update URL parameter
      const url = new URL(window.location.href);
      url.searchParams.set('group', group.id);
      url.searchParams.delete('brand');
      window.history.replaceState({}, '', url.toString());
    } else {
      localStorage.removeItem(SELECTED_GROUP_KEY);
      // Remove URL parameter
      const url = new URL(window.location.href);
      url.searchParams.delete('group');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  // Set selected brand by ID
  const setSelectedBrandId = useCallback((brandId: string | null) => {
    if (!brandId) {
      setSelectedBrand(null);
      return;
    }

    const brand = brands.find(b => b.id === brandId);
    if (brand) {
      setSelectedBrand(brand);
    }
  }, [brands, setSelectedBrand]);

  // Initialize: Load brands and restore selected brand
  useEffect(() => {
    // Only run in browser
    if (typeof window === 'undefined') {
      return;
    }

    // Prevent multiple initializations
    if (initializedRef.current) {
      return;
    }

    const initialize = async () => {
      try {
        initializedRef.current = true;
        
        // Load brands and groups
        const loadedBrands = await loadBrands();
        await loadGroups();

        // Restore selected brand or group from URL or localStorage
        const urlParams = new URLSearchParams(window.location.search);
        const urlBrandId = urlParams.get('brand');
        const urlGroupId = urlParams.get('group');
        const storedBrandId = localStorage.getItem(SELECTED_BRAND_KEY);
        const storedGroupId = localStorage.getItem(SELECTED_GROUP_KEY);
        
        // Prefer URL params over localStorage
        const brandIdToRestore = urlBrandId || storedBrandId;
        const groupIdToRestore = urlGroupId || storedGroupId;

        // Restore group if specified (takes precedence over brand)
        if (groupIdToRestore && groups.length > 0) {
          const groupToSelect = groups.find(g => g.id === groupIdToRestore);
          if (groupToSelect) {
            setSelectedGroupState(groupToSelect);
          }
        } else if (brandIdToRestore && loadedBrands.length > 0) {
          const brandToSelect = loadedBrands.find(b => b.id === brandIdToRestore);
          if (brandToSelect) {
            setSelectedBrandState(brandToSelect);
          }
        }
      } catch (error) {
        console.error('Error initializing brand context:', error);
        initializedRef.current = false; // Allow retry on error
      }
    };

    initialize();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty deps - only run once on mount

  const value: BrandContextValue = {
    selectedBrand,
    selectedBrandId: selectedBrand?.id || null,
    selectedGroup,
    brands,
    groups,
    isLoading,
    setSelectedBrand,
    setSelectedBrandId,
    setSelectedGroup,
    refreshBrands,
  };

  return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>;
}

export function useBrand() {
  const context = useContext(BrandContext);
  if (context === undefined) {
    throw new Error('useBrand must be used within a BrandProvider');
  }
  return context;
}

/**
 * Optional hook for components that may or may not have BrandProvider
 */
export function useOptionalBrand() {
  return useContext(BrandContext);
}
