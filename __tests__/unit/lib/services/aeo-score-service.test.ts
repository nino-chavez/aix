/**
 * Unit Tests for AEO Score Service (Main Orchestrator)
 * Feature 1: AEO Readiness Score
 *
 * Tests:
 * - Score calculation with weighted average (30%, 25%, 25%, 20%)
 * - Status determination (critical/needsImprovement/good/excellent)
 * - Data validation (minimum queries required)
 * - Error handling
 * - Metadata generation
 */

import { calculateAEOScore, MINIMUM_QUERIES_REQUIRED } from '@/lib/services/aeo-score-service';
import { calculateVisibilityScore } from '@/lib/services/visibility-score-service';
import { calculateContentReadinessScore } from '@/lib/services/content-readiness-score-service';
import { calculateDataQualityScore } from '@/lib/services/data-quality-score-service';
import { calculateAIOptimizationScore } from '@/lib/services/ai-optimization-score-service';
import { createClient } from '@/lib/supabase/server';

// Mock all sub-score services
jest.mock('@/lib/services/visibility-score-service');
jest.mock('@/lib/services/content-readiness-score-service');
jest.mock('@/lib/services/data-quality-score-service');
jest.mock('@/lib/services/ai-optimization-score-service');
jest.mock('@/lib/supabase/server');

describe('AEOScoreService (Main Orchestrator)', () => {
  let mockSupabase: any;
  let mockQueryBuilder: any;

  beforeEach(() => {
    // Create a chainable query builder mock
    mockQueryBuilder = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      gte: jest.fn().mockReturnThis(),
    };

    mockSupabase = {
      from: jest.fn().mockReturnValue(mockQueryBuilder),
    };
    (createClient as jest.Mock).mockResolvedValue(mockSupabase);

    // Reset all mocks
    jest.clearAllMocks();
  });

  describe('calculateAEOScore', () => {
    const organizationId = 'org-123';

    it('should calculate weighted average of 4 sub-scores', async () => {
      // Sufficient queries (validation + metadata)
      mockQueryBuilder.gte
        .mockResolvedValueOnce({ count: 10, error: null })
        .mockResolvedValueOnce({ count: 10, error: null });

      // Mock sub-scores
      (calculateVisibilityScore as jest.Mock).mockResolvedValueOnce({
        score: 80,
        metrics: { citationRate: 80, mentionFrequency: 5, platformCoverage: 75 },
      });
      (calculateContentReadinessScore as jest.Mock).mockResolvedValueOnce({
        score: 50,
        metrics: { structuredData: 0, factualDensity: 0, crawlability: 0, contentGaps: 0 },
      });
      (calculateDataQualityScore as jest.Mock).mockResolvedValueOnce({
        score: 60,
        metrics: { citationDiversity: 40, informationAccuracy: 100, sourceAuthority: 0, knowledgeBase: 0 },
      });
      (calculateAIOptimizationScore as jest.Mock).mockResolvedValueOnce({
        score: 50,
        metrics: { semanticMarkup: 0, faqCoverage: 0, multimodalContent: 0, responseQuality: 0 },
      });

      const result = await calculateAEOScore({ organizationId });

      // Overall = (80*0.30) + (50*0.25) + (60*0.25) + (50*0.20)
      //        = 24 + 12.5 + 15 + 10 = 61.5 = 62 (rounded)
      expect(result.overall).toBe(62);
      expect(result.visibility).toBe(80);
      expect(result.contentReadiness).toBe(50);
      expect(result.dataQuality).toBe(60);
      expect(result.aiOptimization).toBe(50);
    });

    it('should set status to "excellent" for score 76-100', async () => {
      mockQueryBuilder.gte
        .mockResolvedValueOnce({ count: 10, error: null })
        .mockResolvedValueOnce({ count: 10, error: null });

      (calculateVisibilityScore as jest.Mock).mockResolvedValueOnce({ score: 95, metrics: {} });
      (calculateContentReadinessScore as jest.Mock).mockResolvedValueOnce({ score: 90, metrics: {} });
      (calculateDataQualityScore as jest.Mock).mockResolvedValueOnce({ score: 92, metrics: {} });
      (calculateAIOptimizationScore as jest.Mock).mockResolvedValueOnce({ score: 88, metrics: {} });

      const result = await calculateAEOScore({ organizationId });

      // Overall = (95*0.30) + (90*0.25) + (92*0.25) + (88*0.20) = 91.6 = 92
      expect(result.overall).toBeGreaterThanOrEqual(76);
      expect(result.status).toBe('excellent');
    });

    it('should set status to "good" for score 51-75', async () => {
      mockQueryBuilder.gte
        .mockResolvedValueOnce({ count: 10, error: null })
        .mockResolvedValueOnce({ count: 10, error: null });

      (calculateVisibilityScore as jest.Mock).mockResolvedValueOnce({ score: 70, metrics: {} });
      (calculateContentReadinessScore as jest.Mock).mockResolvedValueOnce({ score: 60, metrics: {} });
      (calculateDataQualityScore as jest.Mock).mockResolvedValueOnce({ score: 65, metrics: {} });
      (calculateAIOptimizationScore as jest.Mock).mockResolvedValueOnce({ score: 60, metrics: {} });

      const result = await calculateAEOScore({ organizationId });

      expect(result.overall).toBeGreaterThanOrEqual(51);
      expect(result.overall).toBeLessThanOrEqual(75);
      expect(result.status).toBe('good');
    });

    it('should set status to "needsImprovement" for score 26-50', async () => {
      mockQueryBuilder.gte
        .mockResolvedValueOnce({ count: 10, error: null })
        .mockResolvedValueOnce({ count: 10, error: null });

      (calculateVisibilityScore as jest.Mock).mockResolvedValueOnce({ score: 40, metrics: {} });
      (calculateContentReadinessScore as jest.Mock).mockResolvedValueOnce({ score: 50, metrics: {} });
      (calculateDataQualityScore as jest.Mock).mockResolvedValueOnce({ score: 35, metrics: {} });
      (calculateAIOptimizationScore as jest.Mock).mockResolvedValueOnce({ score: 50, metrics: {} });

      const result = await calculateAEOScore({ organizationId });

      expect(result.overall).toBeGreaterThanOrEqual(26);
      expect(result.overall).toBeLessThanOrEqual(50);
      expect(result.status).toBe('needsImprovement');
    });

    it('should set status to "critical" for score 0-25', async () => {
      mockQueryBuilder.gte
        .mockResolvedValueOnce({ count: 10, error: null })
        .mockResolvedValueOnce({ count: 10, error: null });

      // Weighted: (0*0.30) + (50*0.25) + (0*0.25) + (50*0.20) = 22.5
      (calculateVisibilityScore as jest.Mock).mockResolvedValueOnce({ score: 0, metrics: {} });
      (calculateContentReadinessScore as jest.Mock).mockResolvedValueOnce({ score: 50, metrics: {} });
      (calculateDataQualityScore as jest.Mock).mockResolvedValueOnce({ score: 0, metrics: {} });
      (calculateAIOptimizationScore as jest.Mock).mockResolvedValueOnce({ score: 50, metrics: {} });

      const result = await calculateAEOScore({ organizationId });

      expect(result.overall).toBeLessThanOrEqual(25);
      expect(result.status).toBe('critical');
    });

    it('should throw error when insufficient queries', async () => {
      // Only 2 queries (minimum is 5)
      mockQueryBuilder.gte.mockResolvedValueOnce({ count: 2, error: null });

      await expect(calculateAEOScore({ organizationId })).rejects.toThrow(
        `Minimum ${MINIMUM_QUERIES_REQUIRED} completed queries required`
      );
    });

    it('should throw error when query count check fails', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        count: null,
        error: new Error('Database error'),
      });

      await expect(calculateAEOScore({ organizationId })).rejects.toThrow();
    });

    it('should include metadata in result', async () => {
      // First call for validation, second call for metadata
      mockQueryBuilder.gte
        .mockResolvedValueOnce({ count: 10, error: null })
        .mockResolvedValueOnce({ count: 10, error: null });

      (calculateVisibilityScore as jest.Mock).mockResolvedValueOnce({ score: 70, metrics: {} });
      (calculateContentReadinessScore as jest.Mock).mockResolvedValueOnce({ score: 50, metrics: {} });
      (calculateDataQualityScore as jest.Mock).mockResolvedValueOnce({ score: 60, metrics: {} });
      (calculateAIOptimizationScore as jest.Mock).mockResolvedValueOnce({ score: 50, metrics: {} });

      const result = await calculateAEOScore({ organizationId });

      expect(result.metadata).toBeDefined();
      expect(result.metadata?.queryCount).toBe(10);
      expect(result.metadata?.cached).toBe(false);
      expect(result.metadata?.version).toBe('1.0.0');
      expect(result.metadata?.dateRange).toBeDefined();
      expect(result.metadata?.dateRange.from).toBeDefined();
      expect(result.metadata?.dateRange.to).toBeDefined();
    });

    it('should use custom date range when provided', async () => {
      mockQueryBuilder.gte
        .mockResolvedValueOnce({ count: 10, error: null })
        .mockResolvedValueOnce({ count: 10, error: null });

      (calculateVisibilityScore as jest.Mock).mockResolvedValueOnce({ score: 70, metrics: {} });
      (calculateContentReadinessScore as jest.Mock).mockResolvedValueOnce({ score: 50, metrics: {} });
      (calculateDataQualityScore as jest.Mock).mockResolvedValueOnce({ score: 60, metrics: {} });
      (calculateAIOptimizationScore as jest.Mock).mockResolvedValueOnce({ score: 50, metrics: {} });

      await calculateAEOScore({ organizationId, dateRangeDays: 30 });

      // Verify all sub-scores were called with custom date range
      expect(calculateVisibilityScore).toHaveBeenCalledWith(organizationId, 30);
      expect(calculateContentReadinessScore).toHaveBeenCalledWith(organizationId, 30);
      expect(calculateDataQualityScore).toHaveBeenCalledWith(organizationId, 30);
      expect(calculateAIOptimizationScore).toHaveBeenCalledWith(organizationId, 30);
    });

    it('should use custom weights when provided', async () => {
      mockQueryBuilder.gte
        .mockResolvedValueOnce({ count: 10, error: null })
        .mockResolvedValueOnce({ count: 10, error: null });

      (calculateVisibilityScore as jest.Mock).mockResolvedValueOnce({ score: 100, metrics: {} });
      (calculateContentReadinessScore as jest.Mock).mockResolvedValueOnce({ score: 0, metrics: {} });
      (calculateDataQualityScore as jest.Mock).mockResolvedValueOnce({ score: 0, metrics: {} });
      (calculateAIOptimizationScore as jest.Mock).mockResolvedValueOnce({ score: 0, metrics: {} });

      // Custom weights: 100% visibility, 0% others
      const customWeights = {
        visibility: 1.0,
        contentReadiness: 0,
        dataQuality: 0,
        aiOptimization: 0,
      };

      const result = await calculateAEOScore({ organizationId }, customWeights);

      // Overall should equal visibility score with 100% weight
      expect(result.overall).toBe(100);
    });

    it('should include timestamp', async () => {
      mockQueryBuilder.gte
        .mockResolvedValueOnce({ count: 10, error: null })
        .mockResolvedValueOnce({ count: 10, error: null });

      (calculateVisibilityScore as jest.Mock).mockResolvedValueOnce({ score: 70, metrics: {} });
      (calculateContentReadinessScore as jest.Mock).mockResolvedValueOnce({ score: 50, metrics: {} });
      (calculateDataQualityScore as jest.Mock).mockResolvedValueOnce({ score: 60, metrics: {} });
      (calculateAIOptimizationScore as jest.Mock).mockResolvedValueOnce({ score: 50, metrics: {} });

      const beforeCalc = new Date();
      const result = await calculateAEOScore({ organizationId });
      const afterCalc = new Date();

      const timestamp = new Date(result.timestamp);
      expect(timestamp.getTime()).toBeGreaterThanOrEqual(beforeCalc.getTime());
      expect(timestamp.getTime()).toBeLessThanOrEqual(afterCalc.getTime());
    });
  });
});
