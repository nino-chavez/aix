/**
 * Query Quality Service
 * Main orchestration service for query quality assessment
 *
 * Part of Phase 2: Query Quality Framework
 */

import { ComplexityScorer } from './complexity-scorer';
import { ConversationalityScorer } from './conversationality-scorer';
import { IntentClassifier, type QueryIntent } from './intent-classifier';
import { AnswerabilityPredictor } from './answerability-predictor';
import type { QueryQualityIssue } from './complexity-scorer';

export interface QueryQualityScore {
  /** Overall quality score (0-100) */
  overallScore: number;

  /** Individual component scores */
  breakdown: {
    complexity: number; // 30% weight
    conversationality: number; // 30% weight
    intent: number; // 20% weight
    answerability: number; // 20% weight
  };

  /** Pass/fail based on threshold */
  passed: boolean;

  /** All quality issues found */
  issues: QueryQualityIssue[];

  /** Intent classification */
  intent: {
    primary: QueryIntent;
    confidence: number;
  };

  /** Answerability prediction */
  answerability: {
    willCiteBrand: boolean;
    confidence: number;
    recommendation: string;
  };

  /** Overall recommendation */
  recommendation: string;

  /** Cost of quality assessment */
  assessmentCost: number;
}

export interface BatchQualityReport {
  /** Individual query scores */
  queries: Array<{
    query: string;
    score: QueryQualityScore;
  }>;

  /** Aggregate statistics */
  aggregate: {
    averageScore: number;
    passRate: number; // Percentage of queries that passed
    totalCost: number;
    intentDiversity: number; // 0-100
    rejectedCount: number;
  };

  /** Intent distribution across batch */
  intentDistribution: Record<QueryIntent, number>;
}

/**
 * QueryQualityService
 *
 * Orchestrates all quality scorers to provide comprehensive quality assessment
 *
 * Scoring Algorithm:
 * - Complexity: 30% (length, natural language, specificity)
 * - Conversationality: 30% (question structure, tone)
 * - Intent: 20% (6 pattern classification)
 * - Answerability: 20% (citation prediction via grounded search)
 *
 * Default threshold: 65/100 (configurable)
 */
export class QueryQualityService {
  private complexityScorer: ComplexityScorer;
  private conversationalityScorer: ConversationalityScorer;
  private intentClassifier: IntentClassifier;
  private answerabilityPredictor: AnswerabilityPredictor;

  constructor() {
    this.complexityScorer = new ComplexityScorer();
    this.conversationalityScorer = new ConversationalityScorer();
    this.intentClassifier = new IntentClassifier();
    this.answerabilityPredictor = new AnswerabilityPredictor();
  }

  /**
   * Assess quality of a single query
   *
   * @param query - The search query to assess
   * @param organizationDomain - Target brand domain for answerability check
   * @param organizationId - Organization ID for API key retrieval
   * @param threshold - Minimum score to pass (default: 65)
   * @returns Comprehensive quality score with recommendations
   */
  async assessQuery(
    query: string,
    organizationDomain: string,
    organizationId: string,
    threshold: number = 65
  ): Promise<QueryQualityScore> {
    // Run all scorers
    const complexityResult = this.complexityScorer.score(query);
    const conversationalityResult = this.conversationalityScorer.score(query);
    const intentResult = this.intentClassifier.classify(query);
    const answerabilityResult = await this.answerabilityPredictor.predict(
      query,
      organizationDomain,
      organizationId
    );

    // Calculate weighted overall score
    const overallScore = Math.round(
      complexityResult.score * 0.3 +
        conversationalityResult.score * 0.3 +
        intentResult.score * 0.2 +
        answerabilityResult.score * 0.2
    );

    // Collect all issues
    const allIssues = [
      ...complexityResult.issues,
      ...conversationalityResult.issues,
      ...answerabilityResult.issues,
    ];

    // Determine if passed
    const passed = overallScore >= threshold;

    // Generate overall recommendation
    let recommendation: string;
    if (passed && answerabilityResult.willCiteBrand) {
      recommendation = `EXCELLENT: High-quality query (${overallScore}/100) likely to generate brand citations. Recommended for execution.`;
    } else if (passed && !answerabilityResult.willCiteBrand) {
      recommendation = `GOOD STRUCTURE: Query has good structure (${overallScore}/100) but may not cite brand. Consider refining for better visibility.`;
    } else if (!passed && answerabilityResult.willCiteBrand) {
      recommendation = `NEEDS REFINEMENT: Query may cite brand but structure could be improved (${overallScore}/100). Consider making more conversational.`;
    } else {
      recommendation = `REQUIRES REGENERATION: Low quality score (${overallScore}/100) and unlikely to cite brand. Recommend regenerating query.`;
    }

    return {
      overallScore,
      breakdown: {
        complexity: complexityResult.score,
        conversationality: conversationalityResult.score,
        intent: intentResult.score,
        answerability: answerabilityResult.score,
      },
      passed,
      issues: allIssues,
      intent: {
        primary: intentResult.primaryIntent,
        confidence: intentResult.confidence,
      },
      answerability: {
        willCiteBrand: answerabilityResult.willCiteBrand,
        confidence: answerabilityResult.confidence,
        recommendation: answerabilityResult.recommendation,
      },
      recommendation,
      assessmentCost: answerabilityResult.cost, // Main cost is from answerability (grounded search)
    };
  }

  /**
   * Assess quality of multiple queries in batch
   *
   * @param queries - Array of queries to assess
   * @param organizationDomain - Target brand domain
   * @param organizationId - Organization ID
   * @param threshold - Minimum score to pass (default: 65)
   * @returns Batch quality report with aggregate statistics
   */
  async assessBatch(
    queries: string[],
    organizationDomain: string,
    organizationId: string,
    threshold: number = 65
  ): Promise<BatchQualityReport> {
    // Run answerability predictions in batch for efficiency
    const answerabilityResults = await this.answerabilityPredictor.predictBatch(
      queries,
      organizationDomain,
      organizationId
    );

    // Assess each query
    const queryScores = queries.map((query, index) => {
      const complexityResult = this.complexityScorer.score(query);
      const conversationalityResult = this.conversationalityScorer.score(query);
      const intentResult = this.intentClassifier.classify(query);
      const answerabilityResult = answerabilityResults[index];

      const overallScore = Math.round(
        complexityResult.score * 0.3 +
          conversationalityResult.score * 0.3 +
          intentResult.score * 0.2 +
          answerabilityResult.score * 0.2
      );

      const allIssues = [
        ...complexityResult.issues,
        ...conversationalityResult.issues,
        ...answerabilityResult.issues,
      ];

      const passed = overallScore >= threshold;

      let recommendation: string;
      if (passed && answerabilityResult.willCiteBrand) {
        recommendation = `EXCELLENT: High-quality query likely to generate brand citations.`;
      } else if (passed && !answerabilityResult.willCiteBrand) {
        recommendation = `GOOD STRUCTURE: Good structure but may not cite brand.`;
      } else if (!passed && answerabilityResult.willCiteBrand) {
        recommendation = `NEEDS REFINEMENT: May cite brand but structure could be improved.`;
      } else {
        recommendation = `REQUIRES REGENERATION: Low quality and unlikely to cite brand.`;
      }

      return {
        query,
        score: {
          overallScore,
          breakdown: {
            complexity: complexityResult.score,
            conversationality: conversationalityResult.score,
            intent: intentResult.score,
            answerability: answerabilityResult.score,
          },
          passed,
          issues: allIssues,
          intent: {
            primary: intentResult.primaryIntent,
            confidence: intentResult.confidence,
          },
          answerability: {
            willCiteBrand: answerabilityResult.willCiteBrand,
            confidence: answerabilityResult.confidence,
            recommendation: answerabilityResult.recommendation,
          },
          recommendation,
          assessmentCost: answerabilityResult.cost,
        },
      };
    });

    // Calculate aggregate statistics
    const passedQueries = queryScores.filter((q) => q.score.passed);
    const averageScore =
      queryScores.reduce((sum, q) => sum + q.score.overallScore, 0) / queryScores.length;
    const passRate = (passedQueries.length / queryScores.length) * 100;
    const totalCost = queryScores.reduce((sum, q) => sum + q.score.assessmentCost, 0);
    const rejectedCount = queryScores.length - passedQueries.length;

    // Check intent diversity
    const diversityCheck = this.intentClassifier.checkIntentDiversity(queries);

    return {
      queries: queryScores,
      aggregate: {
        averageScore: Math.round(averageScore),
        passRate: Math.round(passRate),
        totalCost,
        intentDiversity: diversityCheck.diversityScore,
        rejectedCount,
      },
      intentDistribution: diversityCheck.distribution,
    };
  }

  /**
   * Filter batch to only high-quality queries
   *
   * @param queries - Array of queries
   * @param organizationDomain - Target brand domain
   * @param organizationId - Organization ID
   * @param threshold - Minimum score to pass (default: 65)
   * @returns Filtered queries that passed quality check
   */
  async filterHighQuality(
    queries: string[],
    organizationDomain: string,
    organizationId: string,
    threshold: number = 65
  ): Promise<{
    passed: string[];
    rejected: Array<{ query: string; score: number; reason: string }>;
    report: BatchQualityReport;
  }> {
    const report = await this.assessBatch(queries, organizationDomain, organizationId, threshold);

    const passed = report.queries.filter((q) => q.score.passed).map((q) => q.query);

    const rejected = report.queries
      .filter((q) => !q.score.passed)
      .map((q) => ({
        query: q.query,
        score: q.score.overallScore,
        reason: q.score.recommendation,
      }));

    return {
      passed,
      rejected,
      report,
    };
  }
}
