/**
 * Rule-based journey classifier (70% coverage, $0 cost)
 * Uses regex patterns to classify obvious cases
 */

import type { JourneyStage } from '@/types';

export interface ClassificationResult {
  stage: JourneyStage;
  confidence: number;
  matchedRules: string[];
}

export class RuleClassifier {
  // Confidence scoring constants
  private static readonly HIGH_CONFIDENCE = 0.95; // 3+ rule matches
  private static readonly MEDIUM_CONFIDENCE = 0.85; // 2 rule matches
  private static readonly LOW_CONFIDENCE = 0.7; // 1 rule match

  // Awareness stage patterns
  private static readonly AWARENESS_PATTERNS = [
    { pattern: /what (is|are|causes|makes)/i, name: 'what_is' },
    { pattern: /why (do|does|is|are)/i, name: 'why' },
    { pattern: /signs (of|that|your)/i, name: 'signs' },
    { pattern: /(biggest|common|main) (challenges?|problems?|issues)/i, name: 'challenges' },
    { pattern: /(hidden|total) costs? of/i, name: 'costs' },
    { pattern: /risks? of/i, name: 'risks' },
    { pattern: /impact (of|on)/i, name: 'impact' },
    { pattern: /symptoms? of/i, name: 'symptoms' },
    { pattern: /struggling with/i, name: 'struggling' },
    { pattern: /trends in/i, name: 'trends' },
  ];

  // Consideration stage patterns
  private static readonly CONSIDERATION_PATTERNS = [
    { pattern: /how to (solve|fix|address|improve|optimize)/i, name: 'how_to_solve' },
    { pattern: /ways to (improve|address|solve|fix)/i, name: 'ways_to' },
    { pattern: /strategies for/i, name: 'strategies' },
    { pattern: /approaches to/i, name: 'approaches' },
    { pattern: /best practices for/i, name: 'best_practices' },
    { pattern: /methods (for|to)/i, name: 'methods' },
    { pattern: /framework (for|to)/i, name: 'framework' },
    { pattern: /(expected|typical) roi/i, name: 'roi' },
    { pattern: /how long (does|to)/i, name: 'timeline' },
    { pattern: /what (resources|requirements)/i, name: 'resources' },
    { pattern: /common mistakes/i, name: 'mistakes' },
    { pattern: /creating a/i, name: 'creating' },
    { pattern: /building a/i, name: 'building' },
  ];

  // Decision stage patterns
  private static readonly DECISION_PATTERNS = [
    { pattern: /compare .* (vs|versus|and)/i, name: 'compare' },
    { pattern: /best .* for/i, name: 'best_for' },
    { pattern: /(which|what) .* (should|to choose)/i, name: 'which' },
    { pattern: /how to (setup|configure|install|implement|integrate)/i, name: 'how_to_implement' },
    { pattern: /step by step/i, name: 'step_by_step' },
    { pattern: /tutorial (for|on)/i, name: 'tutorial' },
    { pattern: /(pricing|cost|price) (of|for)/i, name: 'pricing' },
    { pattern: /migrating (from|to)/i, name: 'migration' },
    { pattern: /how to fix/i, name: 'fix' },
    { pattern: /optimizing/i, name: 'optimizing' },
    { pattern: /training .* on/i, name: 'training' },
    { pattern: /essential features/i, name: 'features' },
  ];

  /**
   * Classify journey stage using rule patterns
   */
  classify(query: string): ClassificationResult | null {
    const lowerQuery = query.toLowerCase();

    // Try decision patterns first (most specific)
    const decisionMatches = this.findMatches(lowerQuery, RuleClassifier.DECISION_PATTERNS);
    if (decisionMatches.length > 0) {
      return {
        stage: 'decision',
        confidence: this.calculateConfidence(decisionMatches.length),
        matchedRules: decisionMatches,
      };
    }

    // Try consideration patterns
    const considerationMatches = this.findMatches(
      lowerQuery,
      RuleClassifier.CONSIDERATION_PATTERNS
    );
    if (considerationMatches.length > 0) {
      return {
        stage: 'consideration',
        confidence: this.calculateConfidence(considerationMatches.length),
        matchedRules: considerationMatches,
      };
    }

    // Try awareness patterns
    const awarenessMatches = this.findMatches(lowerQuery, RuleClassifier.AWARENESS_PATTERNS);
    if (awarenessMatches.length > 0) {
      return {
        stage: 'awareness',
        confidence: this.calculateConfidence(awarenessMatches.length),
        matchedRules: awarenessMatches,
      };
    }

    // No patterns matched
    return null;
  }

  /**
   * Find matching patterns in query
   */
  private findMatches(
    query: string,
    patterns: { pattern: RegExp; name: string }[]
  ): string[] {
    const matches: string[] = [];
    for (const { pattern, name } of patterns) {
      if (pattern.test(query)) {
        matches.push(name);
      }
    }
    return matches;
  }

  /**
   * Calculate confidence based on number of matched rules
   */
  private calculateConfidence(matchCount: number): number {
    // More matches = higher confidence
    if (matchCount >= 3) return RuleClassifier.HIGH_CONFIDENCE;
    if (matchCount === 2) return RuleClassifier.MEDIUM_CONFIDENCE;
    return RuleClassifier.LOW_CONFIDENCE;
  }

  /**
   * Get coverage estimate (70% of queries match rules)
   */
  static getCoverage(): number {
    return 0.7;
  }
}
