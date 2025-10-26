/**
 * Structured Data Types
 * Phase 8: Source Intelligence - Week 2
 *
 * Type definitions for structured data audit and Schema.org validation
 */

// =====================================================
// Core Types
// =====================================================

/**
 * Markup format
 */
export type MarkupFormat = 'json-ld' | 'microdata' | 'rdfa';

/**
 * Common Schema.org types
 */
export type SchemaType =
  | 'Article'
  | 'BlogPosting'
  | 'NewsArticle'
  | 'Product'
  | 'Organization'
  | 'LocalBusiness'
  | 'Person'
  | 'WebPage'
  | 'WebSite'
  | 'BreadcrumbList'
  | 'FAQPage'
  | 'HowTo'
  | 'Recipe'
  | 'Review'
  | 'Event'
  | 'VideoObject'
  | 'ImageObject'
  | 'Other';

/**
 * Validation error
 */
export interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
  schemaType?: string;
}

/**
 * Structured Data Audit (application interface, camelCase)
 */
export interface StructuredDataAudit {
  id: string;
  organizationId: string;

  // URL Information
  url: string;
  pageTitle?: string;

  // Structured Data Content
  schemaType?: SchemaType;
  jsonLd?: Record<string, unknown>; // Parsed JSON-LD object
  markupFormat?: MarkupFormat;

  // Validation Results
  isValid: boolean;
  validationErrors: ValidationError[];
  validationWarnings: ValidationError[];

  // Quality Metrics
  qualityScore?: number; // 0-100
  completenessScore?: number; // 0-100 (required fields)
  richnessScore?: number; // 0-100 (optional fields)

  // Audit Metadata
  auditDate: string; // ISO timestamp
  lastChecked: string; // ISO timestamp
  auditVersion: string; // Algorithm version
  metadata?: Record<string, unknown>;

  // Timestamps
  createdAt: string;
  updatedAt: string;
}

/**
 * Structured Data Audit Row (database row, snake_case)
 */
export interface StructuredDataAuditRow {
  id: string;
  organization_id: string;

  url: string;
  page_title?: string;

  schema_type?: string;
  json_ld?: Record<string, unknown>;
  markup_format?: string;

  is_valid: boolean;
  validation_errors: ValidationError[];
  validation_warnings: ValidationError[];

  quality_score?: number;
  completeness_score?: number;
  richness_score?: number;

  audit_date: string;
  last_checked: string;
  audit_version: string;
  metadata?: Record<string, unknown>;

  created_at: string;
  updated_at: string;
}

// =====================================================
// Extraction Result Types
// =====================================================

/**
 * Extracted structured data from a URL
 */
export interface ExtractedStructuredData {
  url: string;
  pageTitle: string;
  items: Array<{
    schemaType: SchemaType;
    data: Record<string, unknown>;
    format: MarkupFormat;
  }>;
}

/**
 * JSON-LD extraction result
 */
export interface JsonLdExtractionResult {
  found: boolean;
  items: Array<{
    type: string | string[]; // @type field
    data: Record<string, unknown>; // Full JSON-LD object
  }>;
}

// =====================================================
// Validation Result Types
// =====================================================

/**
 * Schema.org validation result
 */
export interface SchemaValidationResult {
  isValid: boolean;
  schemaType: SchemaType;
  errors: ValidationError[];
  warnings: ValidationError[];
  requiredFieldsPresent: string[];
  requiredFieldsMissing: string[];
  optionalFieldsPresent: string[];
  completenessScore: number; // 0-100
  richnessScore: number; // 0-100
}

/**
 * Aggregate audit result for multiple URLs
 */
export interface AggregateAuditResult {
  organizationId: string;

  // Overall Metrics
  totalPages: number;
  pagesWithStructuredData: number;
  pagesWithoutStructuredData: number;
  coveragePercentage: number; // 0-100

  // Validation Metrics
  validPages: number;
  invalidPages: number;
  validationRate: number; // 0-100

  // Quality Metrics
  averageQualityScore: number; // 0-100
  averageCompletenessScore: number; // 0-100
  averageRichnessScore: number; // 0-100

  // Schema Type Distribution
  schemaTypeDistribution: Array<{
    schemaType: SchemaType;
    count: number;
    percentage: number;
  }>;

  // Error Summary
  commonErrors: Array<{
    field: string;
    message: string;
    count: number;
  }>;

  // Recommendations
  recommendations: string[];
}

// =====================================================
// Input Types (DTOs)
// =====================================================

/**
 * Create audit input
 */
export interface CreateAuditInput {
  organizationId: string;
  url: string;
  pageTitle?: string;
  schemaType?: SchemaType;
  jsonLd?: Record<string, unknown>;
  markupFormat?: MarkupFormat;
  isValid: boolean;
  validationErrors: ValidationError[];
  validationWarnings: ValidationError[];
  qualityScore?: number;
  completenessScore?: number;
  richnessScore?: number;
  metadata?: Record<string, unknown>;
}

/**
 * Update audit input
 */
export interface UpdateAuditInput {
  pageTitle?: string;
  schemaType?: SchemaType;
  jsonLd?: Record<string, unknown>;
  isValid?: boolean;
  validationErrors?: ValidationError[];
  validationWarnings?: ValidationError[];
  qualityScore?: number;
  completenessScore?: number;
  richnessScore?: number;
  lastChecked?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Audit multiple URLs input
 */
export interface AuditUrlsInput {
  organizationId: string;
  urls: string[];
  options?: {
    validateSchema?: boolean; // Default: true
    extractAll?: boolean; // Extract all schema types (default: first only)
    timeout?: number; // Timeout per URL in ms (default: 10000)
  };
}

/**
 * Audit filters
 */
export interface AuditFilters {
  organizationId: string;
  schemaType?: SchemaType;
  isValid?: boolean;
  minQualityScore?: number;
  limit?: number;
  offset?: number;
}

// =====================================================
// Schema.org Schema Definitions
// =====================================================

/**
 * Required fields for common Schema.org types
 */
export const SCHEMA_REQUIRED_FIELDS: Record<string, string[]> = {
  Article: ['@type', 'headline', 'author', 'datePublished'],
  BlogPosting: ['@type', 'headline', 'author', 'datePublished'],
  NewsArticle: ['@type', 'headline', 'author', 'datePublished'],
  Product: ['@type', 'name', 'image', 'description'],
  Organization: ['@type', 'name'],
  LocalBusiness: ['@type', 'name', 'address'],
  Person: ['@type', 'name'],
  WebPage: ['@type', 'name'],
  WebSite: ['@type', 'name', 'url'],
  BreadcrumbList: ['@type', 'itemListElement'],
  FAQPage: ['@type', 'mainEntity'],
  HowTo: ['@type', 'name', 'step'],
  Recipe: ['@type', 'name', 'recipeIngredient', 'recipeInstructions'],
  Review: ['@type', 'itemReviewed', 'reviewRating', 'author'],
  Event: ['@type', 'name', 'startDate', 'location'],
  VideoObject: ['@type', 'name', 'description', 'thumbnailUrl', 'uploadDate'],
  ImageObject: ['@type', 'contentUrl'],
};

/**
 * Recommended optional fields for common Schema.org types
 */
export const SCHEMA_OPTIONAL_FIELDS: Record<string, string[]> = {
  Article: ['image', 'dateModified', 'description', 'publisher', 'mainEntityOfPage'],
  BlogPosting: ['image', 'dateModified', 'description', 'publisher'],
  NewsArticle: ['image', 'dateModified', 'description', 'publisher'],
  Product: ['offers', 'aggregateRating', 'review', 'brand', 'sku'],
  Organization: ['url', 'logo', 'description', 'address', 'contactPoint'],
  LocalBusiness: ['telephone', 'priceRange', 'openingHours', 'geo'],
  Person: ['jobTitle', 'worksFor', 'url', 'image'],
  WebPage: ['description', 'url', 'image'],
  WebSite: ['description', 'publisher', 'potentialAction'],
  BreadcrumbList: [],
  FAQPage: [],
  HowTo: ['image', 'totalTime', 'tool', 'supply'],
  Recipe: ['image', 'recipeYield', 'prepTime', 'cookTime', 'nutrition'],
  Review: ['datePublished', 'reviewBody'],
  Event: ['endDate', 'description', 'image', 'organizer'],
  VideoObject: ['duration', 'embedUrl', 'contentUrl'],
  ImageObject: ['url', 'caption'],
};

// =====================================================
// Error Types
// =====================================================

export type StructuredDataErrorCode =
  | 'EXTRACTION_FAILED'
  | 'VALIDATION_FAILED'
  | 'INVALID_JSON_LD'
  | 'INVALID_SCHEMA_TYPE'
  | 'AUDIT_NOT_FOUND'
  | 'DATABASE_ERROR'
  | 'URL_FETCH_ERROR';

export class StructuredDataError extends Error {
  constructor(
    public code: StructuredDataErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'StructuredDataError';
  }
}

export function createStructuredDataError(
  code: StructuredDataErrorCode,
  message: string
): StructuredDataError {
  return new StructuredDataError(code, message);
}

// =====================================================
// Helper Functions
// =====================================================

/**
 * Normalize Schema.org type (handle variations)
 */
export function normalizeSchemaType(type: string | string[]): SchemaType {
  // Handle array of types (take first)
  const typeStr = Array.isArray(type) ? type[0] : type;

  // Remove schema.org prefix if present
  const cleaned = typeStr.replace(/^https?:\/\/schema\.org\//, '');

  // Map to known types
  const knownTypes: SchemaType[] = [
    'Article',
    'BlogPosting',
    'NewsArticle',
    'Product',
    'Organization',
    'LocalBusiness',
    'Person',
    'WebPage',
    'WebSite',
    'BreadcrumbList',
    'FAQPage',
    'HowTo',
    'Recipe',
    'Review',
    'Event',
    'VideoObject',
    'ImageObject',
  ];

  if (knownTypes.includes(cleaned as SchemaType)) {
    return cleaned as SchemaType;
  }

  return 'Other';
}

/**
 * Check if field exists in JSON-LD data (handles nested paths)
 */
export function hasField(data: Record<string, unknown>, fieldPath: string): boolean {
  const parts = fieldPath.split('.');
  let current: any = data;

  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return false;
    }
  }

  return current !== undefined && current !== null;
}
