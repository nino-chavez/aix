/**
 * Client Engagement Types
 * Types for multi-client consultant workflow support
 */

export type ClientEngagementStatus = 'active' | 'archived' | 'completed';

export interface ClientEngagement {
  id: string;
  org_id: string;
  name: string;
  client_domain?: string | null;
  industry_category?: string | null;
  status: ClientEngagementStatus;
  engagement_start_date?: string | null;
  engagement_end_date?: string | null;
  notes?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateClientEngagementInput {
  name: string;
  client_domain?: string;
  industry_category?: string;
  engagement_start_date?: string;
  engagement_end_date?: string;
  notes?: string;
}

export interface UpdateClientEngagementInput {
  name?: string;
  client_domain?: string;
  industry_category?: string;
  status?: ClientEngagementStatus;
  engagement_start_date?: string;
  engagement_end_date?: string;
  notes?: string;
}

export interface ClientEngagementWithStats extends ClientEngagement {
  brand_count?: number;
  query_count?: number;
  last_activity_date?: string | null;
}

/**
 * Client engagement context value for React context
 */
export interface ClientEngagementContextValue {
  selectedEngagement: ClientEngagement | null;
  selectedEngagementId: string | null;
  engagements: ClientEngagement[];
  isLoading: boolean;
  setSelectedEngagement: (engagement: ClientEngagement | null) => void;
  setSelectedEngagementId: (engagementId: string | null) => void;
  refreshEngagements: () => Promise<void>;
}

