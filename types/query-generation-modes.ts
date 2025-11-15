/**
 * Query Generation Modes
 * Allows users to choose between different generation strategies
 */

export type QueryGenerationMode = 'simple' | 'default' | 'rich' | 'premium';

/**
 * Query Generation Mode Configuration
 */
export interface QueryGenerationModeConfig {
  id: QueryGenerationMode;
  name: string;
  description: string;
  features: string[];
  provider: 'claude' | 'gemini' | 'gpt4';
  model?: string;
  temperature: number;
  costMultiplier: number; // Relative to simple mode
  qualityScore: number; // 0-100
  speedRank: number; // 1 = fastest
  useCase: string;
  recommended: boolean;
}

/**
 * Mode Configurations
 */
export const QUERY_GENERATION_MODES: Record<QueryGenerationMode, QueryGenerationModeConfig> = {
  /**
   * SIMPLE MODE (Legacy)
   * - Template-based generation (no LLM)
   * - Fast, predictable, zero cost
   * - 100+ pre-built templates
   */
  simple: {
    id: 'simple',
    name: 'Simple (Template-Based)',
    description: 'Fast, template-based query generation using pre-built patterns',
    features: [
      '100+ pre-built query templates',
      'Variable substitution (industry, problem, context)',
      'Journey stage categorization',
      'Zero LLM cost',
      'Instant generation',
    ],
    provider: 'claude', // Not used in simple mode, but required for type
    temperature: 0, // Not applicable
    costMultiplier: 0, // Free
    qualityScore: 60, // Good but not as creative as LLM
    speedRank: 1, // Fastest
    useCase: 'Quick testing, budget-conscious, predictable results',
    recommended: false,
  },

  /**
   * DEFAULT MODE (Current Production)
   * - Claude-based generation
   * - High quality, natural language
   * - URL-aware content analysis
   * - Balanced cost/quality
   */
  default: {
    id: 'default',
    name: 'Default (AI-Powered)',
    description: 'AI-powered generation with Claude for natural, contextual queries',
    features: [
      'Claude Sonnet 4.5 (high-quality LLM)',
      'URL content analysis (web crawling)',
      'Natural language queries',
      'Persona & journey stage distribution',
      'Problem-focused mode',
      'Industry-specific terminology',
    ],
    provider: 'claude',
    model: 'claude-sonnet-4-5-20250929',
    temperature: 0.7, // Balanced creativity
    costMultiplier: 1.0, // Baseline
    qualityScore: 85, // High quality
    speedRank: 3, // Moderate (LLM + URL crawl)
    useCase: 'Production use, high-quality queries, most users',
    recommended: true,
  },

  /**
   * RICH MODE (Phase 2: Quality Framework)
   * - Default mode + quality validation
   * - Pre-execution filtering
   * - Complexity/conversationality scoring
   * - Intent diversity enforcement
   */
  rich: {
    id: 'rich',
    name: 'Rich (Quality Validated)',
    description: 'AI generation with automatic quality validation and filtering',
    features: [
      'All Default mode features',
      'Automatic quality scoring (complexity, conversationality)',
      'Intent pattern classification (6 patterns)',
      'Pre-execution citation prediction',
      'Filters out keyword searches',
      'Enforces 90%+ quality threshold',
      'Intent diversity analysis',
    ],
    provider: 'claude',
    model: 'claude-sonnet-4-5-20250929',
    temperature: 0.8, // Higher for diversity (filtered by quality)
    costMultiplier: 1.2, // +20% for quality validation
    qualityScore: 95, // Highest quality (validated)
    speedRank: 4, // Slower (generation + validation)
    useCase: 'Maximum quality, willing to pay for validation, consultant-facing',
    recommended: false, // Premium feature
  },

  /**
   * PREMIUM MODE (Phase 3: Multi-Perspective)
   * - Rich mode + multi-perspective testing
   * - Tests queries across different AI personas
   * - Segmented insights (commercial, technical, educational)
   * - Highest cost but best insights
   */
  premium: {
    id: 'premium',
    name: 'Premium (Multi-Perspective)',
    description: 'Ultimate quality with multi-perspective testing and segmented insights',
    features: [
      'All Rich mode features',
      'Multi-perspective testing (5 perspectives)',
      'Segmented visibility predictions',
      'Commercial vs technical vs educational insights',
      'Per-perspective citation prediction',
      'Comprehensive quality report',
      'Actionable recommendations by segment',
    ],
    provider: 'claude',
    model: 'claude-sonnet-4-5-20250929',
    temperature: 0.8,
    costMultiplier: 2.5, // +150% for multi-perspective testing
    qualityScore: 100, // Maximum quality + insights
    speedRank: 5, // Slowest (most comprehensive)
    useCase: 'Strategic analysis, high-value clients, deep insights needed',
    recommended: false, // Enterprise feature
  },
};

/**
 * Get mode configuration by ID
 */
export function getQueryGenerationMode(mode: QueryGenerationMode): QueryGenerationModeConfig {
  return QUERY_GENERATION_MODES[mode];
}

/**
 * Get recommended mode for organization based on tier/settings
 */
export function getRecommendedMode(orgTier?: 'free' | 'starter' | 'growth' | 'enterprise'): QueryGenerationMode {
  switch (orgTier) {
    case 'free':
      return 'simple'; // Budget-conscious
    case 'starter':
      return 'default'; // Standard quality
    case 'growth':
      return 'rich'; // Quality validation
    case 'enterprise':
      return 'premium'; // Full insights
    default:
      return 'default'; // Safe default
  }
}

/**
 * Estimate cost for query generation
 */
export function estimateGenerationCost(params: {
  mode: QueryGenerationMode;
  queryCount: number;
  hasUrlContent: boolean;
}): {
  estimatedCost: number;
  breakdown: {
    generation: number;
    validation?: number;
    multiPerspective?: number;
  };
} {
  const { mode, queryCount, hasUrlContent } = params;
  const config = QUERY_GENERATION_MODES[mode];

  // Base generation cost (Claude)
  const baseGeneration = 0.005; // ~$0.005 per query (avg)
  const urlCrawlCost = hasUrlContent ? 0.002 : 0; // $0.002 for URL crawl

  let generationCost = (baseGeneration + urlCrawlCost) * queryCount;

  // Mode-specific costs
  let validationCost = 0;
  let multiPerspectiveCost = 0;

  if (mode === 'simple') {
    generationCost = 0; // Templates are free
  } else if (mode === 'rich') {
    validationCost = 0.0001 * queryCount; // Gemini validation
  } else if (mode === 'premium') {
    validationCost = 0.0001 * queryCount;
    multiPerspectiveCost = 0.0005 * queryCount * 5; // 5 perspectives
  }

  return {
    estimatedCost: generationCost + validationCost + multiPerspectiveCost,
    breakdown: {
      generation: generationCost,
      validation: validationCost > 0 ? validationCost : undefined,
      multiPerspective: multiPerspectiveCost > 0 ? multiPerspectiveCost : undefined,
    },
  };
}
