/**
 * Intent Classifier
 * Classifies queries into intent patterns
 *
 * Part of Phase 2: Query Quality Framework
 * Inspired by commerce-prompt-analyzer's 6-pattern system
 */

/**
 * 6 Query Intent Patterns
 * Based on commerce-prompt-analyzer's quality mandates
 */
export enum QueryIntent {
  /** Problem/solution queries - "How do I fix...", "What's causing..." */
  PROBLEM_SOLUTION = 'problem_solution',

  /** Comparative queries - "X vs Y", "Compare A and B", "Better than..." */
  COMPARATIVE = 'comparative',

  /** Lifestyle/scenario queries - "Best for my use case", "Looking for..." */
  LIFESTYLE_SCENARIO = 'lifestyle_scenario',

  /** Feature-specific queries - "Does X have feature Y?", "Which platform supports..." */
  FEATURE_SPECIFIC = 'feature_specific',

  /** Trend discovery - "Latest trends in...", "What's popular in..." */
  TREND_DISCOVERY = 'trend_discovery',

  /** High-intent transactional - "Where to buy", "Pricing for...", "Reviews of..." */
  HIGH_INTENT_TRANSACTIONAL = 'high_intent_transactional',
}

export interface IntentClassificationResult {
  primaryIntent: QueryIntent;
  confidence: number; // 0-100
  score: number; // 0-100 (quality score for this intent)
  secondaryIntent?: QueryIntent;
  allMatches: Array<{
    intent: QueryIntent;
    confidence: number;
  }>;
}

/**
 * IntentClassifier
 *
 * Classifies queries into one of 6 intent patterns
 * Higher quality scores for information-seeking intents
 *
 * Weight: 20% of total quality score
 */
export class IntentClassifier {
  private readonly intentPatterns = [
    {
      intent: QueryIntent.PROBLEM_SOLUTION,
      regex:
        /\b(problem|issue|challenge|struggle|difficulty|how to (fix|solve|overcome|resolve|address)|troubleshoot|debug)\b/i,
      score: 85,
      description: 'Problem-solving queries',
    },
    {
      intent: QueryIntent.COMPARATIVE,
      regex: /\b(compare|comparison|difference|versus|vs\.?|better than|alternative to|choose between)\b/i,
      score: 90,
      description: 'Comparative analysis queries',
    },
    {
      intent: QueryIntent.LIFESTYLE_SCENARIO,
      regex: /\b(looking for|need|want|perfect for|ideal for|best for (my|our)|suitable for|right for)\b/i,
      score: 80,
      description: 'Scenario-based queries',
    },
    {
      intent: QueryIntent.FEATURE_SPECIFIC,
      regex:
        /\b(features|capabilities|specifications|requirements|must have|does it (have|support)|can it (do|handle))\b/i,
      score: 75,
      description: 'Feature-specific queries',
    },
    {
      intent: QueryIntent.TREND_DISCOVERY,
      regex: /\b(trends|popular|latest|emerging|what's new|top|best in 20\d{2}|state of the art|cutting edge)\b/i,
      score: 70,
      description: 'Trend discovery queries',
    },
    {
      intent: QueryIntent.HIGH_INTENT_TRANSACTIONAL,
      regex: /\b(where to (buy|find|purchase)|pricing|cost|deals|reviews of|buy|purchase|order)\b/i,
      score: 65,
      description: 'Transactional queries (lower quality for information-seeking)',
    },
  ];

  /**
   * Classify query into intent pattern(s)
   * @param query - The search query to classify
   * @returns Classification result with primary intent, confidence, and quality score
   */
  classify(query: string): IntentClassificationResult {
    const allMatches: Array<{ intent: QueryIntent; confidence: number }> = [];

    // Test query against all patterns
    for (const pattern of this.intentPatterns) {
      if (pattern.regex.test(query)) {
        allMatches.push({
          intent: pattern.intent,
          confidence: 85, // High confidence for regex match
        });
      }
    }

    // If no matches, classify as generic (lower score)
    if (allMatches.length === 0) {
      return {
        primaryIntent: QueryIntent.TREND_DISCOVERY, // Default to lowest quality
        confidence: 40, // Low confidence (no clear pattern)
        score: 50, // Generic query score
        allMatches: [],
      };
    }

    // Primary intent is first match (patterns ordered by quality)
    const primaryIntent = allMatches[0].intent;
    const primaryPattern = this.intentPatterns.find((p) => p.intent === primaryIntent);
    const score = primaryPattern?.score ?? 50;

    // Secondary intent if multiple matches
    const secondaryIntent = allMatches.length > 1 ? allMatches[1].intent : undefined;

    return {
      primaryIntent,
      confidence: allMatches[0].confidence,
      score,
      secondaryIntent,
      allMatches,
    };
  }

  /**
   * Check intent diversity across a batch of queries
   * Ensures queries cover multiple intent patterns (not all the same)
   *
   * @param queries - Array of queries to check
   * @returns Diversity score (0-100) and distribution
   */
  checkIntentDiversity(queries: string[]): {
    diversityScore: number;
    distribution: Record<QueryIntent, number>;
    coverage: number; // Percentage of intent types covered (0-100)
  } {
    const distribution: Record<QueryIntent, number> = {
      [QueryIntent.PROBLEM_SOLUTION]: 0,
      [QueryIntent.COMPARATIVE]: 0,
      [QueryIntent.LIFESTYLE_SCENARIO]: 0,
      [QueryIntent.FEATURE_SPECIFIC]: 0,
      [QueryIntent.TREND_DISCOVERY]: 0,
      [QueryIntent.HIGH_INTENT_TRANSACTIONAL]: 0,
    };

    // Classify all queries
    queries.forEach((query) => {
      const classification = this.classify(query);
      distribution[classification.primaryIntent]++;
    });

    // Calculate coverage (how many different intents are represented)
    const totalIntents = Object.keys(QueryIntent).length;
    const coveredIntents = Object.values(distribution).filter((count) => count > 0).length;
    const coverage = (coveredIntents / totalIntents) * 100;

    // Calculate diversity score
    // Perfect diversity: each intent represented equally
    // Poor diversity: all queries have same intent
    const idealCount = queries.length / totalIntents;
    const deviations = Object.values(distribution).map((count) => Math.abs(count - idealCount));
    const avgDeviation = deviations.reduce((sum, dev) => sum + dev, 0) / totalIntents;
    const maxDeviation = queries.length; // Worst case: all queries same intent

    // Convert to 0-100 score (lower deviation = higher score)
    const diversityScore = Math.round(100 - (avgDeviation / maxDeviation) * 100);

    return {
      diversityScore,
      distribution,
      coverage: Math.round(coverage),
    };
  }
}
