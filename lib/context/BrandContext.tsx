'use client';

/**
 * Brand Context
 * Global state management for multi-brand support
 * Manages selected brand across the application
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Brand, BrandGroup, BrandContextValue } from '@/types/brands';
import { createClient } from '@/lib/supabase/client';

const BrandContext = createContext<BrandContextValue | undefined>(undefined);

const SELECTED_BRAND_KEY = 'aiq_selected_brand_id';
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
  const [isLoading, setIsLoading] = useState(false);

  const supabase = createClient();

  // Load brands from database
  const loadBrands = useCallback(async () => {
    try {
      setIsLoading(true);

      // Check cache first
      const cachedData = localStorage.getItem(BRAND_CACHE_KEY);
      if (cachedData) {
        const { brands: cachedBrands, timestamp } = JSON.parse(cachedData);
        if (Date.now() - timestamp < CACHE_DURATION) {
          setBrands(cachedBrands);
          return cachedBrands;
        }
      }

      // Fetch from database
      const { data: brandsData, error: brandsError } = await supabase
        .from('brand_definitions')
        .select('*')
        .eq('is_active', true)
        .order('brand_name', { ascending: true });

      if (brandsError) throw brandsError;

      const fetchedBrands = brandsData || [];
      setBrands(fetchedBrands);

      // Update cache
      localStorage.setItem(BRAND_CACHE_KEY, JSON.stringify({
        brands: fetchedBrands,
        timestamp: Date.now(),
      }));

      return fetchedBrands;
    } catch (error) {
      console.error('Error loading brands:', error);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [supabase]);

  // Load groups from database
  const loadGroups = useCallback(async () => {
    try {
      const { data: groupsData, error: groupsError } = await supabase
        .from('brand_groups')
        .select('*')
        .order('name', { ascending: true });

      if (groupsError) throw groupsError;

      setGroups(groupsData || []);
    } catch (error) {
      console.error('Error loading brand groups:', error);
    }
  }, [supabase]);

  // Refresh brands (clear cache and reload)
  const refreshBrands = useCallback(async () => {
    localStorage.removeItem(BRAND_CACHE_KEY);
    await Promise.all([loadBrands(), loadGroups()]);
  }, [loadBrands, loadGroups]);

  // Set selected brand and persist to localStorage + URL
  const setSelectedBrand = useCallback((brand: Brand | null) => {
    setSelectedBrandState(brand);
    if (brand) {
      localStorage.setItem(SELECTED_BRAND_KEY, brand.id);
      // Update URL parameter
      const url = new URL(window.location.href);
      url.searchParams.set('brand', brand.id);
      window.history.replaceState({}, '', url.toString());
    } else {
      localStorage.removeItem(SELECTED_BRAND_KEY);
      // Remove URL parameter
      const url = new URL(window.location.href);
      url.searchParams.delete('brand');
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
    const initialize = async () => {
      // Load brands and groups
      const loadedBrands = await loadBrands();
      await loadGroups();

      // Restore selected brand from URL or localStorage
      const urlParams = new URLSearchParams(window.location.search);
      const urlBrandId = urlParams.get('brand');
      const storedBrandId = localStorage.getItem(SELECTED_BRAND_KEY);
      const brandIdToRestore = urlBrandId || storedBrandId;

      if (brandIdToRestore && loadedBrands.length > 0) {
        const brandToSelect = loadedBrands.find(b => b.id === brandIdToRestore);
        if (brandToSelect) {
          setSelectedBrandState(brandToSelect);
        }
      }
    };

    initialize();
  }, [loadBrands, loadGroups]);

  const value: BrandContextValue = {
    selectedBrand,
    selectedBrandId: selectedBrand?.id || null,
    brands,
    groups,
    isLoading,
    setSelectedBrand,
    setSelectedBrandId,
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
