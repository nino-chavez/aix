/**
 * Type definitions for Structured Data Audit (Feature 7)
 *
 * Schema.org detection, entity extraction, and content readiness scoring
 */

/**
 * Schema.org types to detect
 */
export type SchemaType =
  | 'Organization'
  | 'Product'
  | 'Article'
  | 'BlogPosting'
  | 'NewsArticle'
  | 'FAQPage'
  | 'HowTo'
  | 'Person'
  | 'Place'
  | 'Event'
  | 'Review'
  | 'Recipe'
  | 'VideoObject'
  | 'ImageObject'
  | 'WebPage'
  | 'WebSite'
  | 'BreadcrumbList'
  | 'ItemList'
  | 'LocalBusiness';

/**
 * Schema.org detected on a page
 */
export interface DetectedSchema {
  type: SchemaType;
  json: any; // The actual JSON-LD object
  properties: string[]; // Schema properties present (name, description, etc.)
  complete: boolean; // Whether schema has all recommended properties
  missingProperties: string[]; // Recommended properties that are missing
}

/**
 * Entity types
 */
export type EntityType =
  | 'PERSON'
  | 'ORGANIZATION'
  | 'LOCATION'
  | 'DATE'
  | 'MONEY'
  | 'PERCENT'
  | 'PRODUCT'
  | 'EVENT'
  | 'NUMBER'
  | 'TIME'
  | 'URL'
  | 'EMAIL';

/**
 * Named entity extracted from content
 */
export interface NamedEntity {
  text: string; // Entity text (e.g., "Apple Inc.")
  type: EntityType; // Entity type
  confidence: number; // Confidence score (0-1)
  positions: number[]; // Character positions where entity appears
}

/**
 * Page analysis result
 */
export interface PageAnalysis {
  url: string;
  title: string;
  contentLength: number; // Character count
  wordCount: number;
  schemas: DetectedSchema[]; // Schema.org markup found
  entities: NamedEntity[]; // Named entities extracted
  factualDensity: number; // Entities per 100 words (0-100+)
  hasStructuredData: boolean; // Whether page has any Schema.org
  headings: {
    h1: string[];
    h2: string[];
    h3: string[];
  };
  metaDescription?: string;
  analyzedAt: Date;
}

/**
 * Content readiness score breakdown
 */
export interface ContentReadinessScore {
  overall: number; // Overall score (0-100)
  structuredDataCoverage: number; // % of pages with Schema.org (0-100)
  factualDensity: number; // Avg entities per 100 words (0-100)
  schemaCompleteness: number; // % of schemas with all recommended props (0-100)
  entityDiversity: number; // Variety of entity types (0-100)
  status: 'critical' | 'needs-improvement' | 'good' | 'excellent';
}

/**
 * Schema audit input
 */
export interface SchemaAuditInput {
  organizationId: string;
  domain: string; // Domain to audit
  pagesToCrawl?: number; // Number of pages to analyze (default: 10)
  includeSubpages?: boolean; // Whether to crawl beyond homepage (default: true)
}

/**
 * Schema audit result
 */
export interface SchemaAuditResult {
  organizationId: string;
  domain: string;
  pageAnalyses: PageAnalysis[];
  contentReadinessScore: ContentReadinessScore;
  schemaTypesFound: SchemaType[]; // Unique schema types across all pages
  totalSchemas: number; // Total number of schema instances
  entityStats: {
    totalEntities: number;
    uniqueEntities: number;
    entityTypeDistribution: { [key in EntityType]?: number };
    averageEntitiesPerPage: number;
  };
  recommendations: SchemaRecommendation[];
  analyzedAt: Date;
}

/**
 * Schema recommendation
 */
export interface SchemaRecommendation {
  type:
    | 'add_schema' // Add Schema.org markup to pages
    | 'complete_schema' // Complete missing properties in existing schemas
    | 'increase_factual_density' // Add more entities/facts to content
    | 'add_faq_schema' // Add FAQ schema for common questions
    | 'add_how_to_schema'; // Add HowTo schema for procedural content
  priority: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  affectedPages?: string[]; // Pages this recommendation applies to
  suggestedSchemaType?: SchemaType; // Recommended schema type to add
  expectedImpact: string; // What will improve if implemented
  implementationSteps: string[]; // How to implement
}

/**
 * Schema.org recommended properties by type
 */
export const SCHEMA_RECOMMENDED_PROPERTIES: Record<SchemaType, string[]> = {
  Organization: ['name', 'url', 'logo', 'description', 'sameAs', 'contactPoint'],
  Product: ['name', 'description', 'image', 'brand', 'offers', 'aggregateRating'],
  Article: ['headline', 'datePublished', 'dateModified', 'author', 'publisher', 'image'],
  BlogPosting: ['headline', 'datePublished', 'dateModified', 'author', 'publisher', 'image'],
  NewsArticle: ['headline', 'datePublished', 'dateModified', 'author', 'publisher', 'image'],
  FAQPage: ['mainEntity'],
  HowTo: ['name', 'step', 'totalTime', 'tool', 'supply'],
  Person: ['name', 'jobTitle', 'worksFor', 'url', 'sameAs'],
  Place: ['name', 'address', 'geo', 'telephone', 'url'],
  Event: ['name', 'startDate', 'endDate', 'location', 'description', 'organizer'],
  Review: ['itemReviewed', 'reviewRating', 'author', 'datePublished'],
  Recipe: ['name', 'recipeIngredient', 'recipeInstructions', 'totalTime', 'recipeYield'],
  VideoObject: ['name', 'description', 'thumbnailUrl', 'uploadDate', 'duration'],
  ImageObject: ['contentUrl', 'url', 'caption'],
  WebPage: ['name', 'description', 'url'],
  WebSite: ['name', 'url', 'potentialAction'],
  BreadcrumbList: ['itemListElement'],
  ItemList: ['itemListElement'],
  LocalBusiness: ['name', 'address', 'telephone', 'openingHours', 'geo'],
};
