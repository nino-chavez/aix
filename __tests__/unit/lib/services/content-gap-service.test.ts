/**
 * Unit Tests for Content Gap Analysis Service
 * Feature 4: Content Gap Analysis
 *
 * Tests:
 * - Gap identification (organization vs competitor coverage)
 * - Coverage scoring
 * - Priority calculation
 * - Topic clustering
 * - Recommendations generation
 */

import { analyzeContentGaps } from '@/lib/services/content-gap-service';
import { createClient } from '@/lib/supabase/server';
import { getOpenAIEmbeddings } from '@/lib/api/openai-client';
import type { ContentGapAnalysisInput } from '@/types/content-gap';

// Mock dependencies
jest.mock('@/lib/supabase/server');
jest.mock('@/lib/api/openai-client');

describe('ContentGapService', () => {
  let mockSupabase: any;
  let mockQueryBuilder: any;

  beforeEach(() => {
    // Create chainable query builder mock
    mockQueryBuilder = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      gte: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
    };

    mockSupabase = {
      from: jest.fn().mockReturnValue(mockQueryBuilder),
    };

    (createClient as jest.Mock).mockResolvedValue(mockSupabase);
    jest.clearAllMocks();
  });

  describe('analyzeContentGaps', () => {
    const baseInput: ContentGapAnalysisInput = {
      organizationId: 'org-123',
      organizationDomain: 'example.com',
      competitorDomains: ['competitor1.com', 'competitor2.com'],
      queries: ['how much do solar panels cost', 'what is renewable energy'],
      dateRangeDays: 90,
      minGapThreshold: 30,
    };

    it('should identify queries with missing coverage', async () => {
      // Mock query execution data
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [
          {
            query_text: 'how much do solar panels cost',
            query_executions: [
              {
                provider: 'claude',
                citations: [
                  { domain: 'competitor1.com' },
                  { domain: 'competitor2.com' },
                ],
              },
            ],
          },
        ],
        error: null,
      });

      // Mock embeddings (for clustering)
      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [1.0, 0.0, 0.0],
      ]);

      const result = await analyzeContentGaps(baseInput);

      expect(result.gaps).toHaveLength(1);
      expect(result.gaps[0].query).toBe('how much do solar panels cost');
      expect(result.gaps[0].coverage.status).toBe('competitor_only');
      expect(result.gaps[0].coverage.organizationMentions).toBe(0);
      expect(result.gaps[0].coverage.competitorMentions).toBe(2);
    });

    it('should calculate coverage score correctly', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [
          {
            query_text: 'how much do solar panels cost',
            query_executions: [
              {
                provider: 'claude',
                citations: [
                  { domain: 'example.com' },
                  { domain: 'competitor1.com' },
                  { domain: 'competitor2.com' },
                  { domain: 'competitor1.com' },
                ],
              },
            ],
          },
        ],
        error: null,
      });

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([[1.0, 0.0, 0.0]]);

      const result = await analyzeContentGaps(baseInput);

      // Coverage: 1 org / 4 total = 25%
      expect(result.gaps[0].coverage.organizationMentions).toBe(1);
      expect(result.gaps[0].coverage.competitorMentions).toBe(3);
      expect(result.gaps[0].coverage.totalMentions).toBe(4);
      expect(result.gaps[0].coverage.coverageScore).toBe(25);
    });

    it('should set status to "covered" for high coverage (>= 60%)', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [
          {
            query_text: 'test query',
            query_executions: [
              {
                provider: 'claude',
                citations: [
                  { domain: 'example.com' },
                  { domain: 'example.com' },
                  { domain: 'example.com' },
                  { domain: 'competitor1.com' },
                  { domain: 'competitor2.com' },
                ],
              },
            ],
          },
        ],
        error: null,
      });

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([[1.0, 0.0, 0.0]]);

      const result = await analyzeContentGaps({
        ...baseInput,
        queries: ['test query'],
        minGapThreshold: 50, // Only include if < 50%
      });

      // Coverage: 3/5 = 60% (covered status, but >= minGapThreshold so excluded)
      expect(result.gaps).toHaveLength(0); // Excluded due to high coverage
    });

    it('should set status to "partial" for medium coverage (30-59%)', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [
          {
            query_text: 'test query',
            query_executions: [
              {
                provider: 'claude',
                citations: [
                  { domain: 'example.com' },
                  { domain: 'competitor1.com' },
                  { domain: 'competitor2.com' },
                ],
              },
            ],
          },
        ],
        error: null,
      });

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([[1.0, 0.0, 0.0]]);

      const result = await analyzeContentGaps({
        ...baseInput,
        queries: ['test query'],
      });

      // Coverage: 1/3 = 33% (partial)
      expect(result.gaps[0].coverage.status).toBe('partial');
      expect(result.gaps[0].coverage.coverageScore).toBe(33);
    });

    it('should set priority to "critical" for competitor_only with >= 5 mentions', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [
          {
            query_text: 'test query',
            query_executions: [
              {
                provider: 'claude',
                citations: [
                  { domain: 'competitor1.com' },
                  { domain: 'competitor1.com' },
                  { domain: 'competitor1.com' },
                  { domain: 'competitor2.com' },
                  { domain: 'competitor2.com' },
                ],
              },
            ],
          },
        ],
        error: null,
      });

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([[1.0, 0.0, 0.0]]);

      const result = await analyzeContentGaps({
        ...baseInput,
        queries: ['test query'],
      });

      expect(result.gaps[0].coverage.status).toBe('competitor_only');
      expect(result.gaps[0].priority).toBe('critical');
    });

    it('should set priority to "high" for missing with >= 3 competitor mentions', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [
          {
            query_text: 'test query',
            query_executions: [
              {
                provider: 'claude',
                citations: [
                  { domain: 'competitor1.com' },
                  { domain: 'competitor2.com' },
                  { domain: 'competitor1.com' },
                ],
              },
            ],
          },
        ],
        error: null,
      });

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([[1.0, 0.0, 0.0]]);

      const result = await analyzeContentGaps({
        ...baseInput,
        queries: ['test query'],
      });

      // Coverage: 0/3 = 0% (missing)
      expect(result.gaps[0].coverage.status).toBe('missing');
      expect(result.gaps[0].priority).toBe('high');
    });

    it('should group queries into topic clusters using semantic similarity', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [
          {
            query_text: 'how much do solar panels cost',
            query_executions: [
              { provider: 'claude', citations: [{ domain: 'competitor1.com' }] },
            ],
          },
          {
            query_text: 'what is the price of solar panels',
            query_executions: [
              { provider: 'claude', citations: [{ domain: 'competitor1.com' }] },
            ],
          },
          {
            query_text: 'what is renewable energy',
            query_executions: [
              { provider: 'claude', citations: [{ domain: 'competitor1.com' }] },
            ],
          },
        ],
        error: null,
      });

      // First two queries are similar (> 0.75), third is different
      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [1.0, 0.0, 0.0],
        [0.8, 0.6, 0.0], // Similarity ~0.8 with first
        [0.0, 0.0, 1.0], // Different
      ]);

      const result = await analyzeContentGaps({
        ...baseInput,
        queries: [
          'how much do solar panels cost',
          'what is the price of solar panels',
          'what is renewable energy',
        ],
      });

      expect(result.topicClusters).toHaveLength(2);
      expect(result.topicClusters[0].queries).toContain('how much do solar panels cost');
      expect(result.topicClusters[0].queries).toContain('what is the price of solar panels');
    });

    it('should calculate summary statistics correctly', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [
          {
            query_text: 'query 1',
            query_executions: [
              {
                provider: 'claude',
                citations: [
                  { domain: 'competitor1.com' },
                  { domain: 'competitor1.com' },
                  { domain: 'competitor1.com' },
                  { domain: 'competitor2.com' },
                  { domain: 'competitor2.com' },
                ],
              },
            ],
          },
          {
            query_text: 'query 2',
            query_executions: [
              {
                provider: 'claude',
                citations: [
                  { domain: 'example.com' },
                  { domain: 'competitor1.com' },
                ],
              },
            ],
          },
        ],
        error: null,
      });

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [1.0, 0.0, 0.0],
        [0.0, 1.0, 0.0],
      ]);

      const result = await analyzeContentGaps({
        ...baseInput,
        queries: ['query 1', 'query 2', 'query 3'],
      });

      expect(result.summary.totalQueries).toBe(3);
      expect(result.summary.coveredQueries).toBe(1); // query 3 not in data
      expect(result.summary.competitorOnlyQueries).toBe(1); // query 1
      expect(result.summary.partialQueries).toBe(1); // query 2 (50% coverage)
    });

    it('should generate prioritized recommendations', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [
          {
            query_text: 'critical query',
            query_executions: [
              {
                provider: 'claude',
                citations: Array.from({ length: 10 }, () => ({ domain: 'competitor1.com' })),
              },
            ],
          },
        ],
        error: null,
      });

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([[1.0, 0.0, 0.0]]);

      const result = await analyzeContentGaps({
        ...baseInput,
        queries: ['critical query'],
      });

      expect(result.recommendations.immediate).toHaveLength(1);
      expect(result.recommendations.immediate[0]).toContain('critical query');
      expect(result.recommendations.immediate[0]).toContain('Create competitive content');
    });

    it('should handle queries not found in execution data', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [
          {
            query_text: 'different query',
            query_executions: [
              { provider: 'claude', citations: [{ domain: 'example.com' }] },
            ],
          },
        ],
        error: null,
      });

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([[1.0, 0.0, 0.0]]);

      const result = await analyzeContentGaps({
        ...baseInput,
        queries: ['query not in data'],
      });

      // Query not found = 0 coverage = missing
      expect(result.gaps[0].coverage.organizationMentions).toBe(0);
      expect(result.gaps[0].coverage.competitorMentions).toBe(0);
      expect(result.gaps[0].coverage.coverageScore).toBe(0);
    });

    it('should normalize domains for comparison', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [
          {
            query_text: 'test query',
            query_executions: [
              {
                provider: 'claude',
                citations: [
                  { domain: 'https://www.example.com/' },
                  { domain: 'example.com' },
                  { domain: 'http://Example.Com' },
                ],
              },
            ],
          },
        ],
        error: null,
      });

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([[1.0, 0.0, 0.0]]);

      const result = await analyzeContentGaps({
        ...baseInput,
        queries: ['test query'],
      });

      // All 3 citations should count as same domain
      expect(result.gaps[0].coverage.organizationMentions).toBe(3);
      expect(result.gaps[0].coverage.totalMentions).toBe(3);
    });

    it('should include metadata with date range and counts', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [],
        error: null,
      });

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([]);

      const result = await analyzeContentGaps(baseInput);

      expect(result.metadata).toBeDefined();
      expect(result.metadata.analyzedAt).toBeDefined();
      expect(result.metadata.dateRange).toBeDefined();
      expect(result.metadata.dateRange.from).toBeDefined();
      expect(result.metadata.dateRange.to).toBeDefined();
      expect(result.metadata.queryCount).toBe(2);
      expect(result.metadata.competitorCount).toBe(2);
    });

    it('should handle embedding failures gracefully', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [
          {
            query_text: 'test query',
            query_executions: [
              { provider: 'claude', citations: [{ domain: 'competitor1.com' }] },
            ],
          },
        ],
        error: null,
      });

      (getOpenAIEmbeddings as jest.Mock).mockRejectedValueOnce(
        new Error('OpenAI API failed')
      );

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const result = await analyzeContentGaps({
        ...baseInput,
        queries: ['test query'],
      });

      // Should still return gaps, but no clusters
      expect(result.gaps).toHaveLength(1);
      expect(result.topicClusters).toHaveLength(0);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[ContentGap] Clustering failed:',
        expect.any(Error)
      );

      consoleErrorSpy.mockRestore();
    });

    it('should use custom date range when provided', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [],
        error: null,
      });

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([]);

      await analyzeContentGaps({
        ...baseInput,
        dateRangeDays: 30,
      });

      // Verify date range was used in query
      expect(mockQueryBuilder.gte).toHaveBeenCalledWith(
        'created_at',
        expect.any(String)
      );
    });

    it('should use custom gap threshold when provided', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: [
          {
            query_text: 'test query',
            query_executions: [
              {
                provider: 'claude',
                citations: [
                  { domain: 'example.com' },
                  { domain: 'competitor1.com' },
                ],
              },
            ],
          },
        ],
        error: null,
      });

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([[1.0, 0.0, 0.0]]);

      const result = await analyzeContentGaps({
        ...baseInput,
        queries: ['test query'],
        minGapThreshold: 60, // Only include if < 60%
      });

      // Coverage: 1/2 = 50%, which is < 60%, so should be included
      expect(result.gaps).toHaveLength(1);
      expect(result.gaps[0].coverage.coverageScore).toBe(50);
    });

    it('should throw error on database query failure', async () => {
      mockQueryBuilder.gte.mockResolvedValueOnce({
        data: null,
        error: new Error('Database error'),
      });

      await expect(analyzeContentGaps(baseInput)).rejects.toThrow(
        'Failed to fetch query data'
      );
    });
  });
});
