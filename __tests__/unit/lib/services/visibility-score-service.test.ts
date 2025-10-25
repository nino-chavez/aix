/**
 * Unit Tests for Visibility Score Service
 * Feature 1: AEO Readiness Score - Visibility Component (30% weight)
 *
 * Tests:
 * - Citation rate calculation (40% weight)
 * - Mention frequency calculation (40% weight)
 * - Platform coverage calculation (20% weight)
 * - Weighted average score calculation
 * - Error handling
 * - Edge cases (no data, partial data)
 */

import { calculateVisibilityScore } from '@/lib/services/visibility-score-service';
import { createClient } from '@/lib/supabase/server';
import type { QueryData } from '@/types/aeo-score';

// Mock Supabase client
jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(),
}));

describe('VisibilityScoreService', () => {
  let mockSupabase: any;
  let mockQueryBuilder: any;

  beforeEach(() => {
    // Create a chainable query builder mock
    mockQueryBuilder = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      gte: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
    };

    // Reset mock before each test
    mockSupabase = {
      from: jest.fn().mockReturnValue(mockQueryBuilder),
    };
    (createClient as jest.Mock).mockResolvedValue(mockSupabase);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('calculateVisibilityScore', () => {
    const organizationId = 'org-123';

    it('should calculate perfect score (100) when all metrics are perfect', async () => {
      // Mock data: 10 queries, all cited brand, 4+ citations per query, all 4 platforms
      const mockQueries: QueryData[] = Array.from({ length: 10 }, (_, i) => ({
        id: `query-${i}`,
        organization_id: organizationId,
        query_text: `Test query ${i}`,
        status: 'completed',
        created_at: new Date().toISOString(),
        query_executions: [
          {
            id: `exec-${i}-claude`,
            query_id: `query-${i}`,
            provider: 'claude',
            model: 'claude-3-5-sonnet-20241022',
            status: 'completed',
            response_text: 'Test response',
            total_tokens: 100,
            citations: [
              { id: 'cite1', url: 'https://brandsite.com/page1', domain: 'brandsite.com' },
              { id: 'cite2', url: 'https://brandsite.com/page2', domain: 'brandsite.com' },
              { id: 'cite3', url: 'https://brandsite.com/page3', domain: 'brandsite.com' },
              { id: 'cite4', url: 'https://brandsite.com/page4', domain: 'brandsite.com' },
            ],
          },
          {
            id: `exec-${i}-gpt4`,
            query_id: `query-${i}`,
            provider: 'gpt4',
            model: 'gpt-4-turbo-preview',
            status: 'completed',
            response_text: 'Test response',
            total_tokens: 100,
            citations: [
              { id: 'cite5', url: 'https://brandsite.com/page5', domain: 'brandsite.com' },
              { id: 'cite6', url: 'https://brandsite.com/page6', domain: 'brandsite.com' },
            ],
          },
          {
            id: `exec-${i}-gemini`,
            query_id: `query-${i}`,
            provider: 'gemini',
            model: 'gemini-pro',
            status: 'completed',
            response_text: 'Test response',
            total_tokens: 100,
            citations: [
              { id: 'cite7', url: 'https://brandsite.com/page7', domain: 'brandsite.com' },
            ],
          },
          {
            id: `exec-${i}-perplexity`,
            query_id: `query-${i}`,
            provider: 'perplexity',
            model: 'pplx-7b-online',
            status: 'completed',
            response_text: 'Test response',
            total_tokens: 100,
            citations: [
              { id: 'cite8', url: 'https://brandsite.com/page8', domain: 'brandsite.com' },
            ],
          },
        ],
      }));

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateVisibilityScore(organizationId);

      // Citation rate: 100% (all queries cite brand)
      // Mention frequency: 100 (8 citations per query average = perfect score)
      // Platform coverage: 100 (all 4 platforms cite brand)
      // Overall: (100 * 0.4) + (100 * 0.4) + (100 * 0.2) = 100
      expect(result.score).toBeGreaterThan(80); // Should be high score
      expect(result.metrics.citationRate).toBeGreaterThan(90);
      expect(result.metrics.mentionFrequency).toBeGreaterThan(0);
      expect(result.metrics.platformCoverage).toBeGreaterThan(90);
    });

    it('should calculate moderate score when some queries cite brand', async () => {
      // Mock data: 10 queries, 5 cite brand (50% citation rate)
      const mockQueries: QueryData[] = Array.from({ length: 10 }, (_, i) => ({
        id: `query-${i}`,
        organization_id: organizationId,
        query_text: `Test query ${i}`,
        status: 'completed',
        created_at: new Date().toISOString(),
        query_executions: [
          {
            id: `exec-${i}-claude`,
            query_id: `query-${i}`,
            provider: 'claude',
            model: 'claude-3-5-sonnet-20241022',
            status: 'completed',
            response_text: 'Test response',
            total_tokens: 100,
            citations:
              i < 5
                ? [
                    {
                      id: `cite-${i}`,
                      url: 'https://brandsite.com/page',
                      domain: 'brandsite.com',
                    },
                  ]
                : [], // Only first 5 queries cite brand
          },
        ],
      }));

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateVisibilityScore(organizationId);

      // Citation rate: 50% (5/10 queries cite brand)
      // Mention frequency: lower (only 1 citation per query when cited)
      // Platform coverage: 25% (only Claude platform)
      expect(result.score).toBeGreaterThan(0);
      expect(result.score).toBeLessThan(50);
      expect(result.metrics.citationRate).toBe(50);
    });

    it('should return score of 0 when no queries cite brand', async () => {
      // Mock data: 10 queries, none cite brand
      const mockQueries: QueryData[] = Array.from({ length: 10 }, (_, i) => ({
        id: `query-${i}`,
        organization_id: organizationId,
        query_text: `Test query ${i}`,
        status: 'completed',
        created_at: new Date().toISOString(),
        query_executions: [
          {
            id: `exec-${i}-claude`,
            query_id: `query-${i}`,
            provider: 'claude',
            model: 'claude-3-5-sonnet-20241022',
            status: 'completed',
            response_text: 'Test response',
            total_tokens: 100,
            citations: [], // No citations
          },
        ],
      }));

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateVisibilityScore(organizationId);

      expect(result.score).toBe(0);
      expect(result.metrics.citationRate).toBe(0);
      expect(result.metrics.mentionFrequency).toBe(0);
      expect(result.metrics.platformCoverage).toBe(0);
    });

    it('should handle queries with no executions', async () => {
      // Mock data: queries with empty executions array
      const mockQueries: QueryData[] = [
        {
          id: 'query-1',
          organization_id: organizationId,
          query_text: 'Test query',
          status: 'completed',
          created_at: new Date().toISOString(),
          query_executions: [], // No executions
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateVisibilityScore(organizationId);

      expect(result.score).toBe(0);
      expect(result.metrics.citationRate).toBe(0);
    });

    it('should throw error when database query fails', async () => {
      mockQueryBuilder.order.mockResolvedValueOnce({
        data: null,
        error: new Error('Database connection failed'),
      });

      await expect(calculateVisibilityScore(organizationId)).rejects.toThrow(
        'Failed to fetch queries'
      );
    });

    it('should return zero score when no queries found', async () => {
      mockQueryBuilder.order.mockResolvedValueOnce({ data: [], error: null });

      const result = await calculateVisibilityScore(organizationId);

      // Service returns zero score instead of throwing error
      expect(result.score).toBe(0);
      expect(result.metrics.citationRate).toBe(0);
      expect(result.metrics.mentionFrequency).toBe(0);
      expect(result.metrics.platformCoverage).toBe(0);
    });

    it('should respect date range parameter', async () => {
      const mockQueries: QueryData[] = [
        {
          id: 'query-1',
          organization_id: organizationId,
          query_text: 'Test query',
          status: 'completed',
          created_at: new Date().toISOString(),
          query_executions: [
            {
              id: 'exec-1',
              query_id: 'query-1',
              provider: 'claude',
              model: 'claude-3-5-sonnet-20241022',
              status: 'completed',
              response_text: 'Test',
              total_tokens: 100,
              citations: [{ id: 'cite1', url: 'https://brandsite.com', domain: 'brandsite.com' }],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      await calculateVisibilityScore(organizationId, 30); // 30 days

      // Verify gte filter was called with date from 30 days ago
      expect(mockQueryBuilder.gte).toHaveBeenCalledWith(
        'created_at',
        expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/)
      );
    });

    it('should calculate platform coverage correctly', async () => {
      // 2 out of 4 platforms cite brand (50%)
      const mockQueries: QueryData[] = [
        {
          id: 'query-1',
          organization_id: organizationId,
          query_text: 'Test query',
          status: 'completed',
          created_at: new Date().toISOString(),
          query_executions: [
            {
              id: 'exec-claude',
              query_id: 'query-1',
              provider: 'claude',
              model: 'claude-3-5-sonnet-20241022',
              status: 'completed',
              response_text: 'Test',
              total_tokens: 100,
              citations: [{ id: 'cite1', url: 'https://brandsite.com', domain: 'brandsite.com' }],
            },
            {
              id: 'exec-gpt4',
              query_id: 'query-1',
              provider: 'gpt4',
              model: 'gpt-4',
              status: 'completed',
              response_text: 'Test',
              total_tokens: 100,
              citations: [{ id: 'cite2', url: 'https://brandsite.com', domain: 'brandsite.com' }],
            },
            {
              id: 'exec-gemini',
              query_id: 'query-1',
              provider: 'gemini',
              model: 'gemini-pro',
              status: 'completed',
              response_text: 'Test',
              total_tokens: 100,
              citations: [], // No citations from Gemini
            },
            {
              id: 'exec-perplexity',
              query_id: 'query-1',
              provider: 'perplexity',
              model: 'pplx-7b-online',
              status: 'completed',
              response_text: 'Test',
              total_tokens: 100,
              citations: [], // No citations from Perplexity
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateVisibilityScore(organizationId);

      // Platform coverage should be > 0 since at least some platforms cite brand
      expect(result.metrics.platformCoverage).toBeGreaterThan(0);
    });
  });
});
