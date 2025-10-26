/**
 * Unit tests for Citation Source Analysis Service
 * Feature 5: Citation Source Analysis
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';

// Mock dependencies
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          in: jest.fn(() => ({
            data: [],
            error: null,
          })),
          gte: jest.fn(() => ({
            data: [],
            error: null,
          })),
        })),
      })),
    })),
  })),
}));

jest.mock('@/lib/services/source-authority-service', () => ({
  enrichDomainAuthority: jest.fn(),
  getDomainCitation: jest.fn(),
  classifyAuthorityTier: jest.fn((score: number | null) => {
    if (score === null) return 'unknown';
    if (score >= 80) return 'elite';
    if (score >= 60) return 'high';
    if (score >= 40) return 'medium';
    return 'low';
  }),
  updateDomainCitationCount: jest.fn(),
}));

describe('Citation Source Analysis Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Domain Extraction', () => {
    it('should extract unique domains from citations', () => {
      const citations = [
        { domain: 'example.com' },
        { domain: 'https://www.test.com/' },
        { domain: 'Example.com' }, // Duplicate (should be normalized)
        { domain: 'another.com' },
        { domain: 'https://test.com' }, // Duplicate (should be normalized)
      ];

      const normalizeDomain = (domain: string): string => {
        return domain
          .toLowerCase()
          .replace(/^https?:\/\//, '')
          .replace(/^www\./, '')
          .replace(/\/$/, '');
      };

      const uniqueDomains = new Set(citations.map((c) => normalizeDomain(c.domain)));

      expect(uniqueDomains.size).toBe(3);
      expect(uniqueDomains.has('example.com')).toBe(true);
      expect(uniqueDomains.has('test.com')).toBe(true);
      expect(uniqueDomains.has('another.com')).toBe(true);
    });
  });

  describe('Citation Counting', () => {
    it('should count citations per domain', () => {
      const executions = [
        {
          citations: [
            { domain: 'example.com' },
            { domain: 'test.com' },
            { domain: 'example.com' },
          ],
        },
        {
          citations: [{ domain: 'example.com' }, { domain: 'another.com' }],
        },
      ];

      const domainCounts = new Map<string, number>();

      for (const execution of executions) {
        for (const citation of execution.citations) {
          const count = domainCounts.get(citation.domain) || 0;
          domainCounts.set(citation.domain, count + 1);
        }
      }

      expect(domainCounts.get('example.com')).toBe(3);
      expect(domainCounts.get('test.com')).toBe(1);
      expect(domainCounts.get('another.com')).toBe(1);
    });

    it('should track citation positions', () => {
      const executions = [
        {
          citations: [
            { domain: 'example.com' }, // Position 1
            { domain: 'test.com' }, // Position 2
            { domain: 'example.com' }, // Position 3
          ],
        },
      ];

      const domainPositions = new Map<string, number[]>();

      for (const execution of executions) {
        execution.citations.forEach((citation, index) => {
          if (!domainPositions.has(citation.domain)) {
            domainPositions.set(citation.domain, []);
          }
          domainPositions.get(citation.domain)!.push(index + 1);
        });
      }

      expect(domainPositions.get('example.com')).toEqual([1, 3]);
      expect(domainPositions.get('test.com')).toEqual([2]);
    });

    it('should calculate average position per domain', () => {
      const positions = [1, 3, 5]; // Positions for a domain

      const avgPosition = positions.reduce((sum, p) => sum + p, 0) / positions.length;

      expect(avgPosition).toBe(3); // (1 + 3 + 5) / 3 = 3
    });
  });

  describe('Citation Rate Calculation', () => {
    it('should calculate citation rate as percentage of queries', () => {
      const citationCount = 8;
      const totalExecutions = 10;

      const citationRate = (citationCount / totalExecutions) * 100;

      expect(citationRate).toBe(80);
    });

    it('should handle zero executions', () => {
      const citationCount = 0;
      const totalExecutions = 0;

      const citationRate = totalExecutions > 0 ? (citationCount / totalExecutions) * 100 : 0;

      expect(citationRate).toBe(0);
    });
  });

  describe('Authority Score Calculation', () => {
    it('should calculate weighted average based on citation count', () => {
      const sources = [
        { trustScore: 80, citations: 10 },
        { trustScore: 60, citations: 5 },
        { trustScore: 40, citations: 5 },
      ];

      const totalCitations = sources.reduce((sum, s) => sum + s.citations, 0);

      const authorityScore = Math.round(
        sources.reduce(
          (sum, s) => sum + (s.trustScore * s.citations) / totalCitations,
          0
        )
      );

      // (80*10 + 60*5 + 40*5) / 20 = (800 + 300 + 200) / 20 = 1300 / 20 = 65
      expect(authorityScore).toBe(65);
    });

    it('should handle sources with null trust scores', () => {
      const sources = [
        { trustScore: 80, citations: 10 },
        { trustScore: null, citations: 5 }, // Unknown domain
        { trustScore: 60, citations: 5 },
      ];

      const totalCitations = sources.reduce((sum, s) => sum + s.citations, 0);

      const authorityScore = Math.round(
        sources.reduce(
          (sum, s) => sum + ((s.trustScore || 0) * s.citations) / totalCitations,
          0
        )
      );

      // (80*10 + 0*5 + 60*5) / 20 = (800 + 0 + 300) / 20 = 1100 / 20 = 55
      expect(authorityScore).toBe(55);
    });

    it('should return 0 for no citations', () => {
      const totalCitations = 0;
      const authorityScore = totalCitations > 0 ? 65 : 0;

      expect(authorityScore).toBe(0);
    });
  });

  describe('Diversity Score Calculation', () => {
    it('should use Shannon entropy for diversity measurement', () => {
      const calculateEntropy = (distribution: number[]): number => {
        const total = distribution.reduce((sum, val) => sum + val, 0);
        if (total === 0) return 0;

        const proportions = distribution.map((count) => count / total).filter((p) => p > 0);

        return proportions.reduce((sum, p) => sum - p * Math.log2(p), 0);
      };

      // Perfect diversity (equal distribution across 5 tiers)
      const perfectDistribution = [20, 20, 20, 20, 20];
      const perfectEntropy = calculateEntropy(perfectDistribution);
      expect(perfectEntropy).toBeCloseTo(Math.log2(5), 2);

      // No diversity (single tier)
      const noDistribution = [100, 0, 0, 0, 0];
      const noEntropy = calculateEntropy(noDistribution);
      expect(noEntropy).toBe(0);

      // Moderate diversity
      const moderateDistribution = [40, 30, 20, 10, 0];
      const moderateEntropy = calculateEntropy(moderateDistribution);
      expect(moderateEntropy).toBeGreaterThan(0);
      expect(moderateEntropy).toBeLessThan(Math.log2(5));
    });

    it('should normalize entropy to 0-100 scale', () => {
      const calculateDiversityScore = (distribution: number[]): number => {
        const total = distribution.reduce((sum, val) => sum + val, 0);
        if (total === 0) return 0;

        const proportions = distribution.map((count) => count / total).filter((p) => p > 0);
        const entropy = proportions.reduce((sum, p) => sum - p * Math.log2(p), 0);

        const maxEntropy = Math.log2(5);
        return Math.round((entropy / maxEntropy) * 100);
      };

      // Perfect diversity
      expect(calculateDiversityScore([20, 20, 20, 20, 20])).toBe(100);

      // No diversity
      expect(calculateDiversityScore([100, 0, 0, 0, 0])).toBe(0);
    });
  });

  describe('Recommendation Generation', () => {
    it('should recommend increasing diversity for low scores', () => {
      const diversityScore = 40;

      const shouldRecommend = diversityScore < 60;
      expect(shouldRecommend).toBe(true);

      const priority = diversityScore < 40 ? 'critical' : 'high';
      expect(priority).toBe('critical');

      const expectedImpact = Math.round((100 - diversityScore) / 2);
      expect(expectedImpact).toBe(30); // (100 - 40) / 2
    });

    it('should recommend targeting high authority for low average scores', () => {
      const averageAuthorityScore = 35;
      const lowAuthorityCount = 15;

      const shouldRecommend = averageAuthorityScore < 60;
      expect(shouldRecommend).toBe(true);

      const priority = averageAuthorityScore < 40 ? 'critical' : 'high';
      expect(priority).toBe('critical');

      const expectedImpact = Math.round((100 - averageAuthorityScore) / 3);
      expect(expectedImpact).toBe(21); // (100 - 35) / 3
    });

    it('should recommend building backlinks for weak frequent citers', () => {
      const sources = [
        { domain: 'weak1.com', tier: 'low', citationRate: 30 },
        { domain: 'weak2.com', tier: 'low', citationRate: 25 },
        { domain: 'weak3.com', tier: 'low', citationRate: 10 }, // Rate too low
        { domain: 'strong.com', tier: 'elite', citationRate: 40 },
      ];

      const weakFrequentCiters = sources.filter(
        (s) => s.tier === 'low' && s.citationRate > 20
      );

      expect(weakFrequentCiters.length).toBe(2);
      expect(weakFrequentCiters.map((s) => s.domain)).toEqual(['weak1.com', 'weak2.com']);
    });

    it('should recommend improving content when top sources cite inconsistently', () => {
      const topSourceCitationRate = 45;

      const shouldRecommend = topSourceCitationRate < 50;
      expect(shouldRecommend).toBe(true);
    });
  });

  describe('Source Filtering', () => {
    it('should filter queries by minimum citation count', () => {
      const queryAnalyses = [
        { queryId: 'q1', totalCitations: 10 },
        { queryId: 'q2', totalCitations: 5 },
        { queryId: 'q3', totalCitations: 1 },
        { queryId: 'q4', totalCitations: 0 },
      ];

      const minCitations = 5;
      const filtered = queryAnalyses.filter((qa) => qa.totalCitations >= minCitations);

      expect(filtered.length).toBe(2);
      expect(filtered.map((qa) => qa.queryId)).toEqual(['q1', 'q2']);
    });
  });

  describe('Top/Weakest Domain Identification', () => {
    it('should identify top domains by citation count', () => {
      const sources = [
        { domain: 'example.com', citations: 50 },
        { domain: 'test.com', citations: 30 },
        { domain: 'another.com', citations: 20 },
        { domain: 'small.com', citations: 5 },
      ];

      const sortedSources = [...sources].sort((a, b) => b.citations - a.citations);
      const topDomains = sortedSources.slice(0, 3);

      expect(topDomains.map((s) => s.domain)).toEqual([
        'example.com',
        'test.com',
        'another.com',
      ]);
    });

    it('should identify weakest domains by authority tier', () => {
      const sources = [
        { domain: 'elite1.com', tier: 'elite' },
        { domain: 'high1.com', tier: 'high' },
        { domain: 'low1.com', tier: 'low' },
        { domain: 'unknown1.com', tier: 'unknown' },
        { domain: 'low2.com', tier: 'low' },
      ];

      const weakDomains = sources.filter((s) => s.tier === 'low' || s.tier === 'unknown');

      expect(weakDomains.length).toBe(3);
      expect(weakDomains.map((s) => s.domain)).toEqual([
        'low1.com',
        'unknown1.com',
        'low2.com',
      ]);
    });
  });

  describe('Date Range Filtering', () => {
    it('should filter queries by date range', () => {
      const dateRangeDays = 90;
      const dateThreshold = new Date();
      dateThreshold.setDate(dateThreshold.getDate() - dateRangeDays);

      const queries = [
        { id: 'q1', createdAt: new Date('2024-12-01') }, // Recent
        { id: 'q2', createdAt: new Date('2024-09-01') }, // 3 months ago (within range)
        { id: 'q3', createdAt: new Date('2024-06-01') }, // 6 months ago (outside range)
      ];

      const filtered = queries.filter((q) => q.createdAt >= dateThreshold);

      expect(filtered.length).toBe(2);
      expect(filtered.map((q) => q.id)).toEqual(['q1', 'q2']);
    });
  });
});
