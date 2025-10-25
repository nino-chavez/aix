/**
 * Unit Tests for Data Quality Score Service
 * Feature 1: AEO Readiness Score - Data Quality Component (25% weight)
 *
 * Tests:
 * - Citation diversity calculation (50% weight)
 * - Information accuracy stub (50% weight - default 100)
 * - Weighted average score calculation
 * - Error handling
 * - Edge cases (no data, single domain, multiple domains)
 */

import { calculateDataQualityScore } from '@/lib/services/data-quality-score-service';
import { createClient } from '@/lib/supabase/server';

// Mock Supabase client
jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(),
}));

describe('DataQualityScoreService', () => {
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

    mockSupabase = {
      from: jest.fn().mockReturnValue(mockQueryBuilder),
    };
    (createClient as jest.Mock).mockResolvedValue(mockSupabase);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('calculateDataQualityScore', () => {
    const organizationId = 'org-123';

    it('should calculate perfect diversity score (100) when all citations are from different domains', async () => {
      // 10 citations from 10 different domains = 100% diversity
      const mockQueries = [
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
              status: 'completed',
              citations: [
                { id: 'cite1', domain: 'domain1.com', url: 'https://domain1.com' },
                { id: 'cite2', domain: 'domain2.com', url: 'https://domain2.com' },
                { id: 'cite3', domain: 'domain3.com', url: 'https://domain3.com' },
                { id: 'cite4', domain: 'domain4.com', url: 'https://domain4.com' },
                { id: 'cite5', domain: 'domain5.com', url: 'https://domain5.com' },
                { id: 'cite6', domain: 'domain6.com', url: 'https://domain6.com' },
                { id: 'cite7', domain: 'domain7.com', url: 'https://domain7.com' },
                { id: 'cite8', domain: 'domain8.com', url: 'https://domain8.com' },
                { id: 'cite9', domain: 'domain9.com', url: 'https://domain9.com' },
                { id: 'cite10', domain: 'domain10.com', url: 'https://domain10.com' },
              ],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateDataQualityScore(organizationId);

      // Citation diversity: 100% (10 unique / 10 total)
      // Information accuracy: 100 (stub)
      // Overall: (100 * 0.5) + (100 * 0.5) = 100
      expect(result.score).toBeGreaterThan(95);
      expect(result.metrics.citationDiversity).toBe(100);
      expect(result.metrics.informationAccuracy).toBe(100);
    });

    it('should calculate low diversity score when all citations are from same domain', async () => {
      // 10 citations from 1 domain = 10% diversity
      const mockQueries = [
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
              status: 'completed',
              citations: Array.from({ length: 10 }, (_, i) => ({
                id: `cite${i}`,
                domain: 'samedomain.com',
                url: `https://samedomain.com/page${i}`,
              })),
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateDataQualityScore(organizationId);

      // Citation diversity: 10% (1 unique / 10 total)
      // Information accuracy: 100 (stub)
      // Overall: (10 * 0.5) + (100 * 0.5) = 55
      expect(result.score).toBeGreaterThan(50);
      expect(result.score).toBeLessThan(60);
      expect(result.metrics.citationDiversity).toBe(10);
      expect(result.metrics.informationAccuracy).toBe(100);
    });

    it('should calculate moderate diversity score with mixed domains', async () => {
      // 10 citations: 5 from domain1, 3 from domain2, 2 from domain3 = 30% diversity
      const mockQueries = [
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
              status: 'completed',
              citations: [
                ...Array.from({ length: 5 }, (_, i) => ({
                  id: `cite1-${i}`,
                  domain: 'domain1.com',
                  url: `https://domain1.com/page${i}`,
                })),
                ...Array.from({ length: 3 }, (_, i) => ({
                  id: `cite2-${i}`,
                  domain: 'domain2.com',
                  url: `https://domain2.com/page${i}`,
                })),
                ...Array.from({ length: 2 }, (_, i) => ({
                  id: `cite3-${i}`,
                  domain: 'domain3.com',
                  url: `https://domain3.com/page${i}`,
                })),
              ],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateDataQualityScore(organizationId);

      // Citation diversity: 30% (3 unique / 10 total)
      // Information accuracy: 100 (stub)
      // Overall: (30 * 0.5) + (100 * 0.5) = 65
      expect(result.score).toBeGreaterThan(60);
      expect(result.score).toBeLessThan(70);
      expect(result.metrics.citationDiversity).toBe(30);
    });

    it('should return baseline score when no citations exist', async () => {
      const mockQueries = [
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
              status: 'completed',
              citations: [],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateDataQualityScore(organizationId);

      // With no citations: diversity=0, accuracy=100 -> (0*0.5)+(100*0.5) = 50
      expect(result.score).toBe(50);
      expect(result.metrics.citationDiversity).toBe(0);
      expect(result.metrics.informationAccuracy).toBe(100);
    });

    it('should handle queries with no executions', async () => {
      const mockQueries = [
        {
          id: 'query-1',
          organization_id: organizationId,
          query_text: 'Test query',
          status: 'completed',
          created_at: new Date().toISOString(),
          query_executions: [],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateDataQualityScore(organizationId);

      // No citations = baseline score (50)
      expect(result.score).toBe(50);
      expect(result.metrics.citationDiversity).toBe(0);
    });

    it('should throw error when database query fails', async () => {
      mockQueryBuilder.order.mockResolvedValueOnce({
        data: null,
        error: new Error('Database connection failed'),
      });

      await expect(calculateDataQualityScore(organizationId)).rejects.toThrow(
        'Failed to fetch queries'
      );
    });

    it('should return neutral baseline when no queries found', async () => {
      mockQueryBuilder.order.mockResolvedValueOnce({ data: [], error: null });

      const result = await calculateDataQualityScore(organizationId);

      // No queries = neutral baseline (50)
      expect(result.score).toBe(50);
      expect(result.metrics.citationDiversity).toBe(0);
      expect(result.metrics.informationAccuracy).toBe(100);
    });

    it('should respect date range parameter', async () => {
      const mockQueries = [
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
              status: 'completed',
              citations: [{ id: 'cite1', domain: 'test.com', url: 'https://test.com' }],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      await calculateDataQualityScore(organizationId, 30); // 30 days

      // Verify gte filter was called with date from 30 days ago
      expect(mockQueryBuilder.gte).toHaveBeenCalledWith(
        'created_at',
        expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/)
      );
    });

    it('should handle citations with missing domain gracefully', async () => {
      const mockQueries = [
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
              status: 'completed',
              citations: [
                { id: 'cite1', domain: 'domain1.com', url: 'https://domain1.com' },
                { id: 'cite2', domain: null, url: 'https://example.com' }, // Missing domain
                { id: 'cite3', domain: 'domain2.com', url: 'https://domain2.com' },
              ],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateDataQualityScore(organizationId);

      // Should only count citations with valid domains (2 out of 2 valid = 100%)
      expect(result.score).toBeGreaterThan(50);
      expect(result.metrics.citationDiversity).toBeGreaterThan(0);
    });

    it('should calculate diversity correctly across multiple queries', async () => {
      const mockQueries = [
        {
          id: 'query-1',
          organization_id: organizationId,
          query_text: 'Test query 1',
          status: 'completed',
          created_at: new Date().toISOString(),
          query_executions: [
            {
              id: 'exec-1',
              query_id: 'query-1',
              provider: 'claude',
              status: 'completed',
              citations: [
                { id: 'cite1', domain: 'domain1.com', url: 'https://domain1.com' },
                { id: 'cite2', domain: 'domain2.com', url: 'https://domain2.com' },
              ],
            },
          ],
        },
        {
          id: 'query-2',
          organization_id: organizationId,
          query_text: 'Test query 2',
          status: 'completed',
          created_at: new Date().toISOString(),
          query_executions: [
            {
              id: 'exec-2',
              query_id: 'query-2',
              provider: 'gpt4',
              status: 'completed',
              citations: [
                { id: 'cite3', domain: 'domain1.com', url: 'https://domain1.com/page2' }, // Duplicate domain
                { id: 'cite4', domain: 'domain3.com', url: 'https://domain3.com' },
              ],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateDataQualityScore(organizationId);

      // Total: 4 citations, Unique: 3 domains = 75% diversity
      expect(result.metrics.citationDiversity).toBe(75);
    });
  });
});
