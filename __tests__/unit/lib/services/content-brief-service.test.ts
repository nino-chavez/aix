/**
 * Content Brief Service Unit Tests
 * Phase 5, Week 15-16: Testing
 *
 * Tests for content brief generation, prioritization, and management.
 */

import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import type { ContentBrief, GenerateContentBriefsInput } from '@/types/content-brief';

// Mock Supabase client
const mockSupabase = {
  from: jest.fn(),
};

jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(() => mockSupabase),
}));

// Import service after mocking
import {
  generateContentBriefs,
  createContentBrief,
  getContentBriefs,
} from '@/lib/services/content-brief-service';

describe('Content Brief Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateContentBriefs', () => {
    const mockBenchmark = {
      id: 'benchmark-1',
      organization_id: 'org-1',
      client_score: {
        domain: 'client.com',
      },
      competitor_domains: ['competitor1.com', 'competitor2.com'],
      created_at: new Date().toISOString(),
    };

    const mockQueries = [
      {
        id: 'query-1',
        query: 'What is the best enterprise software for team collaboration?',
        query_executions: [
          {
            provider: 'claude',
            citations: [
              { domain: 'competitor1.com', url: 'https://competitor1.com/article' },
              { domain: 'competitor1.com', url: 'https://competitor1.com/guide' },
              { domain: 'client.com', url: 'https://client.com/page' },
            ],
          },
          {
            provider: 'gpt4',
            citations: [
              { domain: 'competitor1.com', url: 'https://competitor1.com/blog' },
            ],
          },
        ],
      },
      {
        id: 'query-2',
        query: 'How to implement DevOps best practices',
        query_executions: [
          {
            provider: 'claude',
            citations: [
              { domain: 'competitor2.com', url: 'https://competitor2.com/devops' },
              { domain: 'competitor2.com', url: 'https://competitor2.com/guide' },
            ],
          },
        ],
      },
    ];

    it('should successfully generate content briefs from competitive benchmark', async () => {
      // Mock database responses
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competitive_benchmarks') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockBenchmark, error: null }),
          };
        }
        if (table === 'queries') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            gte: jest.fn().mockReturnThis(),
            order: jest.fn().mockResolvedValue({ data: mockQueries, error: null }),
          };
        }
        if (table === 'content_briefs') {
          return {
            insert: jest.fn().mockReturnThis(),
            select: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({
              data: {
                id: 'brief-1',
                organization_id: 'org-1',
                competitive_benchmark_id: 'benchmark-1',
                target_query: mockQueries[0].query,
                funnel_stage: 'decision',
                key_topics: ['enterprise', 'software', 'team', 'collaboration'],
                word_count_min: 1500,
                word_count_max: 2500,
                content_format: 'comparison',
                priority_score: 75,
                status: 'draft',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
              error: null,
            }),
          };
        }
        return {};
      });

      const input: GenerateContentBriefsInput = {
        competitiveBenchmarkId: 'benchmark-1',
        organizationId: 'org-1',
        maxBriefs: 10,
        minPriorityScore: 50,
      };

      const briefs = await generateContentBriefs(input);

      expect(briefs).toBeDefined();
      expect(Array.isArray(briefs)).toBe(true);
      expect(briefs.length).toBeGreaterThan(0);

      const brief = briefs[0];
      expect(brief.targetQuery).toBeDefined();
      expect(brief.priorityScore).toBeGreaterThanOrEqual(50);
      expect(brief.funnelStage).toMatch(/awareness|consideration|decision/);
    });

    it('should filter briefs by funnel stage', async () => {
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competitive_benchmarks') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockBenchmark, error: null }),
          };
        }
        if (table === 'queries') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            gte: jest.fn().mockReturnThis(),
            order: jest.fn().mockResolvedValue({ data: mockQueries, error: null }),
          };
        }
        if (table === 'content_briefs') {
          return {
            insert: jest.fn().mockReturnThis(),
            select: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({
              data: {
                id: 'brief-1',
                organization_id: 'org-1',
                competitive_benchmark_id: 'benchmark-1',
                target_query: mockQueries[0].query,
                funnel_stage: 'decision',
                key_topics: ['enterprise', 'software'],
                word_count_min: 1500,
                word_count_max: 2500,
                content_format: 'comparison',
                priority_score: 75,
                status: 'draft',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
              error: null,
            }),
          };
        }
        return {};
      });

      const input: GenerateContentBriefsInput = {
        competitiveBenchmarkId: 'benchmark-1',
        organizationId: 'org-1',
        funnelStageFilter: ['decision'],
      };

      const briefs = await generateContentBriefs(input);

      expect(briefs.every((b) => b.funnelStage === 'decision')).toBe(true);
    });

    it('should filter briefs by minimum priority score', async () => {
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competitive_benchmarks') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockBenchmark, error: null }),
          };
        }
        if (table === 'queries') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            gte: jest.fn().mockReturnThis(),
            order: jest.fn().mockResolvedValue({ data: mockQueries, error: null }),
          };
        }
        if (table === 'content_briefs') {
          return {
            insert: jest.fn().mockReturnThis(),
            select: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({
              data: {
                id: 'brief-1',
                organization_id: 'org-1',
                competitive_benchmark_id: 'benchmark-1',
                target_query: mockQueries[0].query,
                funnel_stage: 'decision',
                key_topics: ['enterprise', 'software'],
                word_count_min: 1500,
                word_count_max: 2500,
                content_format: 'comparison',
                priority_score: 80,
                status: 'draft',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
              error: null,
            }),
          };
        }
        return {};
      });

      const input: GenerateContentBriefsInput = {
        competitiveBenchmarkId: 'benchmark-1',
        organizationId: 'org-1',
        minPriorityScore: 70,
      };

      const briefs = await generateContentBriefs(input);

      expect(briefs.every((b) => b.priorityScore >= 70)).toBe(true);
    });

    it('should limit number of briefs returned', async () => {
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competitive_benchmarks') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockBenchmark, error: null }),
          };
        }
        if (table === 'queries') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            gte: jest.fn().mockReturnThis(),
            order: jest.fn().mockResolvedValue({ data: mockQueries, error: null }),
          };
        }
        if (table === 'content_briefs') {
          return {
            insert: jest.fn().mockReturnThis(),
            select: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({
              data: {
                id: 'brief-1',
                organization_id: 'org-1',
                competitive_benchmark_id: 'benchmark-1',
                target_query: mockQueries[0].query,
                funnel_stage: 'decision',
                key_topics: ['enterprise', 'software'],
                word_count_min: 1500,
                word_count_max: 2500,
                content_format: 'comparison',
                priority_score: 75,
                status: 'draft',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
              error: null,
            }),
          };
        }
        return {};
      });

      const input: GenerateContentBriefsInput = {
        competitiveBenchmarkId: 'benchmark-1',
        organizationId: 'org-1',
        maxBriefs: 1,
      };

      const briefs = await generateContentBriefs(input);

      expect(briefs.length).toBeLessThanOrEqual(1);
    });

    it('should return empty array when no queries available', async () => {
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competitive_benchmarks') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockBenchmark, error: null }),
          };
        }
        if (table === 'queries') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            gte: jest.fn().mockReturnThis(),
            order: jest.fn().mockResolvedValue({ data: [], error: null }),
          };
        }
        return {};
      });

      const input: GenerateContentBriefsInput = {
        competitiveBenchmarkId: 'benchmark-1',
        organizationId: 'org-1',
      };

      const briefs = await generateContentBriefs(input);

      expect(briefs).toEqual([]);
    });

    it('should throw error when benchmark not found', async () => {
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competitive_benchmarks') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: null, error: { message: 'Not found' } }),
          };
        }
        return {};
      });

      const input: GenerateContentBriefsInput = {
        competitiveBenchmarkId: 'invalid-id',
        organizationId: 'org-1',
      };

      await expect(generateContentBriefs(input)).rejects.toThrow();
    });
  });

  describe('createContentBrief', () => {
    it('should successfully create manual content brief', async () => {
      const mockBriefData = {
        id: 'brief-1',
        organization_id: 'org-1',
        target_query: 'How to optimize for AI search engines',
        funnel_stage: 'awareness',
        key_topics: ['AI', 'search', 'optimization'],
        word_count_min: 1000,
        word_count_max: 1500,
        content_format: 'guide',
        priority_score: 50,
        status: 'draft',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: mockBriefData, error: null }),
      });

      const input = {
        organizationId: 'org-1',
        targetQuery: 'How to optimize for AI search engines',
        funnelStage: 'awareness' as const,
        keyTopics: ['AI', 'search', 'optimization'],
        wordCountMin: 1000,
        wordCountMax: 1500,
        contentFormat: 'guide' as const,
      };

      const brief = await createContentBrief(input);

      expect(brief).toBeDefined();
      expect(brief.targetQuery).toBe(input.targetQuery);
      expect(brief.funnelStage).toBe(input.funnelStage);
      expect(brief.priorityScore).toBe(50); // Default priority
    });

    it('should throw error on database failure', async () => {
      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: null, error: { message: 'Database error' } }),
      });

      const input = {
        organizationId: 'org-1',
        targetQuery: 'Test query',
        funnelStage: 'awareness' as const,
        keyTopics: ['test'],
        wordCountMin: 1000,
        wordCountMax: 1500,
        contentFormat: 'article' as const,
      };

      await expect(createContentBrief(input)).rejects.toThrow('Failed to create content brief');
    });
  });

  describe('getContentBriefs', () => {
    it('should retrieve all briefs for organization', async () => {
      const mockBriefs = [
        {
          id: 'brief-1',
          organization_id: 'org-1',
          target_query: 'Query 1',
          funnel_stage: 'decision',
          key_topics: ['topic1'],
          word_count_min: 1000,
          word_count_max: 1500,
          content_format: 'article',
          priority_score: 80,
          status: 'draft',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: 'brief-2',
          organization_id: 'org-1',
          target_query: 'Query 2',
          funnel_stage: 'awareness',
          key_topics: ['topic2'],
          word_count_min: 800,
          word_count_max: 1200,
          content_format: 'guide',
          priority_score: 60,
          status: 'draft',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ];

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: mockBriefs, error: null }),
      });

      const briefs = await getContentBriefs('org-1');

      expect(briefs).toBeDefined();
      expect(briefs.length).toBe(2);
      expect(briefs[0].priorityScore).toBeGreaterThanOrEqual(briefs[1].priorityScore); // Ordered by priority
    });

    it('should return empty array when no briefs exist', async () => {
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: [], error: null }),
      });

      const briefs = await getContentBriefs('org-1');

      expect(briefs).toEqual([]);
    });

    it('should throw error on database failure', async () => {
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: null, error: { message: 'Database error' } }),
      });

      await expect(getContentBriefs('org-1')).rejects.toThrow('Failed to fetch content briefs');
    });
  });
});
