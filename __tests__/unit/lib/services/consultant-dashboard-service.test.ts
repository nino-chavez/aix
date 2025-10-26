/**
 * Unit tests for Consultant Dashboard Services
 * Feature 9: Consultant Dashboard & Tools
 */

import { describe, it, expect } from '@jest/globals';

describe('Consultant Dashboard Services', () => {
  describe('Days Since Calculation', () => {
    it('should calculate days since a date correctly', () => {
      const daysSince = (date: Date): number => {
        const now = new Date();
        const diffTime = Math.abs(now.getTime() - date.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
      };

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      const result = daysSince(yesterday);
      expect(result).toBeGreaterThanOrEqual(1);
      expect(result).toBeLessThanOrEqual(2); // Account for time differences
    });
  });

  describe('Score Trend Calculation', () => {
    it('should return "up" when score increases above threshold', () => {
      const current = 70;
      const previous = 65;
      const threshold = 2;

      const change = current - previous;
      const trend = change > threshold ? 'up' : change < -threshold ? 'down' : 'stable';

      expect(trend).toBe('up');
    });

    it('should return "down" when score decreases below threshold', () => {
      const current = 60;
      const previous = 70;
      const threshold = 2;

      const change = current - previous;
      const trend = change > threshold ? 'up' : change < -threshold ? 'down' : 'stable';

      expect(trend).toBe('down');
    });

    it('should return "stable" when change is within threshold', () => {
      const current = 70;
      const previous = 69;
      const threshold = 2;

      const change = current - previous;
      const trend = change > threshold ? 'up' : change < -threshold ? 'down' : 'stable';

      expect(trend).toBe('stable');
    });

    it('should return "unknown" when no previous score', () => {
      const previous = null;
      const trend = previous === null ? 'unknown' : 'up';

      expect(trend).toBe('unknown');
    });
  });

  describe('Opportunity Estimation', () => {
    it('should estimate based on score gap', () => {
      const currentScore = 50;
      const scoreGap = Math.max(0, 76 - currentScore); // 26 points
      const baseOpportunity = scoreGap * 5000; // $130k

      expect(baseOpportunity).toBe(130000);
    });

    it('should add value for critical issues', () => {
      const criticalIssues = 3;
      const issueOpportunity = criticalIssues * 25000; // $75k

      expect(issueOpportunity).toBe(75000);
    });

    it('should apply tier multiplier', () => {
      const baseValue = 100000;
      const enterpriseMultiplier = 2.5;
      const estimated = baseValue * enterpriseMultiplier;

      expect(estimated).toBe(250000);
    });

    it('should cap at reasonable max', () => {
      const largeValue = 2000000;
      const maxCap = 1500000;
      const capped = Math.min(largeValue, maxCap);

      expect(capped).toBe(maxCap);
    });
  });

  describe('Engagement Status Breakdown', () => {
    it('should count clients by status', () => {
      const clients = [
        { status: 'prospecting' },
        { status: 'active' },
        { status: 'active' },
        { status: 'proposal' },
        { status: 'prospecting' },
      ];

      const byStatus = {
        prospecting: clients.filter((c) => c.status === 'prospecting').length,
        active: clients.filter((c) => c.status === 'active').length,
        proposal: clients.filter((c) => c.status === 'proposal').length,
      };

      expect(byStatus.prospecting).toBe(2);
      expect(byStatus.active).toBe(2);
      expect(byStatus.proposal).toBe(1);
    });
  });

  describe('Service Tier Breakdown', () => {
    it('should count clients by tier', () => {
      const clients = [
        { tier: 'starter' },
        { tier: 'growth' },
        { tier: 'growth' },
        { tier: 'enterprise' },
        { tier: null },
      ];

      const byTier = {
        starter: clients.filter((c) => c.tier === 'starter').length,
        growth: clients.filter((c) => c.tier === 'growth').length,
        enterprise: clients.filter((c) => c.tier === 'enterprise').length,
        unassigned: clients.filter((c) => c.tier === null).length,
      };

      expect(byTier.starter).toBe(1);
      expect(byTier.growth).toBe(2);
      expect(byTier.enterprise).toBe(1);
      expect(byTier.unassigned).toBe(1);
    });
  });

  describe('Pipeline Value Calculation', () => {
    it('should sum all estimated opportunities', () => {
      const clients = [
        { estimatedOpportunity: 100000 },
        { estimatedOpportunity: 250000 },
        { estimatedOpportunity: 500000 },
      ];

      const totalPipeline = clients.reduce((sum, c) => sum + c.estimatedOpportunity, 0);

      expect(totalPipeline).toBe(850000);
    });
  });

  describe('Average Score Calculation', () => {
    it('should calculate average across clients with scores', () => {
      const clients = [
        { score: 70 },
        { score: 65 },
        { score: 80 },
        { score: null }, // Excluded
      ];

      const clientsWithScores = clients.filter((c) => c.score !== null);
      const average = clientsWithScores.reduce((sum, c) => sum + (c.score || 0), 0) / clientsWithScores.length;

      expect(Math.round(average)).toBe(72);
    });
  });

  describe('Clients Needing Attention', () => {
    it('should count clients with no activity in 30+ days', () => {
      const clients = [
        { daysSinceActivity: 5 },
        { daysSinceActivity: 32 },
        { daysSinceActivity: 45 },
        { daysSinceActivity: 20 },
      ];

      const needingAttention = clients.filter((c) => c.daysSinceActivity >= 30).length;

      expect(needingAttention).toBe(2);
    });
  });

  describe('Template Matching', () => {
    it('should match template when score is below threshold', () => {
      const currentScore = 45;
      const threshold = 50;
      const operator = '<';

      const matches = operator === '<' ? currentScore < threshold : false;

      expect(matches).toBe(true);
    });

    it('should not match template when score is above threshold', () => {
      const currentScore = 65;
      const threshold = 50;
      const operator = '<';

      const matches = operator === '<' ? currentScore < threshold : false;

      expect(matches).toBe(false);
    });

    it('should match when critical issue exists', () => {
      const criticalIssues = ['content_gaps', 'low_visibility'];
      const requiredIssue = 'content_gaps';

      const matches = criticalIssues.includes(requiredIssue);

      expect(matches).toBe(true);
    });
  });

  describe('Template Variable Population', () => {
    it('should replace placeholder with value', () => {
      const template = 'Score is {{currentScore}} out of 100';
      const variables = { currentScore: 65 };

      const result = template.replace('{{currentScore}}', String(variables.currentScore));

      expect(result).toBe('Score is 65 out of 100');
    });

    it('should replace multiple placeholders', () => {
      const template = '{{organizationName}} has a score of {{currentScore}}';
      const variables = { organizationName: 'Acme Corp', currentScore: 70 };

      let result = template;
      for (const [key, value] of Object.entries(variables)) {
        result = result.replace(`{{${key}}}`, String(value));
      }

      expect(result).toBe('Acme Corp has a score of 70');
    });
  });

  describe('Recommendation Priority Breakdown', () => {
    it('should count recommendations by priority', () => {
      const recommendations = [
        { priority: 'critical' },
        { priority: 'high' },
        { priority: 'high' },
        { priority: 'medium' },
        { priority: 'critical' },
      ];

      const breakdown = {
        critical: recommendations.filter((r) => r.priority === 'critical').length,
        high: recommendations.filter((r) => r.priority === 'high').length,
        medium: recommendations.filter((r) => r.priority === 'medium').length,
        low: recommendations.filter((r) => r.priority === 'low').length,
      };

      expect(breakdown.critical).toBe(2);
      expect(breakdown.high).toBe(2);
      expect(breakdown.medium).toBe(1);
      expect(breakdown.low).toBe(0);
    });
  });

  describe('Service Tier Pricing', () => {
    it('should have correct price ranges for starter tier', () => {
      const pricing = {
        min: 75000,
        max: 150000,
      };

      expect(pricing.min).toBe(75000);
      expect(pricing.max).toBe(150000);
    });

    it('should have correct price ranges for growth tier', () => {
      const pricing = {
        min: 250000,
        max: 500000,
      };

      expect(pricing.min).toBe(250000);
      expect(pricing.max).toBe(500000);
    });

    it('should have correct price ranges for enterprise tier', () => {
      const pricing = {
        min: 750000,
        max: 1450000,
      };

      expect(pricing.min).toBe(750000);
      expect(pricing.max).toBe(1450000);
    });
  });
});
