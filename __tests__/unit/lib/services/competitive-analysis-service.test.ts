/**
 * Unit Tests for Competitive Analysis Service
 * Feature 2: Competitive Benchmarking (Week 3)
 *
 * Tests:
 * - Competitive benchmark calculation
 * - Competitor score calculation
 * - Share of voice calculation (HHI, mention share)
 * - Market position calculation (rank, percentile)
 * - Gap analysis (leader, average, top 3)
 * - Domain normalization
 */

import { calculateCompetitiveBenchmark } from '@/lib/services/competitive-analysis-service';
import { calculateAEOScore } from '@/lib/services/aeo-score-service';
import { createClient } from '@/lib/supabase/server';

// Mock dependencies
jest.mock('@/lib/services/aeo-score-service');
jest.mock('@/lib/supabase/server');

describe('CompetitiveAnalysisService', () => {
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

    // Reset all mocks
    jest.clearAllMocks();
  });

  describe('calculateCompetitiveBenchmark', () => {
    const organizationId = 'org-123';
    const organizationDomain = 'example.com';
    const competitorDomains = ['competitor1.com', 'competitor2.com', 'competitor3.com'];

    it('should calculate complete competitive benchmark', async () => {
      // Mock organization AEO score
      (calculateAEOScore as jest.Mock).mockResolvedValueOnce({
        overall: 75,
        visibility: 80,
        contentReadiness: 70,
        dataQuality: 75,
        aiOptimization: 70,
        status: 'good',
      });

      // Mock queries with citations
      const mockQueries = [
        {
          id: 'query-1',
          query_executions: [
            {
              provider: 'claude',
              citations: [
                { domain: 'example.com', url: 'https://example.com/page1' },
                { domain: 'competitor1.com', url: 'https://competitor1.com/page1' },
              ],
            },
            {
              provider: 'gpt-4',
              citations: [
                { domain: 'example.com', url: 'https://example.com/page2' },
                { domain: 'competitor2.com', url: 'https://competitor2.com/page1' },
              ],
            },
          ],
        },
        {
          id: 'query-2',
          query_executions: [
            {
              provider: 'gemini',
              citations: [
                { domain: 'competitor1.com', url: 'https://competitor1.com/page2' },
                { domain: 'competitor3.com', url: 'https://competitor3.com/page1' },
              ],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateCompetitiveBenchmark({
        organizationId,
        organizationDomain,
        competitorDomains,
      });

      // Verify structure
      expect(result).toBeDefined();
      expect(result.organization).toBeDefined();
      expect(result.competitors).toHaveLength(3);
      expect(result.marketPosition).toBeDefined();
      expect(result.shareOfVoice).toBeDefined();
      expect(result.gapAnalysis).toBeDefined();
      expect(result.metadata).toBeDefined();

      // Verify organization data
      expect(result.organization.domain).toBe(organizationDomain);
      expect(result.organization.score.overall).toBe(75);
      expect(result.organization.citationCount).toBe(2);

      // Verify share of voice
      expect(result.shareOfVoice.totalCitations).toBe(6); // Fixed: 2 + 2 + 2 = 6
      expect(result.shareOfVoice.organizationCitations).toBe(2);
      expect(result.shareOfVoice.mentionShare).toBeGreaterThan(0);
    });

    it('should calculate market position correctly', async () => {
      (calculateAEOScore as jest.Mock).mockResolvedValueOnce({
        overall: 85,
        visibility: 90,
        contentReadiness: 80,
        dataQuality: 85,
        aiOptimization: 80,
        status: 'excellent',
      });

      const mockQueries = [
        {
          id: 'query-1',
          query_executions: [
            {
              provider: 'claude',
              citations: [
                { domain: 'example.com', url: 'https://example.com/page1' },
                { domain: 'example.com', url: 'https://example.com/page2' },
                { domain: 'example.com', url: 'https://example.com/page3' },
                { domain: 'competitor1.com', url: 'https://competitor1.com/page1' },
                { domain: 'competitor2.com', url: 'https://competitor2.com/page1' },
              ],
            },
          ],
        },
        {
          id: 'query-2',
          query_executions: [
            {
              provider: 'gpt-4',
              citations: [
                { domain: 'example.com', url: 'https://example.com/page4' },
                { domain: 'example.com', url: 'https://example.com/page5' },
              ],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateCompetitiveBenchmark({
        organizationId,
        organizationDomain,
        competitorDomains,
      });

      // With high score and many citations, should rank highly
      expect(result.marketPosition.rank).toBeLessThanOrEqual(2); // Top 2
      expect(result.marketPosition.totalCompetitors).toBe(4); // Org + 3 competitors
      expect(result.marketPosition.percentile).toBeGreaterThan(50);
    });

    it('should calculate share of voice with HHI', async () => {
      (calculateAEOScore as jest.Mock).mockResolvedValueOnce({
        overall: 60,
        visibility: 65,
        contentReadiness: 55,
        dataQuality: 60,
        aiOptimization: 55,
        status: 'good',
      });

      // Evenly distributed citations (low HHI)
      const mockQueries = [
        {
          id: 'query-1',
          query_executions: [
            {
              provider: 'claude',
              citations: [
                { domain: 'example.com' },
                { domain: 'example.com' },
                { domain: 'competitor1.com' },
                { domain: 'competitor1.com' },
                { domain: 'competitor2.com' },
                { domain: 'competitor2.com' },
                { domain: 'competitor3.com' },
                { domain: 'competitor3.com' },
              ],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateCompetitiveBenchmark({
        organizationId,
        organizationDomain,
        competitorDomains,
      });

      // Evenly distributed = low HHI (less concentrated)
      expect(result.shareOfVoice.herfindahlIndex).toBeLessThan(5000); // Well below max of 10000
      expect(result.shareOfVoice.mentionShare).toBeCloseTo(25, 0); // ~25% (2 of 8)
    });

    it('should calculate gap analysis correctly', async () => {
      (calculateAEOScore as jest.Mock).mockResolvedValueOnce({
        overall: 50, // Middle of the pack
        visibility: 55,
        contentReadiness: 50,
        dataQuality: 50,
        aiOptimization: 45,
        status: 'needsImprovement',
      });

      const mockQueries = [
        {
          id: 'query-1',
          query_executions: [
            {
              provider: 'claude',
              citations: [
                { domain: 'example.com' },
                { domain: 'example.com' },
                { domain: 'competitor1.com' },
                { domain: 'competitor1.com' },
                { domain: 'competitor1.com' },
                { domain: 'competitor1.com' },
                { domain: 'competitor2.com' },
                { domain: 'competitor3.com' },
              ],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateCompetitiveBenchmark({
        organizationId,
        organizationDomain,
        competitorDomains,
      });

      // Verify gap analysis structure
      expect(result.gapAnalysis.gapToLeader).toBeDefined();
      expect(result.gapAnalysis.gapToAverage).toBeDefined();
      expect(result.gapAnalysis.gapToTop3Average).toBeDefined();
      expect(result.gapAnalysis.leaderDomain).toBeDefined();
      expect(result.gapAnalysis.industryAverage).toBeDefined();
      expect(result.gapAnalysis.top3Average).toBeDefined();

      // Gap to leader should be positive (leader is ahead)
      expect(result.gapAnalysis.gapToLeader).toBeGreaterThanOrEqual(0);
    });

    it('should handle organization as market leader', async () => {
      (calculateAEOScore as jest.Mock).mockResolvedValueOnce({
        overall: 95,
        visibility: 98,
        contentReadiness: 92,
        dataQuality: 94,
        aiOptimization: 96,
        status: 'excellent',
      });

      const mockQueries = [
        {
          id: 'query-1',
          query_executions: [
            {
              provider: 'claude',
              citations: [
                { domain: 'example.com' },
                { domain: 'example.com' },
                { domain: 'example.com' },
                { domain: 'example.com' },
                { domain: 'example.com' },
                { domain: 'example.com' },
                { domain: 'competitor1.com' },
                { domain: 'competitor2.com' },
              ],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateCompetitiveBenchmark({
        organizationId,
        organizationDomain,
        competitorDomains,
      });

      // Should be rank #1
      expect(result.marketPosition.rank).toBe(1);
      expect(result.marketPosition.percentile).toBe(100);

      // Gap to leader should be 0 (is the leader)
      expect(result.gapAnalysis.gapToLeader).toBe(0);
      expect(result.gapAnalysis.leaderDomain).toBe(organizationDomain);
    });

    it('should normalize domains correctly', async () => {
      (calculateAEOScore as jest.Mock).mockResolvedValueOnce({
        overall: 70,
        visibility: 75,
        contentReadiness: 65,
        dataQuality: 70,
        aiOptimization: 70,
        status: 'good',
      });

      // Mix of domain formats: with/without protocol, www, trailing slash
      const mockQueries = [
        {
          id: 'query-1',
          query_executions: [
            {
              provider: 'claude',
              citations: [
                { domain: 'https://www.example.com/' },
                { domain: 'example.com' },
                { domain: 'http://example.com/page' },
                { domain: 'www.competitor1.com/' },
                { domain: 'https://competitor1.com' },
              ],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateCompetitiveBenchmark({
        organizationId,
        organizationDomain: 'example.com',
        competitorDomains: ['competitor1.com'],
      });

      // Should count all 3 example.com variations as same domain
      expect(result.organization.citationCount).toBe(3);

      // Should count both competitor1.com variations as same domain
      const competitor1 = result.competitors.find((c) => c.domain === 'competitor1.com');
      expect(competitor1?.citationCount).toBe(2);
    });

    it('should throw error when no queries found', async () => {
      (calculateAEOScore as jest.Mock).mockResolvedValueOnce({
        overall: 70,
        visibility: 75,
        contentReadiness: 65,
        dataQuality: 70,
        aiOptimization: 70,
        status: 'good',
      });

      mockQueryBuilder.order.mockResolvedValueOnce({ data: [], error: null });

      await expect(
        calculateCompetitiveBenchmark({
          organizationId,
          organizationDomain,
          competitorDomains,
        })
      ).rejects.toThrow('No completed queries found');
    });

    it('should throw error when database query fails', async () => {
      (calculateAEOScore as jest.Mock).mockResolvedValueOnce({
        overall: 70,
        visibility: 75,
        contentReadiness: 65,
        dataQuality: 70,
        aiOptimization: 70,
        status: 'good',
      });

      mockQueryBuilder.order.mockResolvedValueOnce({
        data: null,
        error: new Error('Database connection failed'),
      });

      await expect(
        calculateCompetitiveBenchmark({
          organizationId,
          organizationDomain,
          competitorDomains,
        })
      ).rejects.toThrow('Failed to fetch queries');
    });

    it('should handle competitor with zero citations', async () => {
      (calculateAEOScore as jest.Mock).mockResolvedValueOnce({
        overall: 80,
        visibility: 85,
        contentReadiness: 75,
        dataQuality: 80,
        aiOptimization: 75,
        status: 'excellent',
      });

      const mockQueries = [
        {
          id: 'query-1',
          query_executions: [
            {
              provider: 'claude',
              citations: [
                { domain: 'example.com' },
                { domain: 'example.com' },
                { domain: 'competitor1.com' },
                // competitor2 and competitor3 have zero citations
              ],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const result = await calculateCompetitiveBenchmark({
        organizationId,
        organizationDomain,
        competitorDomains: ['competitor1.com', 'competitor2.com', 'competitor3.com'],
      });

      // Find competitors with zero citations
      const competitor2 = result.competitors.find((c) => c.domain === 'competitor2.com');
      const competitor3 = result.competitors.find((c) => c.domain === 'competitor3.com');

      expect(competitor2?.citationCount).toBe(0);
      expect(competitor2?.visibility).toBe(0);
      // Note: With stub scores (contentReadiness: 50, dataQuality: 60, aiOptimization: 50),
      // overall score = 0*0.3 + 50*0.25 + 60*0.25 + 50*0.2 = 37.5 = "needsImprovement"
      expect(competitor2?.status).toBe('needsImprovement');

      expect(competitor3?.citationCount).toBe(0);
      expect(competitor3?.visibility).toBe(0);
      expect(competitor3?.status).toBe('needsImprovement');
    });

    it('should respect custom date range', async () => {
      (calculateAEOScore as jest.Mock).mockResolvedValueOnce({
        overall: 70,
        visibility: 75,
        contentReadiness: 65,
        dataQuality: 70,
        aiOptimization: 70,
        status: 'good',
      });

      const mockQueries = [
        {
          id: 'query-1',
          query_executions: [
            {
              provider: 'claude',
              citations: [{ domain: 'example.com' }],
            },
          ],
        },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const customDays = 30;
      const result = await calculateCompetitiveBenchmark({
        organizationId,
        organizationDomain,
        competitorDomains,
        dateRangeDays: customDays,
      });

      // Verify date range in metadata
      const expectedFrom = new Date();
      expectedFrom.setDate(expectedFrom.getDate() - customDays);

      const actualFrom = new Date(result.metadata.dateRange.from);
      const timeDiff = Math.abs(expectedFrom.getTime() - actualFrom.getTime());

      // Allow 1 second tolerance
      expect(timeDiff).toBeLessThan(1000);
    });

    it('should include metadata with query count and timestamp', async () => {
      (calculateAEOScore as jest.Mock).mockResolvedValueOnce({
        overall: 70,
        visibility: 75,
        contentReadiness: 65,
        dataQuality: 70,
        aiOptimization: 70,
        status: 'good',
      });

      const mockQueries = [
        { id: 'query-1', query_executions: [] },
        { id: 'query-2', query_executions: [] },
        { id: 'query-3', query_executions: [] },
      ];

      mockQueryBuilder.order.mockResolvedValueOnce({ data: mockQueries, error: null });

      const beforeCalc = new Date();
      const result = await calculateCompetitiveBenchmark({
        organizationId,
        organizationDomain,
        competitorDomains,
      });
      const afterCalc = new Date();

      expect(result.metadata.queryCount).toBe(3);
      expect(result.metadata.dateRange.from).toBeDefined();
      expect(result.metadata.dateRange.to).toBeDefined();

      const timestamp = new Date(result.metadata.timestamp);
      expect(timestamp.getTime()).toBeGreaterThanOrEqual(beforeCalc.getTime());
      expect(timestamp.getTime()).toBeLessThanOrEqual(afterCalc.getTime());
    });
  });
});
