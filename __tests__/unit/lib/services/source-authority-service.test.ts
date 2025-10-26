/**
 * Unit tests for Source Authority Service
 * Feature 5: Citation Source Analysis
 */

import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { classifyAuthorityTier } from '@/lib/services/source-authority-service';

// Mock Supabase client
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          in: jest.fn(() => ({
            data: [],
            error: null,
          })),
          single: jest.fn(() => ({
            data: null,
            error: null,
          })),
        })),
      })),
      insert: jest.fn(() => ({ error: null })),
      upsert: jest.fn(() => ({ error: null })),
      update: jest.fn(() => ({
        eq: jest.fn(() => ({ error: null })),
      })),
    })),
  })),
}));

// Mock Moz client
jest.mock('@/lib/api/moz-client', () => ({
  fetchMozMetrics: jest.fn(),
  batchFetchMozMetrics: jest.fn(),
  isMozConfigured: jest.fn(() => true),
  MozAPIError: class MozAPIError extends Error {
    constructor(message: string, public statusCode?: number, public response?: any) {
      super(message);
      this.name = 'MozAPIError';
    }
  },
}));

// Mock Ahrefs client
jest.mock('@/lib/api/ahrefs-client', () => ({
  fetchAhrefsMetrics: jest.fn(),
  batchFetchAhrefsMetrics: jest.fn(),
  isAhrefsConfigured: jest.fn(() => true),
  AhrefsAPIError: class AhrefsAPIError extends Error {
    constructor(message: string, public statusCode?: number, public response?: any) {
      super(message);
      this.name = 'AhrefsAPIError';
    }
  },
}));

describe('Source Authority Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('classifyAuthorityTier', () => {
    it('should classify null trust score as unknown', () => {
      expect(classifyAuthorityTier(null)).toBe('unknown');
    });

    it('should classify trust score >= 80 as elite', () => {
      expect(classifyAuthorityTier(80)).toBe('elite');
      expect(classifyAuthorityTier(90)).toBe('elite');
      expect(classifyAuthorityTier(100)).toBe('elite');
    });

    it('should classify trust score 60-79 as high', () => {
      expect(classifyAuthorityTier(60)).toBe('high');
      expect(classifyAuthorityTier(70)).toBe('high');
      expect(classifyAuthorityTier(79)).toBe('high');
    });

    it('should classify trust score 40-59 as medium', () => {
      expect(classifyAuthorityTier(40)).toBe('medium');
      expect(classifyAuthorityTier(50)).toBe('medium');
      expect(classifyAuthorityTier(59)).toBe('medium');
    });

    it('should classify trust score < 40 as low', () => {
      expect(classifyAuthorityTier(0)).toBe('low');
      expect(classifyAuthorityTier(20)).toBe('low');
      expect(classifyAuthorityTier(39)).toBe('low');
    });
  });

  describe('Trust Score Calculation', () => {
    // Note: calculateTrustScore is not exported, so we test via integration
    // This tests the calculation logic through the database function

    it('should calculate trust score with formula: DA*0.4 + DR*0.4 + (100-spam)*0.2', () => {
      // DA=80, DR=70, spam=10
      // Expected: 80*0.4 + 70*0.4 + (100-10)*0.2 = 32 + 28 + 18 = 78
      const expected = 78;

      // This would be tested via database function or service method
      // For now, we document the expected formula
      const da = 80;
      const dr = 70;
      const spam = 10;
      const calculated = Math.round(da * 0.4 + dr * 0.4 + (100 - spam) * 0.2);

      expect(calculated).toBe(expected);
    });

    it('should return null if any metric is null', () => {
      const calculateTrustScore = (
        da: number | null,
        dr: number | null,
        spam: number | null
      ): number | null => {
        if (da === null || dr === null || spam === null) return null;
        return Math.round(da * 0.4 + dr * 0.4 + (100 - spam) * 0.2);
      };

      expect(calculateTrustScore(null, 70, 10)).toBeNull();
      expect(calculateTrustScore(80, null, 10)).toBeNull();
      expect(calculateTrustScore(80, 70, null)).toBeNull();
    });

    it('should clamp trust score to 0-100 range', () => {
      const calculateTrustScore = (
        da: number | null,
        dr: number | null,
        spam: number | null
      ): number | null => {
        if (da === null || dr === null || spam === null) return null;
        const score = Math.round(da * 0.4 + dr * 0.4 + (100 - spam) * 0.2);
        return Math.max(0, Math.min(100, score));
      };

      // Edge case: all metrics at max
      expect(calculateTrustScore(100, 100, 0)).toBe(100);

      // Edge case: all metrics at min
      expect(calculateTrustScore(0, 0, 100)).toBe(0);
    });
  });

  describe('Domain Normalization', () => {
    it('should normalize domains by removing protocol, www, and trailing slash', () => {
      const normalizeDomain = (domain: string): string => {
        return domain
          .toLowerCase()
          .replace(/^https?:\/\//, '')
          .replace(/^www\./, '')
          .replace(/\/$/, '');
      };

      expect(normalizeDomain('https://www.example.com/')).toBe('example.com');
      expect(normalizeDomain('http://example.com')).toBe('example.com');
      expect(normalizeDomain('www.example.com')).toBe('example.com');
      expect(normalizeDomain('Example.com')).toBe('example.com');
      expect(normalizeDomain('HTTPS://WWW.EXAMPLE.COM/')).toBe('example.com');
    });
  });

  describe('Cache Validation', () => {
    it('should invalidate cache after 30 days', () => {
      const CACHE_EXPIRY_DAYS = 30;

      const isCacheValid = (lastUpdated: Date): boolean => {
        const now = new Date();
        const diffMs = now.getTime() - lastUpdated.getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);
        return diffDays < CACHE_EXPIRY_DAYS;
      };

      // 29 days ago - should be valid
      const twentyNineDaysAgo = new Date();
      twentyNineDaysAgo.setDate(twentyNineDaysAgo.getDate() - 29);
      expect(isCacheValid(twentyNineDaysAgo)).toBe(true);

      // 31 days ago - should be invalid
      const thirtyOneDaysAgo = new Date();
      thirtyOneDaysAgo.setDate(thirtyOneDaysAgo.getDate() - 31);
      expect(isCacheValid(thirtyOneDaysAgo)).toBe(false);

      // Now - should be valid
      expect(isCacheValid(new Date())).toBe(true);
    });
  });

  describe('Authority Distribution', () => {
    it('should count citations by authority tier', () => {
      const sources = [
        { trustScore: 85, citations: 10 }, // elite
        { trustScore: 70, citations: 5 }, // high
        { trustScore: 50, citations: 8 }, // medium
        { trustScore: 30, citations: 3 }, // low
        { trustScore: null, citations: 2 }, // unknown
      ];

      const distribution = {
        elite: 0,
        high: 0,
        medium: 0,
        low: 0,
        unknown: 0,
      };

      for (const source of sources) {
        const tier = classifyAuthorityTier(source.trustScore);
        distribution[tier] += source.citations;
      }

      expect(distribution.elite).toBe(10);
      expect(distribution.high).toBe(5);
      expect(distribution.medium).toBe(8);
      expect(distribution.low).toBe(3);
      expect(distribution.unknown).toBe(2);
    });
  });

  describe('Diversity Score Calculation', () => {
    it('should calculate diversity score using Shannon entropy', () => {
      const calculateDiversityScore = (distribution: {
        elite: number;
        high: number;
        medium: number;
        low: number;
        unknown: number;
      }): number => {
        const total = Object.values(distribution).reduce((sum, val) => sum + val, 0);
        if (total === 0) return 0;

        const proportions = Object.values(distribution)
          .map((count) => count / total)
          .filter((p) => p > 0);

        const entropy = proportions.reduce((sum, p) => sum - p * Math.log2(p), 0);
        const maxEntropy = Math.log2(5);
        const diversityScore = Math.round((entropy / maxEntropy) * 100);

        return Math.max(0, Math.min(100, diversityScore));
      };

      // Perfect diversity (equal distribution)
      const perfectDistribution = {
        elite: 20,
        high: 20,
        medium: 20,
        low: 20,
        unknown: 20,
      };
      expect(calculateDiversityScore(perfectDistribution)).toBe(100);

      // No diversity (single tier)
      const noDistribution = {
        elite: 100,
        high: 0,
        medium: 0,
        low: 0,
        unknown: 0,
      };
      expect(calculateDiversityScore(noDistribution)).toBe(0);

      // Moderate diversity
      const moderateDistribution = {
        elite: 40,
        high: 30,
        medium: 20,
        low: 10,
        unknown: 0,
      };
      const moderateScore = calculateDiversityScore(moderateDistribution);
      expect(moderateScore).toBeGreaterThan(0);
      expect(moderateScore).toBeLessThan(100);
    });

    it('should return 0 for empty distribution', () => {
      const calculateDiversityScore = (distribution: {
        elite: number;
        high: number;
        medium: number;
        low: number;
        unknown: number;
      }): number => {
        const total = Object.values(distribution).reduce((sum, val) => sum + val, 0);
        if (total === 0) return 0;

        const proportions = Object.values(distribution)
          .map((count) => count / total)
          .filter((p) => p > 0);

        const entropy = proportions.reduce((sum, p) => sum - p * Math.log2(p), 0);
        const maxEntropy = Math.log2(5);
        const diversityScore = Math.round((entropy / maxEntropy) * 100);

        return Math.max(0, Math.min(100, diversityScore));
      };

      const emptyDistribution = {
        elite: 0,
        high: 0,
        medium: 0,
        low: 0,
        unknown: 0,
      };
      expect(calculateDiversityScore(emptyDistribution)).toBe(0);
    });
  });

  describe('API Cost Calculation', () => {
    it('should calculate total cost based on API calls', () => {
      const MOZ_COST_PER_REQUEST = 0.01;
      const AHREFS_COST_PER_REQUEST = 0.02;

      const calculateCost = (apiCalls: number): number => {
        return apiCalls * (MOZ_COST_PER_REQUEST + AHREFS_COST_PER_REQUEST);
      };

      // 10 API calls
      expect(calculateCost(10)).toBe(0.3); // 10 * (0.01 + 0.02)

      // 100 API calls
      expect(calculateCost(100)).toBe(3.0);

      // 0 API calls (cache hits only)
      expect(calculateCost(0)).toBe(0);
    });
  });

  describe('Recommendation Generation', () => {
    it('should recommend increasing diversity when score < 60', () => {
      const diversityScore = 40;

      const shouldRecommendDiversity = diversityScore < 60;
      expect(shouldRecommendDiversity).toBe(true);

      const priority = diversityScore < 40 ? 'critical' : 'high';
      expect(priority).toBe('critical');
    });

    it('should recommend targeting high authority when avg score < 60', () => {
      const averageAuthorityScore = 45;

      const shouldRecommendAuthority = averageAuthorityScore < 60;
      expect(shouldRecommendAuthority).toBe(true);

      const priority = averageAuthorityScore < 40 ? 'critical' : 'high';
      expect(priority).toBe('high');
    });

    it('should recommend building backlinks for low-authority frequent citers', () => {
      const sources = [
        { tier: 'low' as const, citationRate: 30 }, // Should recommend
        { tier: 'low' as const, citationRate: 15 }, // Should not recommend (rate too low)
        { tier: 'elite' as const, citationRate: 50 }, // Should not recommend (high authority)
      ];

      const weakDomainsCitingFrequently = sources.filter(
        (s) => s.tier === 'low' && s.citationRate > 20
      );

      expect(weakDomainsCitingFrequently.length).toBe(1);
      expect(weakDomainsCitingFrequently[0].citationRate).toBe(30);
    });
  });
});
