/**
 * Unit Tests for Content Readiness Score Service (STUB)
 * Feature 1: Week 1-2 Implementation
 *
 * This is a stub service that returns neutral score (50) until Week 5-7
 * when web crawler is implemented.
 *
 * Tests verify stub behavior only.
 */

import { calculateContentReadinessScore } from '@/lib/services/content-readiness-score-service';

describe('ContentReadinessScoreService (STUB)', () => {
  const organizationId = 'org-123';

  it('should return neutral score of 50 (stub implementation)', async () => {
    const result = await calculateContentReadinessScore(organizationId);

    expect(result.score).toBe(50);
    // Stub metrics are 0 (not implemented yet)
    expect(result.metrics.structuredData).toBe(0);
    expect(result.metrics.factualDensity).toBe(0);
    expect(result.metrics.crawlability).toBe(0);
    expect(result.metrics.contentGaps).toBe(0);
  });

  it('should ignore date range parameter (stub)', async () => {
    const result = await calculateContentReadinessScore(organizationId, 30);

    expect(result.score).toBe(50);
  });

  it('should return consistent stub values for any organization', async () => {
    const result1 = await calculateContentReadinessScore('org-1');
    const result2 = await calculateContentReadinessScore('org-2');

    expect(result1.score).toBe(result2.score);
    expect(result1.metrics).toEqual(result2.metrics);
  });
});
