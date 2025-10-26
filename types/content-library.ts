/**
 * Content Library Types
 * Phase 7: Content Intelligence - Week 1
 *
 * Foundation types for content-based query generation
 */

// Content type enum
export type ContentType =
  | 'blog_post'
  | 'product_page'
  | 'landing_page'
  | 'faq'
  | 'guide'
  | 'whitepaper';

// Funnel stage enum
export type FunnelStage = 'awareness' | 'consideration' | 'decision';

// Primary intent enum
export type PrimaryIntent =
  | 'informational'
  | 'navigational'
  | 'transactional'
  | 'commercial';

// Keyphrase with relevance score
export interface Keyphrase {
  phrase: string;
  score: number; // 0-100
  frequency: number; // occurrence count in content
  context: string[]; // surrounding context
}

// Generated query from content
export interface GeneratedQuery {
  query: string;
  queryType: 'keyphrase-based' | 'topic-based' | 'problem-based';
  funnelStage: FunnelStage;
  confidence: number; // 0-100
}

// Content item in library
export interface ContentItem {
  id: string;
  organizationId: string;
  title: string;
  url: string;
  contentType: ContentType;
  funnelStage: FunnelStage;
  primaryIntent: PrimaryIntent;
  bodyText?: string;
  excerpt?: string;
  wordCount?: number;
  keyphrases?: Keyphrase[];
  generatedQueries?: GeneratedQuery[];
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

// Database row (snake_case)
export interface ContentLibraryRow {
  id: string;
  organization_id: string;
  title: string;
  url: string;
  content_type: ContentType;
  funnel_stage: FunnelStage;
  primary_intent: PrimaryIntent;
  body_text: string | null;
  excerpt: string | null;
  word_count: number | null;
  keyphrases: Keyphrase[] | null;
  generated_queries: GeneratedQuery[] | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

// Create content input (omit auto-generated fields)
export interface CreateContentItemInput {
  organizationId: string;
  title: string;
  url: string;
  contentType: ContentType;
  funnelStage: FunnelStage;
  primaryIntent: PrimaryIntent;
  bodyText?: string;
  excerpt?: string;
  wordCount?: number;
  keyphrases?: Keyphrase[];
  generatedQueries?: GeneratedQuery[];
  metadata?: Record<string, unknown>;
}

// Update content input (all fields optional except ID)
export interface UpdateContentItemInput {
  title?: string;
  url?: string;
  contentType?: ContentType;
  funnelStage?: FunnelStage;
  primaryIntent?: PrimaryIntent;
  bodyText?: string;
  excerpt?: string;
  wordCount?: number;
  keyphrases?: Keyphrase[];
  generatedQueries?: GeneratedQuery[];
  metadata?: Record<string, unknown>;
}

// List content filters
export interface ListContentItemsFilters {
  funnelStage?: FunnelStage;
  contentType?: ContentType;
  primaryIntent?: PrimaryIntent;
  search?: string; // Search in title or URL
  limit?: number;
  offset?: number;
}

// Taxonomy classification result
export interface TaxonomyClassification {
  funnelStage: FunnelStage;
  primaryIntent: PrimaryIntent;
  contentType: ContentType;
  confidence: number; // 0-100
  reasoning: string; // LLM explanation
}

// Prompt transformation result
export interface PromptTransformation {
  original: string; // "best project management software"
  natural: string; // "What is the best project management software for teams?"
  transformation: 'question' | 'statement' | 'scenario';
  confidence: number; // 0-100
}

// Cross-stage query variations
export interface QueryVariation {
  primary: string[]; // 80% queries (same funnel stage)
  adjacent: string[]; // 20% queries (adjacent funnel stages)
  distribution: {
    awareness: number;
    consideration: number;
    decision: number;
  };
}

// Funnel coverage analysis
export interface FunnelCoverage {
  awareness: {
    contentCount: number;
    percentage: number;
    topContentTypes: Array<{ type: ContentType; count: number }>;
    gaps: string[];
  };
  consideration: {
    contentCount: number;
    percentage: number;
    topContentTypes: Array<{ type: ContentType; count: number }>;
    gaps: string[];
  };
  decision: {
    contentCount: number;
    percentage: number;
    topContentTypes: Array<{ type: ContentType; count: number }>;
    gaps: string[];
  };
  recommendations: string[];
}

// Content library error codes
export type ContentLibraryErrorCode =
  | 'CONTENT_NOT_FOUND'
  | 'DUPLICATE_URL'
  | 'INVALID_INPUT'
  | 'CLASSIFICATION_FAILED'
  | 'EXTRACTION_FAILED'
  | 'GENERATION_FAILED'
  | 'DATABASE_ERROR';

// Content library error
export interface ContentLibraryError {
  code: ContentLibraryErrorCode;
  message: string;
  details?: Record<string, unknown>;
}
