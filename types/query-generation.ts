/**
 * TypeScript Types for Enhanced Query Generation
 * Feature 3: Week 4-6 Implementation
 *
 * Based on SemanticIQ's semantic-first query generation approach
 */

/**
 * Funnel stages (user journey)
 */
export type FunnelStage = 'awareness' | 'consideration' | 'evaluation' | 'purchase' | 'post_purchase';

/**
 * User intent types
 */
export type UserIntent =
  | 'learn_concept'
  | 'solve_problem'
  | 'compare_options'
  | 'evaluate_product'
  | 'buy_product'
  | 'troubleshoot'
  | 'get_inspired'
  | 'explore_topic';

/**
 * Content types
 */
export type ContentType = 'informational' | 'commercial' | 'transactional';

/**
 * Query taxonomy (funnel + intent + type)
 */
export interface QueryTaxonomy {
  funnel: FunnelStage;
  intent: UserIntent;
  type?: ContentType;
}

/**
 * Generated query with taxonomy metadata
 */
export interface GeneratedQuery {
  text: string;
  taxonomy: QueryTaxonomy;
  source: 'semantic' | 'template';
  keyphrase?: string; // Original keyphrase that generated this query
  similarity?: number; // Semantic similarity score (for deduplication)
}

/**
 * Query generation input parameters
 */
export interface QueryGenerationInput {
  organizationId: string;
  domain: string;
  keyphrases: string[]; // Seed keyphrases/topics
  taxonomy: QueryTaxonomy; // Primary taxonomy
  collectionId?: string; // Optional: generate into specific collection
  tags?: string[]; // Optional: auto-tag generated queries
  variables?: Record<string, string[]>; // Optional: variable expansion (e.g., {location: ["Chicago", "Detroit"]})
  targetCount?: number; // Default: 80
  queriesPerKeyphrase?: number; // Default: 5
  crossStageRatio?: number; // Default: 0.2 (20% adjacent stages)
  useTemplateGapFilling?: boolean; // Default: false
}

/**
 * Query generation result
 */
export interface QueryGenerationResult {
  queries: GeneratedQuery[];
  metadata: {
    totalGenerated: number;
    semanticCount: number;
    templateCount: number;
    deduplicatedCount: number;
    primaryStageCount: number;
    adjacentStageCount: number;
    targetCount: number;
    actualCount: number;
    generationTime: number; // milliseconds
  };
  stageAllocation: {
    [key: string]: number; // e.g., "awareness/learn_concept": 64
  };
}

/**
 * Template configuration
 */
export interface QueryTemplate {
  pattern: string; // e.g., "what is {term}"
  funnel?: FunnelStage; // Optional funnel constraint
  intent?: UserIntent; // Optional intent constraint
}

/**
 * Stage adjacency mapping
 */
export interface StageAdjacency {
  funnel: Record<FunnelStage, FunnelStage[]>;
  intent: Record<UserIntent, UserIntent[]>;
}

/**
 * Deduplication configuration
 */
export interface DeduplicationConfig {
  textSimilarityThreshold?: number; // Default: exact match
  semanticSimilarityThreshold?: number; // Default: 0.92
}

/**
 * Query expansion configuration
 */
export interface QueryExpansionConfig {
  targetCount: number;
  queriesPerKeyphrase: number;
  crossStageRatio: number;
  useTemplateGapFilling: boolean;
  deduplication: DeduplicationConfig;
}

/**
 * Query Collection
 * User-defined grouping for organizing queries
 */
export interface QueryCollection {
  id: string;
  org_id: string;
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  metadata?: Record<string, unknown>;
  created_by?: string;
  created_at: string;
  updated_at: string;
  query_count?: number; // Computed
}

/**
 * Query Tag
 * Flexible tagging system for categorizing queries
 */
export interface QueryTag {
  id: string;
  org_id: string;
  name: string;
  color?: string;
  category?: string; // Optional: 'business_function', 'industry', 'custom'
  created_at: string;
  query_count?: number; // Computed
}
