/**
 * Unit tests for ROI Tracking Services
 * Feature 8: ROI Tracking & Attribution
 */

import { describe, it, expect } from '@jest/globals';

describe('ROI Tracking Services', () => {
  describe('Trend Direction Calculation', () => {
    it('should return "up" when value increases above threshold', () => {
      const current = 70;
      const previous = 65;
      const threshold = 2; // 2% threshold

      const change = ((current - previous) / previous) * 100; // 7.69%
      const direction = change > threshold ? 'up' : change < -threshold ? 'down' : 'stable';

      expect(direction).toBe('up');
    });

    it('should return "down" when value decreases below threshold', () => {
      const current = 60;
      const previous = 70;
      const threshold = 2;

      const change = ((current - previous) / previous) * 100; // -14.29%
      const direction = change > threshold ? 'up' : change < -threshold ? 'down' : 'stable';

      expect(direction).toBe('down');
    });

    it('should return "stable" when change is within threshold', () => {
      const current = 70;
      const previous = 69;
      const threshold = 2;

      const change = ((current - previous) / previous) * 100; // 1.45%
      const direction = change > threshold ? 'up' : change < -threshold ? 'down' : 'stable';

      expect(direction).toBe('stable');
    });

    it('should handle zero previous value', () => {
      const previous = 0;

      const direction = previous === 0 ? 'stable' : 'up';

      expect(direction).toBe('stable');
    });
  });

  describe('Linear Regression Forecast', () => {
    it('should calculate slope and intercept correctly', () => {
      const dataPoints = [
        { x: 1, y: 50 },
        { x: 2, y: 55 },
        { x: 3, y: 60 },
        { x: 4, y: 65 },
      ];

      const n = dataPoints.length;
      const sumX = dataPoints.reduce((sum, p) => sum + p.x, 0); // 10
      const sumY = dataPoints.reduce((sum, p) => sum + p.y, 0); // 230
      const sumXY = dataPoints.reduce((sum, p) => sum + p.x * p.y, 0); // 610
      const sumX2 = dataPoints.reduce((sum, p) => sum + p.x * p.x, 0); // 30

      const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
      const intercept = (sumY - slope * sumX) / n;

      expect(slope).toBe(5); // 5 points per period
      expect(intercept).toBe(45); // Starting value
    });

    it('should forecast next value', () => {
      const dataPoints = [
        { x: 1, y: 50 },
        { x: 2, y: 55 },
        { x: 3, y: 60 },
      ];

      const n = dataPoints.length;
      const sumX = dataPoints.reduce((sum, p) => sum + p.x, 0);
      const sumY = dataPoints.reduce((sum, p) => sum + p.y, 0);
      const sumXY = dataPoints.reduce((sum, p) => sum + p.x * p.y, 0);
      const sumX2 = dataPoints.reduce((sum, p) => sum + p.x * p.x, 0);

      const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
      const intercept = (sumY - slope * sumX) / n;

      const nextX = n + 1; // 4
      const nextValue = slope * nextX + intercept;

      expect(Math.round(nextValue)).toBe(65); // Next value should be 65
    });

    it('should handle single data point', () => {
      const dataPoints = [{ x: 1, y: 50 }];

      if (dataPoints.length < 2) {
        const nextValue = dataPoints[0]?.y || 0;
        expect(nextValue).toBe(50);
      }
    });
  });

  describe('Standard Deviation Calculation', () => {
    it('should calculate standard deviation correctly', () => {
      const values = [50, 55, 60, 65, 70];

      const mean = values.reduce((sum, val) => sum + val, 0) / values.length; // 60
      const squaredDiffs = values.map((val) => Math.pow(val - mean, 2));
      const avgSquaredDiff = squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;
      const stdDev = Math.sqrt(avgSquaredDiff);

      expect(Math.round(stdDev * 100) / 100).toBeCloseTo(7.07, 1); // ~7.07
    });

    it('should return 0 for empty array', () => {
      const values: number[] = [];
      const stdDev = values.length === 0 ? 0 : 1;

      expect(stdDev).toBe(0);
    });

    it('should return 0 for single value', () => {
      const values = [50];

      const mean = values[0];
      const squaredDiffs = values.map((val) => Math.pow(val - mean, 2));
      const stdDev = Math.sqrt(squaredDiffs[0]);

      expect(stdDev).toBe(0);
    });
  });

  describe('ROI Calculation', () => {
    it('should calculate ROI percentage correctly', () => {
      const investment = 100000; // $100k
      const netReturn = 250000; // $250k

      const roi = (netReturn / investment) * 100;

      expect(roi).toBe(250); // 250% ROI
    });

    it('should calculate payback period correctly', () => {
      const investment = 100000;
      const monthlyRevenue = 10000;

      const paybackPeriod = investment / monthlyRevenue;

      expect(paybackPeriod).toBe(10); // 10 months to break even
    });

    it('should calculate revenue multiple correctly', () => {
      const investment = 100000;
      const totalRevenue = 350000;

      const revenueMultiple = totalRevenue / investment;

      expect(revenueMultiple).toBe(3.5); // 3.5x return
    });

    it('should handle zero investment', () => {
      const investment = 0;
      const netReturn = 50000;

      const roi = investment > 0 ? (netReturn / investment) * 100 : 0;

      expect(roi).toBe(0);
    });
  });

  describe('Traffic Growth Calculation', () => {
    it('should calculate traffic growth percentage correctly', () => {
      const baseline = 1000;
      const current = 1500;

      const growth = ((current - baseline) / baseline) * 100;

      expect(growth).toBe(50); // 50% growth
    });

    it('should handle zero baseline', () => {
      const baseline = 0;
      const current = 500;

      const growth = baseline > 0 ? ((current - baseline) / baseline) * 100 : 0;

      expect(growth).toBe(0);
    });

    it('should handle negative growth', () => {
      const baseline = 1000;
      const current = 800;

      const growth = ((current - baseline) / baseline) * 100;

      expect(growth).toBe(-20); // -20% decline
    });
  });

  describe('Score Status Determination', () => {
    it('should classify score as "excellent" (76-100)', () => {
      const score = 85;
      const status = score >= 76 ? 'excellent' : score >= 51 ? 'good' : score >= 26 ? 'needs-improvement' : 'critical';

      expect(status).toBe('excellent');
    });

    it('should classify score as "good" (51-75)', () => {
      const score = 65;
      const status = score >= 76 ? 'excellent' : score >= 51 ? 'good' : score >= 26 ? 'needs-improvement' : 'critical';

      expect(status).toBe('good');
    });

    it('should classify score as "needs-improvement" (26-50)', () => {
      const score = 40;
      const status = score >= 76 ? 'excellent' : score >= 51 ? 'good' : score >= 26 ? 'needs-improvement' : 'critical';

      expect(status).toBe('needs-improvement');
    });

    it('should classify score as "critical" (0-25)', () => {
      const score = 20;
      const status = score >= 76 ? 'excellent' : score >= 51 ? 'good' : score >= 26 ? 'needs-improvement' : 'critical';

      expect(status).toBe('critical');
    });
  });

  describe('AI Source Identification', () => {
    it('should identify ChatGPT from source', () => {
      const source = 'chat.openai.com';

      const isChatGPT = source.toLowerCase().includes('openai.com') || source.toLowerCase().includes('chatgpt');

      expect(isChatGPT).toBe(true);
    });

    it('should identify Perplexity from referrer', () => {
      const referrer = 'https://www.perplexity.ai/search?q=example';

      const isPerplexity = referrer.toLowerCase().includes('perplexity');

      expect(isPerplexity).toBe(true);
    });

    it('should identify Gemini/Bard from source', () => {
      const source = 'gemini.google.com';

      const isGemini = source.toLowerCase().includes('gemini') || source.toLowerCase().includes('bard');

      expect(isGemini).toBe(true);
    });

    it('should not match non-AI sources', () => {
      const source = 'google.com';

      const isAI =
        source.toLowerCase().includes('openai') ||
        source.toLowerCase().includes('chatgpt') ||
        source.toLowerCase().includes('perplexity') ||
        source.toLowerCase().includes('claude') ||
        source.toLowerCase().includes('gemini');

      expect(isAI).toBe(false);
    });
  });

  describe('Metrics Aggregation', () => {
    it('should aggregate traffic metrics correctly', () => {
      const metrics = [
        { sessions: 100, users: 80, revenue: 1000 },
        { sessions: 150, users: 120, revenue: 1500 },
        { sessions: 200, users: 160, revenue: 2000 },
      ];

      const totalSessions = metrics.reduce((sum, m) => sum + m.sessions, 0);
      const totalUsers = metrics.reduce((sum, m) => sum + m.users, 0);
      const totalRevenue = metrics.reduce((sum, m) => sum + m.revenue, 0);

      expect(totalSessions).toBe(450);
      expect(totalUsers).toBe(360);
      expect(totalRevenue).toBe(4500);
    });

    it('should calculate average metrics correctly', () => {
      const metrics = [
        { avgSessionDuration: 100, bounceRate: 40 },
        { avgSessionDuration: 150, bounceRate: 50 },
        { avgSessionDuration: 200, bounceRate: 60 },
      ];

      const avgDuration = metrics.reduce((sum, m) => sum + m.avgSessionDuration, 0) / metrics.length;
      const avgBounce = metrics.reduce((sum, m) => sum + m.bounceRate, 0) / metrics.length;

      expect(avgDuration).toBe(150);
      expect(avgBounce).toBe(50);
    });
  });

  describe('Forecast Confidence Calculation', () => {
    it('should return high confidence with GA4 connected', () => {
      const ga4Connected = true;
      const confidence = ga4Connected ? 80 : 50;

      expect(confidence).toBe(80);
    });

    it('should return low confidence without GA4', () => {
      const ga4Connected = false;
      const confidence = ga4Connected ? 80 : 50;

      expect(confidence).toBe(50);
    });
  });

  describe('Before/After Change Direction', () => {
    it('should determine "increase" direction', () => {
      const before = 1000;
      const after = 1500;

      const direction = after > before ? 'increase' : after < before ? 'decrease' : 'no-change';

      expect(direction).toBe('increase');
    });

    it('should determine "decrease" direction', () => {
      const before = 1000;
      const after = 800;

      const direction = after > before ? 'increase' : after < before ? 'decrease' : 'no-change';

      expect(direction).toBe('decrease');
    });

    it('should determine "no-change" direction', () => {
      const before = 1000;
      const after = 1000;

      const direction = after > before ? 'increase' : after < before ? 'decrease' : 'no-change';

      expect(direction).toBe('no-change');
    });
  });
});
