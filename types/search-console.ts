/**
 * TypeScript types for Google Search Console integration
 */

export interface SearchConsoleConfig {
  id: string;
  organization_id: string;
  property_url: string;
  is_active: boolean;
  last_synced_at: string | null;
  sync_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface SearchConsoleQuery {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number; // Click-through rate
  position: number; // Average position
  date: string; // ISO date string
}

export interface SearchConsoleData {
  queries: SearchConsoleQuery[];
  totalClicks: number;
  totalImpressions: number;
  averageCtr: number;
  averagePosition: number;
  dateRange: {
    start: string;
    end: string;
  };
}

export interface SearchConsoleIntegrationInput {
  organizationId: string;
  propertyUrl: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

export interface SearchConsoleIntegrationResult {
  organizationId: string;
  propertyUrl: string;
  data: SearchConsoleData;
  dateRange: {
    start: Date;
    end: Date;
  };
  analyzedAt: Date;
}

export interface SearchConsoleProperty {
  siteUrl: string;
  permissionLevel: string;
}

