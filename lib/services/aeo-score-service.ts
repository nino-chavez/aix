/**
 * AEO (Answer Engine Optimization) Score Service
 * Feature 1: Week 1-2 Implementation
 *
 * Calculates a comprehensive 0-100 score measuring brand readiness for AI search engines.
 * Orchestrates 4 sub-scores with weighted average:
 * - Visibility (30%): Citation rate, mention frequency, platform coverage
 * - Content Readiness (25%): Stub (50) - Week 5-7 implementation
 * - Data Quality (25%): Citation diversity, information accuracy
 * - AI Optimization (20%): Stub (50) - Week 5-7 implementation
 */

import { createClient } from '@/lib/supabase/server';
import { calculateVisibilityScore } from './visibility-score-service';
import { calculateDataQualityScore } from './data-quality-score-service';
import { calculateContentReadinessScore } from './content-readiness-score-service';
import { calculateAIOptimizationScore } from './ai-optimization-score-service';

import type {
  AEOScore,
  AEOScoreBreakdown,
  AEOScoreCalculationInput,
  AEOScoreWeights,
  AEOScoreError,
} from '@/types/aeo-score';
import { determineScoreStatus, DEFAULT_SCORE_WEIGHTS } from '@/types/aeo-score';

// =====================================================
// Constants
// =====================================================

const MINIMUM_QUERIES_REQUIRED = 10;
const DEFAULT_DATE_RANGE_DAYS = 90;
const CALCULATION_TIMEOUT_MS = 5000; // 5 seconds max

// =====================================================
// Main Function
// =====================================================

export async function calculateAEOScore(
  input: AEOScoreCalculationInput,
  weights: AEOScoreWeights = DEFAULT_SCORE_WEIGHTS
): Promise<AEOScore> {
  const startTime = Date.now();
  const { organizationId, dateRangeDays = DEFAULT_DATE_RANGE_DAYS } = input;

  console.log('[AEO Score] Starting calculation for organization:', {
    organizationId,
    dateRangeDays,
    weights,
  });

  // 1. Validate data availability
  await validateDataAvailability(organizationId, dateRangeDays);

  try {
    // 2. Calculate all sub-scores in parallel (performance optimization)
    const [visibilityResult, contentReadinessResult, dataQualityResult, aiOptimizationResult] =
      await Promise.all([
        calculateVisibilityScore(organizationId, dateRangeDays),
        calculateContentReadinessScore(organizationId, dateRangeDays),
        calculateDataQualityScore(organizationId, dateRangeDays),
        calculateAIOptimizationScore(organizationId, dateRangeDays),
      ]);

    // 3. Extract scores
    const visibility = visibilityResult.score;
    const contentReadiness = contentReadinessResult.score;
    const dataQuality = dataQualityResult.score;
    const aiOptimization = aiOptimizationResult.score;

    // 4. Calculate weighted average
    const overall = Math.round(
      visibility * weights.visibility +
        contentReadiness * weights.contentReadiness +
        dataQuality * weights.dataQuality +
        aiOptimization * weights.aiOptimization
    );

    // 5. Determine status
    const status = determineScoreStatus(overall);

    // 6. Get query count for metadata
    const queryCount = await getQueryCount(organizationId, dateRangeDays);

    const calculationTime = Date.now() - startTime;

    console.log('[AEO Score] Calculation complete:', {
      organizationId,
      overall,
      status,
      calculationTime: `${calculationTime}ms`,
      scores: {
        visibility,
        contentReadiness,
        dataQuality,
        aiOptimization,
      },
    });

    // 7. Ensure calculation didn't timeout
    if (calculationTime > CALCULATION_TIMEOUT_MS) {
      console.warn('[AEO Score] Calculation exceeded timeout:', {
        calculationTime: `${calculationTime}ms`,
        timeout: `${CALCULATION_TIMEOUT_MS}ms`,
      });
    }

    return {
      overall,
      visibility,
      contentReadiness,
      dataQuality,
      aiOptimization,
      status,
      timestamp: new Date().toISOString(),
      metadata: {
        queryCount,
        dateRange: {
          from: getFromDate(dateRangeDays).toISOString(),
          to: new Date().toISOString(),
        },
        cached: false,
        calculatedAt: new Date().toISOString(),
        version: '1.0.0',
      },
    };
  } catch (error) {
    console.error('[AEO Score] Calculation error:', error);
    throw createAEOScoreError(
      'CALCULATION_ERROR',
      `Failed to calculate AEO score: ${error instanceof Error ? error.message : 'Unknown error'}`,
      { organizationId, error }
    );
  }
}

// =====================================================
// Breakdown Function (with detailed metrics)
// =====================================================

export async function calculateAEOScoreBreakdown(
  input: AEOScoreCalculationInput,
  weights: AEOScoreWeights = DEFAULT_SCORE_WEIGHTS
): Promise<AEOScoreBreakdown> {
  const { organizationId, dateRangeDays = DEFAULT_DATE_RANGE_DAYS } = input;

  // Calculate score
  const score = await calculateAEOScore(input, weights);

  // Get detailed metrics
  const [visibilityResult, contentReadinessResult, dataQualityResult, aiOptimizationResult] =
    await Promise.all([
      calculateVisibilityScore(organizationId, dateRangeDays),
      calculateContentReadinessScore(organizationId, dateRangeDays),
      calculateDataQualityScore(organizationId, dateRangeDays),
      calculateAIOptimizationScore(organizationId, dateRangeDays),
    ]);

  return {
    score,
    visibility: visibilityResult.metrics,
    contentReadiness: contentReadinessResult.metrics,
    dataQuality: dataQualityResult.metrics,
    aiOptimization: aiOptimizationResult.metrics,
  };
}

// =====================================================
// Helper Functions
// =====================================================

async function validateDataAvailability(
  organizationId: string,
  dateRangeDays: number
): Promise<void> {
  const queryCount = await getQueryCount(organizationId, dateRangeDays);

  if (queryCount < MINIMUM_QUERIES_REQUIRED) {
    throw createAEOScoreError(
      'INSUFFICIENT_DATA',
      `Minimum ${MINIMUM_QUERIES_REQUIRED} completed queries required. Found ${queryCount} queries.`,
      { organizationId, queryCount, minimumRequired: MINIMUM_QUERIES_REQUIRED }
    );
  }
}

async function getQueryCount(organizationId: string, dateRangeDays: number): Promise<number> {
  const supabase = await createClient();
  const fromDate = getFromDate(dateRangeDays);

  const { count, error } = await supabase
    .from('queries')
    .select('*', { count: 'exact', head: true })
    .eq('organization_id', organizationId)
    .eq('status', 'completed')
    .gte('created_at', fromDate.toISOString());

  if (error) {
    console.error('[AEO Score] Error getting query count:', error);
    throw new Error(`Failed to get query count: ${error.message}`);
  }

  return count || 0;
}

function getFromDate(dateRangeDays: number): Date {
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - dateRangeDays);
  return fromDate;
}

function createAEOScoreError(
  code: AEOScoreError['code'],
  message: string,
  details?: Record<string, unknown>
): Error {
  const error = new Error(message) as Error & { code: string; details?: Record<string, unknown> };
  error.code = code;
  error.details = details;
  return error;
}

// =====================================================
// Exports
// =====================================================

export { MINIMUM_QUERIES_REQUIRED, DEFAULT_DATE_RANGE_DAYS };
