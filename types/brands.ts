/**
 * Brand and Brand Group Types
 * Types for multi-brand support in consultant workflows
 */

export type ClientType = 'direct' | 'consulting_client' | 'competitor' | 'other';

export interface Brand {
  id: string;
  org_id: string;
  brand_name: string;
  aliases?: string[];
  is_your_brand: boolean;
  is_competitor: boolean;
  category?: string;
  domain?: string;
  description?: string;
  industry_category?: string;
  client_type?: ClientType;
  is_active: boolean;
  logo_url?: string;
  website_url?: string;
  notes?: string;
  metadata?: Record<string, unknown>;
  created_by?: string;
  client_engagement_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface BrandGroup {
  id: string;
  org_id: string;
  name: string;
  description?: string;
  color?: string; // Hex color (e.g., "#5B7CFF")
  icon?: string;
  metadata?: Record<string, unknown>;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface BrandGroupMember {
  brand_group_id: string;
  brand_id: string;
  added_at: string;
  added_by?: string;
}

export interface BrandWithGroups extends Brand {
  groups: Array<{
    group_id: string;
    group_name: string;
    group_color?: string;
  }>;
}

/**
 * Brand selector context value
 */
export interface BrandContextValue {
  selectedBrand: Brand | null;
  selectedBrandId: string | null;
  selectedGroup: BrandGroup | null;
  brands: Brand[];
  groups: BrandGroup[];
  isLoading: boolean;
  setSelectedBrand: (brand: Brand | null) => void;
  setSelectedBrandId: (brandId: string | null) => void;
  setSelectedGroup: (group: BrandGroup | null) => void;
  refreshBrands: () => Promise<void>;
}

/**
 * Portfolio view mode
 */
export type ViewMode = 'single-brand' | 'portfolio' | 'group';

export interface PortfolioViewOptions {
  mode: ViewMode;
  brandId?: string | null; // For single-brand view
  groupId?: string | null; // For group view
}

/**
 * Industry categories (taxonomy)
 */
export const INDUSTRY_CATEGORIES = [
  'Electronics Retail',
  'Jewelry & Luxury',
  'Healthcare & Pharmaceuticals',
  'B2B SaaS',
  'Professional Services',
  'E-commerce',
  'Financial Services',
  'Technology',
  'Consumer Goods',
  'Hospitality & Travel',
  'Automotive',
  'Real Estate',
  'Food & Beverage',
  'Education',
  'Media & Entertainment',
  'Other',
] as const;

export type IndustryCategory = typeof INDUSTRY_CATEGORIES[number];

/**
 * Brand statistics for portfolio view
 */
export interface BrandStats {
  brand_id: string;
  brand_name: string;
  query_count: number;
  citation_count: number;
  avg_aiq_score?: number;
  last_query_date?: string;
}
