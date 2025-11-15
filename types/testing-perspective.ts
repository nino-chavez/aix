/**
 * Testing Perspective Types
 * Phase 3: Multi-Perspective Testing System
 *
 * Defines different AI search behavior personas for segmented visibility analysis
 */

export enum TestingPerspective {
  /** Balanced, general search behavior - most common user experience */
  STANDARD = 'standard',

  /** Buying/purchasing research - e-commerce, reviews, pricing */
  COMMERCIAL = 'commercial',

  /** Technical deep-dive - docs, GitHub, Stack Overflow, specs */
  TECHNICAL = 'technical',

  /** Learning and education - tutorials, courses, how-to guides */
  EDUCATIONAL = 'educational',

  /** Competitor and market research - alternatives, comparisons */
  COMPETITIVE = 'competitive',
}

/**
 * Configuration for a testing perspective
 * Defines how the AI should behave when answering queries
 */
export interface PerspectiveConfig {
  /** Unique identifier */
  id: TestingPerspective;

  /** Human-readable name */
  name: string;

  /** System instruction for LLM (defines behavior) */
  systemInstruction: string;

  /** Description of this perspective */
  description: string;

  /** Target audience for this perspective */
  targetAudience: string;

  /** Expected source types for this perspective */
  expectedSourceTypes: string[];

  /** Icon/emoji for UI display */
  icon?: string;
}

/**
 * Result from testing a single perspective
 */
export interface PerspectiveTestResult {
  /** Which perspective was tested */
  perspective: TestingPerspective;

  /** Configuration used */
  config: PerspectiveConfig;

  /** Will this perspective cite the brand? */
  willCite: boolean;

  /** Predicted citations */
  citationPredictions: Array<{
    domain: string;
    url: string;
    title?: string;
    confidence: number;
  }>;

  /** Confidence in prediction (0-100) */
  confidence: number;

  /** Cost of this test */
  cost: number;

  /** Latency in milliseconds */
  latencyMs: number;
}

/**
 * Segment analysis across perspectives
 */
export interface SegmentAnalysis {
  /** Overall visibility rate across all perspectives */
  visibilityRate: number;

  /** Perspectives where brand IS visible */
  visibleIn: TestingPerspective[];

  /** Perspectives where brand is NOT visible */
  invisibleIn: TestingPerspective[];

  /** Visibility by segment (percentage) */
  segmentVisibility: Record<TestingPerspective, number>;

  /** Actionable insights based on visibility gaps */
  insights: string[];

  /** Recommendations for improving visibility */
  recommendations: Array<{
    perspective: TestingPerspective;
    priority: 'high' | 'medium' | 'low';
    action: string;
    reasoning: string;
  }>;
}

/**
 * Complete multi-perspective test result
 */
export interface MultiPerspectiveResult {
  /** Query that was tested */
  query: string;

  /** Organization domain being tested */
  organizationDomain: string;

  /** Results from each perspective */
  perspectiveResults: PerspectiveTestResult[];

  /** Aggregate segment analysis */
  segmentAnalysis: SegmentAnalysis;

  /** Total cost of multi-perspective test */
  totalCost: number;

  /** When the test was executed */
  executedAt: Date;
}

/**
 * Batch multi-perspective test result
 */
export interface BatchMultiPerspectiveResult {
  /** Queries tested */
  queries: string[];

  /** Organization domain */
  organizationDomain: string;

  /** Results for each query */
  queryResults: MultiPerspectiveResult[];

  /** Aggregate statistics */
  aggregate: {
    /** Average visibility rate across all queries */
    averageVisibilityRate: number;

    /** Visibility by perspective (average across all queries) */
    perspectiveVisibility: Record<TestingPerspective, number>;

    /** Most visible perspectives */
    strongestPerspectives: TestingPerspective[];

    /** Least visible perspectives */
    weakestPerspectives: TestingPerspective[];

    /** Total cost */
    totalCost: number;

    /** Overall insights */
    insights: string[];

    /** Prioritized recommendations */
    recommendations: Array<{
      perspective: TestingPerspective;
      priority: 'high' | 'medium' | 'low';
      action: string;
      impact: string;
    }>;
  };
}
