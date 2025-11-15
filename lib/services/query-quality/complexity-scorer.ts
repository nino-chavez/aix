/**
 * Complexity Scorer
 * Evaluates query complexity based on length, natural language patterns, and specificity
 *
 * Part of Phase 2: Query Quality Framework
 */

export interface QueryQualityIssue {
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  example: string;
}

export interface ComplexityScoreResult {
  score: number; // 0-100
  issues: QueryQualityIssue[];
  breakdown: {
    lengthScore: number;
    naturalLanguageScore: number;
    specificityScore: number;
  };
}

/**
 * ComplexityScorer
 *
 * Scores queries based on:
 * 1. Length (word count) - min 10 words for good complexity
 * 2. Natural language detection - conversational vs keyword search
 * 3. Specificity - mentions concrete details (industry, company size, metrics)
 *
 * Weight: 30% of total quality score
 */
export class ComplexityScorer {
  /**
   * Score query complexity
   * @param query - The search query to evaluate
   * @returns Complexity score (0-100) with issues and breakdown
   */
  score(query: string): ComplexityScoreResult {
    const issues: QueryQualityIssue[] = [];
    let score = 100; // Start at 100, deduct points for issues

    const wordCount = query.trim().split(/\s+/).length;

    // Check 1: Length (word count)
    let lengthScore = 100;
    if (wordCount < 5) {
      lengthScore = 30;
      score -= 50;
      issues.push({
        type: 'too_short',
        severity: 'critical',
        description: 'Query too short to capture complex intent',
        example:
          'Good: "What are the key differences between Salesforce and HubSpot for mid-market B2B companies?"',
      });
    } else if (wordCount < 10) {
      lengthScore = 60;
      score -= 25;
      issues.push({
        type: 'too_short',
        severity: 'medium',
        description: 'Query could be more detailed',
        example: 'Add context: industry, company size, specific pain points',
      });
    } else if (wordCount >= 10 && wordCount <= 25) {
      lengthScore = 100; // Ideal length
    } else if (wordCount > 25) {
      lengthScore = 85; // Good but may be too verbose
    }

    // Check 2: Keyword vs. Natural Language
    const isKeywordSearch = this.detectKeywordPattern(query);
    let naturalLanguageScore = 100;
    if (isKeywordSearch) {
      naturalLanguageScore = 30;
      score -= 40;
      issues.push({
        type: 'keyword_search',
        severity: 'critical',
        description: 'Query appears to be keyword search, not natural language',
        example:
          'Bad: "best CRM software 2025"\nGood: "Which CRM platform would you recommend for a 50-person sales team selling B2B SaaS?"',
      });
    }

    // Check 3: Specificity (mentions concrete details)
    const specificityScore = this.calculateSpecificity(query);

    // Calculate weighted final score
    // Length: 30%, Natural Language: 30%, Specificity: 40%
    const finalScore = lengthScore * 0.3 + naturalLanguageScore * 0.3 + specificityScore * 0.4;

    return {
      score: Math.max(0, Math.min(100, Math.round(finalScore))),
      issues,
      breakdown: {
        lengthScore,
        naturalLanguageScore,
        specificityScore,
      },
    };
  }

  /**
   * Detect if query follows keyword search pattern (not conversational)
   * @private
   */
  private detectKeywordPattern(query: string): boolean {
    // Patterns indicating keyword search:
    // 1. No question words (what, how, why, which, should, etc.)
    // 2. Short phrases (< 6 words)
    // 3. Contains "best", "top", year numbers without context

    const hasQuestionWords =
      /\b(what|how|why|which|should|could|would|can|where|when|who)\b/i.test(query);
    const isList = /\b(best|top|vs|versus)\b/i.test(query) && query.split(/\s+/).length < 8;
    const hasYearOnly = /\b20\d{2}\b/.test(query) && !hasQuestionWords;

    // Keyword search if no question words AND (is list query OR has year only)
    return !hasQuestionWords && (isList || hasYearOnly);
  }

  /**
   * Calculate specificity score based on concrete details mentioned
   * @private
   */
  private calculateSpecificity(query: string): number {
    let score = 50; // Base score

    // Bonus for industry mentions
    if (
      /\b(B2B|B2C|SaaS|enterprise|SMB|startup|healthcare|finance|retail|manufacturing|education|ecommerce|logistics)\b/i.test(
        query
      )
    ) {
      score += 15;
    }

    // Bonus for company size indicators
    if (/\b(\d+[-\s]person|small|medium|large|enterprise|team|company|organization)\b/i.test(query)) {
      score += 15;
    }

    // Bonus for problem/goal statements
    if (/\b(problem|challenge|goal|need|looking for|trying to|want to|help me|assist with)\b/i.test(query)) {
      score += 20;
    }

    // Bonus for specific metrics or technical details
    if (/\b(\d+%|\$\d+|revenue|users|customers|scale|performance|integration|compliance|HIPAA|SOC2|GDPR)\b/i.test(query)) {
      score += 10;
    }

    return Math.min(100, score);
  }
}
