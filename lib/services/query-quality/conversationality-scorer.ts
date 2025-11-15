/**
 * Conversationality Scorer
 * Evaluates how conversational and natural the query sounds
 *
 * Part of Phase 2: Query Quality Framework
 */

import type { QueryQualityIssue } from './complexity-scorer';

export interface ConversationalityScoreResult {
  score: number; // 0-100
  issues: QueryQualityIssue[];
  breakdown: {
    questionStructureScore: number;
    naturalLanguageScore: number;
    toneScore: number;
  };
}

/**
 * ConversationalityScorer
 *
 * Scores queries based on:
 * 1. Question structure (does it sound like a question?)
 * 2. Natural language patterns (first-person, sentence structure)
 * 3. Tone (information-seeking vs transactional)
 *
 * Weight: 30% of total quality score
 */
export class ConversationalityScorer {
  /**
   * Score query conversationality
   * @param query - The search query to evaluate
   * @returns Conversationality score (0-100) with issues and breakdown
   */
  score(query: string): ConversationalityScoreResult {
    const issues: QueryQualityIssue[] = [];

    // Score 1: Question structure
    const questionStructureScore = this.scoreQuestionStructure(query, issues);

    // Score 2: Natural language patterns
    const naturalLanguageScore = this.detectNaturalLanguage(query);

    // Score 3: Tone (information-seeking vs promotional/transactional)
    const toneScore = this.scoreTone(query, issues);

    // Calculate weighted final score
    // Question: 40%, Natural Language: 40%, Tone: 20%
    const finalScore = questionStructureScore * 0.4 + naturalLanguageScore * 0.4 + toneScore * 0.2;

    return {
      score: Math.max(0, Math.min(100, Math.round(finalScore))),
      issues,
      breakdown: {
        questionStructureScore,
        naturalLanguageScore,
        toneScore,
      },
    };
  }

  /**
   * Score question structure
   * @private
   */
  private scoreQuestionStructure(query: string, issues: QueryQualityIssue[]): number {
    if (this.isQuestion(query)) {
      return 100;
    } else {
      issues.push({
        type: 'missing_question_structure',
        severity: 'medium',
        description: 'Query could be phrased as a question',
        example: 'Try: "How do I..." or "What are the..." or "Which platform..."',
      });
      return 50; // Still acceptable but not ideal
    }
  }

  /**
   * Detect if query is phrased as a question
   * @private
   */
  private isQuestion(query: string): boolean {
    // Check for question words
    const hasQuestionWord = /\b(what|how|why|which|should|could|would|can|where|when|who)\b/i.test(query);

    // Check for question mark
    const hasQuestionMark = query.trim().endsWith('?');

    return hasQuestionWord || hasQuestionMark;
  }

  /**
   * Detect natural language patterns
   * @private
   */
  private detectNaturalLanguage(query: string): number {
    let score = 50; // Base score

    // Bonus for first-person language
    if (/\b(I|my|our|we|us)\b/i.test(query)) {
      score += 25;
    }

    // Bonus for sentence structure (subject + verb)
    const hasSentenceStructure =
      /\b(I|we|our company|my team|our organization)\s+(am|are|is|need|want|have|looking|trying|considering)\b/i.test(
        query
      );
    if (hasSentenceStructure) {
      score += 25;
    }

    // Bonus for conversational helpers ("help me", "recommend", "suggest")
    if (/\b(help me|recommend|suggest|advise|guide|tell me)\b/i.test(query)) {
      score += 15;
    }

    // Penalty for excessive capitalization (LOOKS LIKE SHOUTING)
    const upperCaseWords = query.match(/\b[A-Z]{2,}\b/g) || [];
    const totalWords = query.split(/\s+/).length;
    if (upperCaseWords.length > totalWords * 0.3) {
      score -= 20;
    }

    return Math.min(100, score);
  }

  /**
   * Score tone (information-seeking vs promotional/transactional)
   * @private
   */
  private scoreTone(query: string, issues: QueryQualityIssue[]): number {
    let score = 100; // Start at 100, deduct for bad patterns

    // Penalty for promotional language
    if (/\b(buy|purchase|discount|deal|sale|cheap|affordable|pricing)\b/i.test(query)) {
      score -= 30;
      issues.push({
        type: 'low_intent',
        severity: 'high',
        description: 'Query contains transactional keywords (not information-seeking)',
        example: 'Focus on information needs, not purchasing intent',
      });
    }

    // Penalty for overly generic superlatives without context
    if (/\b(best|top|greatest|ultimate|perfect)\b/i.test(query) && query.split(/\s+/).length < 10) {
      score -= 20;
    }

    // Bonus for exploratory language
    if (/\b(understand|learn|explore|discover|figure out|find out)\b/i.test(query)) {
      score += 10;
    }

    // Bonus for comparative/analytical language
    if (/\b(compare|difference|pros and cons|trade-offs|versus|alternative)\b/i.test(query)) {
      score += 10;
    }

    return Math.max(0, Math.min(100, score));
  }
}
