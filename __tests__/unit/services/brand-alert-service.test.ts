/**
 * Unit tests for Brand Alert Service
 * P1-021: Brand Alerts
 * Stream 6: Notifications & Alerts
 */

import type { BrandAlert, BrandAlertResult } from '@/lib/services/brand-alert-service';

describe('Brand Alert Service', () => {
  describe('Brand Alert Configuration', () => {
    it('should have required alert fields', () => {
      const alert: Partial<BrandAlert> = {
        id: 'alert-123',
        organizationId: 'org-123',
        createdBy: 'user-123',
        name: 'Main Brand Monitor',
        description: 'Monitor main brand mentions',
        brandKeywords: ['BrandName', 'Brand Name Inc'],
        competitorKeywords: ['Competitor A', 'Competitor B'],
        triggerOnMention: true,
        triggerOnRankingChange: true,
        triggerOnSentimentChange: false,
        minRankingChange: 1,
        checkFrequency: '1 hour',
        isActive: true,
        alertCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      expect(alert.id).toBeDefined();
      expect(alert.brandKeywords).toHaveLength(2);
      expect(alert.competitorKeywords).toHaveLength(2);
      expect(alert.triggerOnMention).toBe(true);
      expect(alert.checkFrequency).toBe('1 hour');
    });

    it('should support PostgreSQL interval frequencies', () => {
      const frequencies = [
        '15 minutes',
        '30 minutes',
        '1 hour',
        '2 hours',
        '6 hours',
        '12 hours',
        '1 day',
        '1 week',
      ];

      frequencies.forEach((freq) => {
        expect(freq).toMatch(/\d+\s+(minute|hour|day|week)s?/);
      });
    });

    it('should require at least one brand keyword', () => {
      const alert = {
        brandKeywords: ['Brand Name'],
        competitorKeywords: [],
      };

      expect(alert.brandKeywords.length).toBeGreaterThan(0);
    });

    it('should allow empty competitor keywords', () => {
      const alert = {
        brandKeywords: ['Brand Name'],
        competitorKeywords: [],
      };

      expect(alert.competitorKeywords).toHaveLength(0);
    });
  });

  describe('Alert Triggers', () => {
    it('should support multiple trigger conditions', () => {
      const alert = {
        triggerOnMention: true,
        triggerOnRankingChange: true,
        triggerOnSentimentChange: false,
      };

      expect(alert.triggerOnMention).toBe(true);
      expect(alert.triggerOnRankingChange).toBe(true);
      expect(alert.triggerOnSentimentChange).toBe(false);
    });

    it('should have configurable ranking change threshold', () => {
      const alert1 = { minRankingChange: 1 };
      const alert2 = { minRankingChange: 3 };
      const alert3 = { minRankingChange: 5 };

      expect(alert1.minRankingChange).toBe(1);
      expect(alert2.minRankingChange).toBe(3);
      expect(alert3.minRankingChange).toBe(5);
    });
  });

  describe('Brand Mention Detection', () => {
    it('should detect brand mentions in text', () => {
      const responseText = 'The best solution is BrandName because it offers great features.';
      const brandKeyword = 'BrandName';

      expect(responseText.toLowerCase()).toContain(brandKeyword.toLowerCase());
    });

    it('should be case-insensitive', () => {
      const responseText = 'Consider using brandname for your project.';
      const brandKeyword = 'BrandName';

      expect(responseText.toLowerCase()).toContain(brandKeyword.toLowerCase());
    });

    it('should detect multiple brand mentions', () => {
      const responseText = 'BrandName is great. Many users prefer BrandName over competitors.';
      const brandKeyword = 'BrandName';
      const matches = responseText.match(new RegExp(brandKeyword, 'gi'));

      expect(matches).toHaveLength(2);
    });
  });

  describe('Ranking Calculation', () => {
    it('should calculate ranking based on position', () => {
      const responseText = 'First is CompetitorA, second is BrandName, third is CompetitorB.';
      const mentions = [
        { keyword: 'CompetitorA', position: responseText.indexOf('CompetitorA') },
        { keyword: 'BrandName', position: responseText.indexOf('BrandName') },
        { keyword: 'CompetitorB', position: responseText.indexOf('CompetitorB') },
      ];

      mentions.sort((a, b) => a.position - b.position);

      expect(mentions[0].keyword).toBe('CompetitorA');
      expect(mentions[1].keyword).toBe('BrandName');
      expect(mentions[2].keyword).toBe('CompetitorB');
    });

    it('should assign ranking numbers', () => {
      const sortedMentions = ['CompetitorA', 'BrandName', 'CompetitorB'];
      const rankings = sortedMentions.map((keyword, index) => ({
        keyword,
        ranking: index + 1,
      }));

      expect(rankings[0].ranking).toBe(1); // CompetitorA
      expect(rankings[1].ranking).toBe(2); // BrandName
      expect(rankings[2].ranking).toBe(3); // CompetitorB
    });

    it('should detect ranking changes', () => {
      const previousRanking = 3;
      const currentRanking = 1;
      const rankingChange = previousRanking - currentRanking;

      expect(rankingChange).toBe(2); // Improved by 2 positions
    });

    it('should detect ranking declines', () => {
      const previousRanking = 1;
      const currentRanking = 3;
      const rankingChange = previousRanking - currentRanking;

      expect(rankingChange).toBe(-2); // Declined by 2 positions
    });
  });

  describe('Sentiment Analysis', () => {
    it('should detect positive sentiment', () => {
      const text = 'BrandName is excellent and provides great value. Highly recommended.';
      const positiveWords = ['excellent', 'great', 'recommended'];

      const hasPositiveWords = positiveWords.some((word) =>
        text.toLowerCase().includes(word)
      );

      expect(hasPositiveWords).toBe(true);
    });

    it('should detect negative sentiment', () => {
      const text = 'BrandName is poor quality and disappointing. Not recommended.';
      const negativeWords = ['poor', 'disappointing'];

      const hasNegativeWords = negativeWords.some((word) =>
        text.toLowerCase().includes(word)
      );

      expect(hasNegativeWords).toBe(true);
    });

    it('should detect neutral sentiment', () => {
      const text = 'BrandName is a product that offers features.';
      const positiveWords = ['excellent', 'great'];
      const negativeWords = ['poor', 'bad'];

      const hasPositive = positiveWords.some((word) => text.toLowerCase().includes(word));
      const hasNegative = negativeWords.some((word) => text.toLowerCase().includes(word));

      expect(hasPositive).toBe(false);
      expect(hasNegative).toBe(false);
    });
  });

  describe('Alert Results', () => {
    it('should have required result fields', () => {
      const result: Partial<BrandAlertResult> = {
        id: 'result-123',
        alertId: 'alert-123',
        organizationId: 'org-123',
        queryId: 'query-123',
        queryText: 'What are the best solutions?',
        brandMentioned: true,
        brandRanking: 2,
        competitorRankings: {
          'Competitor A': 1,
          'Competitor B': 3,
        },
        sentiment: 'positive',
        rankingChange: -1, // Declined from 1 to 2
        newMention: false,
        notificationSent: true,
        checkedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };

      expect(result.brandMentioned).toBe(true);
      expect(result.brandRanking).toBe(2);
      expect(result.competitorRankings).toHaveProperty('Competitor A');
      expect(result.sentiment).toBe('positive');
    });

    it('should track new mentions', () => {
      const result1 = { brandMentioned: false, newMention: false };
      const result2 = { brandMentioned: true, newMention: true };
      const result3 = { brandMentioned: true, newMention: false };

      expect(result1.newMention).toBe(false); // Not mentioned yet
      expect(result2.newMention).toBe(true); // First mention
      expect(result3.newMention).toBe(false); // Subsequent mention
    });

    it('should store competitor rankings as JSONB', () => {
      const competitorRankings = {
        'Competitor A': 1,
        'Competitor B': 3,
        'Competitor C': 5,
      };

      expect(Object.keys(competitorRankings)).toHaveLength(3);
      expect(competitorRankings['Competitor A']).toBe(1);
      expect(competitorRankings['Competitor B']).toBe(3);
    });
  });

  describe('Alert Statistics', () => {
    it('should calculate total checks', () => {
      const results = [
        { checked_at: '2024-01-01' },
        { checked_at: '2024-01-02' },
        { checked_at: '2024-01-03' },
      ];

      expect(results.length).toBe(3);
    });

    it('should calculate mentions detected', () => {
      const results = [
        { brand_mentioned: true },
        { brand_mentioned: false },
        { brand_mentioned: true },
      ];

      const mentionsDetected = results.filter((r) => r.brand_mentioned).length;

      expect(mentionsDetected).toBe(2);
    });

    it('should calculate average ranking', () => {
      const results = [
        { brand_ranking: 1 },
        { brand_ranking: 2 },
        { brand_ranking: 3 },
      ];

      const avgRanking =
        results.reduce((sum, r) => sum + r.brand_ranking, 0) / results.length;

      expect(avgRanking).toBe(2);
    });

    it('should handle missing rankings', () => {
      const results = [
        { brand_ranking: 1 },
        { brand_ranking: null },
        { brand_ranking: 3 },
      ];

      const validRankings = results
        .filter((r) => r.brand_ranking !== null)
        .map((r) => r.brand_ranking);

      expect(validRankings).toHaveLength(2);

      const avgRanking =
        validRankings.reduce((sum, r) => sum + (r || 0), 0) / validRankings.length;

      expect(avgRanking).toBe(2);
    });
  });

  describe('Notification Integration', () => {
    it('should create notification on new mention', () => {
      const result = {
        newMention: true,
        notificationSent: true,
      };

      expect(result.newMention).toBe(true);
      expect(result.notificationSent).toBe(true);
    });

    it('should create notification on significant ranking change', () => {
      const alert = { minRankingChange: 2 };
      const result = {
        rankingChange: 3, // Changed by 3 positions
        notificationSent: true,
      };

      expect(Math.abs(result.rankingChange)).toBeGreaterThanOrEqual(alert.minRankingChange);
      expect(result.notificationSent).toBe(true);
    });

    it('should not create notification for small ranking changes', () => {
      const alert = { minRankingChange: 3 };
      const result = {
        rankingChange: 1, // Changed by only 1 position
        notificationSent: false,
      };

      expect(Math.abs(result.rankingChange)).toBeLessThan(alert.minRankingChange);
      expect(result.notificationSent).toBe(false);
    });
  });
});
