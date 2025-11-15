/**
 * Answerability Predictor
 * Predicts whether a query will generate citations for target brand
 *
 * Part of Phase 2: Query Quality Framework
 * Leverages Phase 1 grounded search infrastructure
 */

import { CitationPredictionService } from '@/lib/services/citation-prediction-service';
import type { QueryQualityIssue } from './complexity-scorer';

export interface AnswerabilityPredictionResult {
  score: number; // 0-100
  willCiteBrand: boolean;
  confidence: number; // 0-100
  cost: number; // Prediction cost
  issues: QueryQualityIssue[];
  recommendation: string;
}

/**
 * AnswerabilityPredictor
 *
 * Predicts if query will generate brand citations using grounded search
 * Integrates with Phase 1 citation prediction service
 *
 * Weight: 20% of total quality score
 */
export class AnswerabilityPredictor {
  private citationService: CitationPredictionService;

  constructor() {
    this.citationService = new CitationPredictionService();
  }

  /**
   * Predict if query will cite target brand
   *
   * @param query - The search query to evaluate
   * @param organizationDomain - Target brand domain (e.g., "salesforce.com")
   * @param organizationId - Organization ID for API key retrieval
   * @returns Prediction result with score and recommendation
   */
  async predict(
    query: string,
    organizationDomain: string,
    organizationId: string
  ): Promise<AnswerabilityPredictionResult> {
    const issues: QueryQualityIssue[] = [];

    try {
      // Use Phase 1 citation prediction service
      const prediction = await this.citationService.predictQueryCitations({
        query,
        organizationDomain,
        organizationId,
      });

      // Convert citation prediction to quality score
      let score = prediction.willCiteBrand ? 100 : 30;

      // Adjust score based on confidence
      if (prediction.confidence < 70) {
        score = score * (prediction.confidence / 100);
        issues.push({
          type: 'low_confidence',
          severity: 'medium',
          description: `Citation prediction has low confidence (${prediction.confidence}%)`,
          example: 'Consider testing with actual execution to validate',
        });
      }

      // Generate recommendation
      let recommendation: string;
      if (prediction.willCiteBrand && prediction.confidence >= 70) {
        recommendation = `HIGH QUALITY: Query likely to generate brand citations (${prediction.confidence}% confidence). Recommended for execution.`;
      } else if (prediction.willCiteBrand && prediction.confidence < 70) {
        recommendation = `MEDIUM QUALITY: Query may cite brand but confidence is uncertain (${prediction.confidence}%). Consider refining query or testing with actual execution.`;
      } else if (!prediction.willCiteBrand && prediction.confidence >= 70) {
        recommendation = `LOW QUALITY: Query unlikely to generate brand citations (${prediction.confidence}% confidence). Recommend regenerating or refining query.`;
      } else {
        recommendation = `UNCERTAIN: Cannot reliably predict citation outcome (${prediction.confidence}% confidence). Recommend testing with actual execution.`;
      }

      return {
        score: Math.round(score),
        willCiteBrand: prediction.willCiteBrand,
        confidence: prediction.confidence,
        cost: prediction.cost,
        issues,
        recommendation,
      };
    } catch (error) {
      // If prediction fails, return neutral score with warning
      issues.push({
        type: 'prediction_failed',
        severity: 'high',
        description: `Citation prediction failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        example: 'Ensure LLM provider API keys are configured correctly',
      });

      return {
        score: 50, // Neutral score when prediction unavailable
        willCiteBrand: false,
        confidence: 0,
        cost: 0,
        issues,
        recommendation:
          'UNCERTAIN: Citation prediction unavailable. Consider testing with actual execution or checking API key configuration.',
      };
    }
  }

  /**
   * Batch prediction for multiple queries
   *
   * @param queries - Array of queries to evaluate
   * @param organizationDomain - Target brand domain
   * @param organizationId - Organization ID for API key retrieval
   * @returns Array of prediction results
   */
  async predictBatch(
    queries: string[],
    organizationDomain: string,
    organizationId: string
  ): Promise<AnswerabilityPredictionResult[]> {
    // Use batch prediction from citation service for cost efficiency
    const batchResult = await this.citationService.predictBatchCitations({
      queries,
      organizationDomain,
      organizationId,
    });

    // Convert batch results to answerability predictions
    return batchResult.results.map((result) => {
      const issues: QueryQualityIssue[] = [];
      let score = result.willCiteBrand ? 100 : 30;

      if (result.confidence < 70) {
        score = score * (result.confidence / 100);
        issues.push({
          type: 'low_confidence',
          severity: 'medium',
          description: `Citation prediction has low confidence (${result.confidence}%)`,
          example: 'Consider testing with actual execution to validate',
        });
      }

      let recommendation: string;
      if (result.willCiteBrand && result.confidence >= 70) {
        recommendation = `HIGH QUALITY: Query likely to generate brand citations. Recommended for execution.`;
      } else if (result.willCiteBrand && result.confidence < 70) {
        recommendation = `MEDIUM QUALITY: Query may cite brand but confidence is uncertain. Consider refining.`;
      } else if (!result.willCiteBrand && result.confidence >= 70) {
        recommendation = `LOW QUALITY: Query unlikely to generate brand citations. Recommend regenerating.`;
      } else {
        recommendation = `UNCERTAIN: Cannot reliably predict citation outcome.`;
      }

      return {
        score: Math.round(score),
        willCiteBrand: result.willCiteBrand,
        confidence: result.confidence,
        cost: result.cost,
        issues,
        recommendation,
      };
    });
  }
}
