'use client';

/**
 * Client Engagement Context
 * Global state management for client engagement selection
 * Manages selected client engagement across the application
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type { ClientEngagement, ClientEngagementContextValue } from '@/types/client-engagement';
import { getActiveClientEngagements } from '@/app/actions/client-engagements';

const ClientEngagementContext = createContext<ClientEngagementContextValue | undefined>(undefined);

const SELECTED_ENGAGEMENT_KEY = 'aiq_selected_client_engagement_id';
const ENGAGEMENT_CACHE_KEY = 'aiq_client_engagements_cache';
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

interface ClientEngagementProviderProps {
  children: React.ReactNode;
  initialEngagements?: ClientEngagement[];
}

export function ClientEngagementProvider({
  children,
  initialEngagements = [],
}: ClientEngagementProviderProps) {
  const [engagements, setEngagements] = useState<ClientEngagement[]>(initialEngagements);
  const [selectedEngagement, setSelectedEngagementState] = useState<ClientEngagement | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const initializedRef = useRef(false);

  // Load engagements from server
  const loadEngagements = useCallback(async () => {
    try {
      setIsLoading(true);

      // Check if we're in a browser environment
      if (typeof window === 'undefined') {
        return initialEngagements;
      }

      // Check cache first
      try {
        const cachedData = localStorage.getItem(ENGAGEMENT_CACHE_KEY);
        if (cachedData) {
          const { engagements: cachedEngagements, timestamp } = JSON.parse(cachedData);
          if (Date.now() - timestamp < CACHE_DURATION) {
            setEngagements(cachedEngagements);
            return cachedEngagements;
          }
        }
      } catch (cacheError) {
        // Ignore cache errors
        console.warn('Cache read error:', cacheError);
      }

      // Fetch from server
      const result = await getActiveClientEngagements();

      if (!result.success || !result.data) {
        console.error('Failed to load client engagements:', result.error);
        return initialEngagements;
      }

      const fetchedEngagements = result.data;
      setEngagements(fetchedEngagements);

      // Update cache
      try {
        localStorage.setItem(ENGAGEMENT_CACHE_KEY, JSON.stringify({
          engagements: fetchedEngagements,
          timestamp: Date.now(),
        }));
      } catch (cacheError) {
        // Ignore cache write errors
        console.warn('Cache write error:', cacheError);
      }

      return fetchedEngagements;
    } catch (error) {
      console.error('Error loading client engagements:', error);
      return initialEngagements;
    } finally {
      setIsLoading(false);
    }
  }, [initialEngagements]);

  // Refresh engagements (clear cache and reload)
  const refreshEngagements = useCallback(async () => {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      localStorage.removeItem(ENGAGEMENT_CACHE_KEY);
      await loadEngagements();
    } catch (error) {
      console.error('Error refreshing client engagements:', error);
    }
  }, [loadEngagements]);

  // Set selected engagement and persist to localStorage + URL
  const setSelectedEngagement = useCallback((engagement: ClientEngagement | null) => {
    setSelectedEngagementState(engagement);
    if (engagement) {
      localStorage.setItem(SELECTED_ENGAGEMENT_KEY, engagement.id);
      // Update URL parameter
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('engagement', engagement.id);
        window.history.replaceState({}, '', url.toString());
      }
    } else {
      localStorage.removeItem(SELECTED_ENGAGEMENT_KEY);
      // Remove URL parameter
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.delete('engagement');
        window.history.replaceState({}, '', url.toString());
      }
    }
  }, []);

  // Set selected engagement by ID
  const setSelectedEngagementId = useCallback((engagementId: string | null) => {
    if (!engagementId) {
      setSelectedEngagement(null);
      return;
    }

    const engagement = engagements.find(e => e.id === engagementId);
    if (engagement) {
      setSelectedEngagement(engagement);
    } else {
      // Engagement not found in current list, try loading it
      console.warn('Engagement not found in list, attempting to load...');
    }
  }, [engagements, setSelectedEngagement]);

  // Initialize: Load engagements and restore selected engagement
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
        
        // Load engagements
        const loadedEngagements = await loadEngagements();

        // Restore selected engagement from URL or localStorage
        const urlParams = new URLSearchParams(window.location.search);
        const urlEngagementId = urlParams.get('engagement');
        const storedEngagementId = localStorage.getItem(SELECTED_ENGAGEMENT_KEY);
        
        // Prefer URL params over localStorage
        const engagementIdToRestore = urlEngagementId || storedEngagementId;

        if (engagementIdToRestore && loadedEngagements.length > 0) {
          const engagementToSelect = loadedEngagements.find(e => e.id === engagementIdToRestore);
          if (engagementToSelect) {
            setSelectedEngagementState(engagementToSelect);
          } else {
            // If stored engagement not found, select first active engagement
            // or clear selection if none exist
            if (loadedEngagements.length > 0) {
              setSelectedEngagementState(loadedEngagements[0]);
            }
          }
        } else if (loadedEngagements.length > 0) {
          // No stored selection, default to first engagement
          setSelectedEngagementState(loadedEngagements[0]);
        }
      } catch (error) {
        console.error('Error initializing client engagement context:', error);
        initializedRef.current = false; // Allow retry on error
      }
    };

    initialize();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty deps - only run once on mount

  const value: ClientEngagementContextValue = {
    selectedEngagement,
    selectedEngagementId: selectedEngagement?.id || null,
    engagements,
    isLoading,
    setSelectedEngagement,
    setSelectedEngagementId,
    refreshEngagements,
  };

  return (
    <ClientEngagementContext.Provider value={value}>
      {children}
    </ClientEngagementContext.Provider>
  );
}

export function useClientEngagement() {
  const context = useContext(ClientEngagementContext);
  if (context === undefined) {
    throw new Error('useClientEngagement must be used within a ClientEngagementProvider');
  }
  return context;
}

/**
 * Optional hook for components that may or may not have ClientEngagementProvider
 */
export function useOptionalClientEngagement() {
  return useContext(ClientEngagementContext);
}

