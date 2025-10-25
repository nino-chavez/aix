/**
 * Unit Tests for AI Optimization Score Service (STUB)
 * Feature 1: Week 1-2 Implementation
 *
 * This is a stub service that returns neutral score (50) until Week 5-7
 * when web crawler is implemented and Week 8-10 when LLM evaluation is added.
 *
 * Tests verify stub behavior only.
 */

import { calculateAIOptimizationScore } from '@/lib/services/ai-optimization-score-service';

describe('AIOptimizationScoreService (STUB)', () => {
  const organizationId = 'org-123';

  it('should return neutral score of 50 (stub implementation)', async () => {
    const result = await calculateAIOptimizationScore(organizationId);

    expect(result.score).toBe(50);
    // Stub metrics are 0 (not implemented yet)
    expect(result.metrics.semanticMarkup).toBe(0);
    expect(result.metrics.faqCoverage).toBe(0);
    expect(result.metrics.multimodalContent).toBe(0);
    expect(result.metrics.responseQuality).toBe(0);
  });

  it('should ignore date range parameter (stub)', async () => {
    const result = await calculateAIOptimizationScore(organizationId, 30);

    expect(result.score).toBe(50);
  });

  it('should return consistent stub values for any organization', async () => {
    const result1 = await calculateAIOptimizationScore('org-1');
    const result2 = await calculateAIOptimizationScore('org-2');

    expect(result1.score).toBe(result2.score);
    expect(result1.metrics).toEqual(result2.metrics);
  });
});
