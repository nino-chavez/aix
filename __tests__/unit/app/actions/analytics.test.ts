/**
 * Tests for analytics server actions
 */

import {
  getDashboardSummary,
  getTopDomains,
  getProviderMetrics,
  getCitationTrends,
  getDomainDetail,
  getDomainCitations,
} from '@/app/actions/analytics';

describe('Analytics Server Actions', () => {
  describe('getDashboardSummary', () => {
    it('should return dashboard summary data', async () => {
      const result = await getDashboardSummary();

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.totalCitations.current).toBeGreaterThanOrEqual(0);
      expect(result.data?.totalQueries.current).toBeGreaterThanOrEqual(0);
      expect(result.data?.avgCostPerQuery.current).toBeGreaterThanOrEqual(0);
      expect(result.data?.activeProviders.current).toBeGreaterThanOrEqual(0);
      expect(result.data?.activeProviders.current).toBeLessThanOrEqual(4);
      expect(result.data?.topDomain).toBeTruthy();
      expect(result.data?.topDomainCitations.current).toBeGreaterThanOrEqual(0);
      expect(result.data?.period).toBeDefined();
    });
  });

  describe('getTopDomains', () => {
    it('should return top domains with default limit', async () => {
      const result = await getTopDomains();

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data!.length).toBeGreaterThan(0);
    });

    it('should respect custom limit', async () => {
      const limit = 2;
      const result = await getTopDomains({ limit });

      expect(result.success).toBe(true);
      expect(result.data?.length).toBeLessThanOrEqual(limit);
    });

    it('should include required domain data fields', async () => {
      const result = await getTopDomains({ limit: 1 });

      const domain = result.data?.[0];
      expect(domain?.domain).toBeTruthy();
      expect(domain?.citationCount).toBeGreaterThan(0);
      expect(domain?.percentage).toBeGreaterThan(0);
      expect(Array.isArray(domain?.providers)).toBe(true);
      expect(domain?.providers.length).toBeGreaterThan(0);
    });

    it('should return domains sorted by citation count', async () => {
      const result = await getTopDomains({ limit: 4 });

      const data = result.data!;
      for (let i = 0; i < data.length - 1; i++) {
        expect(data[i].citationCount).toBeGreaterThanOrEqual(
          data[i + 1].citationCount
        );
      }
    });
  });

  describe('getProviderMetrics', () => {
    it('should return metrics for all providers', async () => {
      const result = await getProviderMetrics();

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data!.length).toBe(4); // claude, gemini, gpt4, perplexity
      expect(result.data!.some((provider) => provider.totalCitations > 0)).toBe(true);
    });

    it('should include all required metric fields', async () => {
      const result = await getProviderMetrics();

      const provider = result.data?.[0];
      expect(provider?.provider).toBeTruthy();
      expect(provider?.citationsPerQuery).toBeGreaterThanOrEqual(0);
      expect(provider?.costPerCitation).toBeGreaterThanOrEqual(0);
      expect(provider?.avgLatency).toBeGreaterThanOrEqual(0);
      expect(provider?.uniqueDomains).toBeGreaterThanOrEqual(0);
      expect(provider?.totalCitations).toBeGreaterThanOrEqual(0);
      expect(provider?.totalCost).toBeGreaterThanOrEqual(0);
    });

    it('should include all expected providers', async () => {
      const result = await getProviderMetrics();

      const providers = result.data!.map((p) => p.provider);
      expect(providers).toContain('claude');
      expect(providers).toContain('gemini');
      expect(providers).toContain('gpt4');
      expect(providers).toContain('perplexity');
    });
  });

  describe('getCitationTrends', () => {
    it('should return trend data for default period', async () => {
      const result = await getCitationTrends();

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data!.length).toBe(30); // Default 30 days
    });

    it('should respect custom days parameter', async () => {
      const days = 7;
      const result = await getCitationTrends({ days });

      expect(result.success).toBe(true);
      expect(result.data?.length).toBe(days);
    });

    it('should include data for all providers', async () => {
      const result = await getCitationTrends({ days: 1 });

      const day = result.data?.[0];
      expect(day?.claude).toBeGreaterThanOrEqual(0);
      expect(day?.gemini).toBeGreaterThanOrEqual(0);
      expect(day?.gpt4).toBeGreaterThanOrEqual(0);
      expect(day?.perplexity).toBeGreaterThanOrEqual(0);
      expect(day?.date).toBeTruthy();
    });

    it('should return dates in chronological order', async () => {
      const result = await getCitationTrends({ days: 5 });

      const dates = result.data!.map((d) => new Date(d.date).getTime());
      for (let i = 0; i < dates.length - 1; i++) {
        expect(dates[i]).toBeLessThan(dates[i + 1]);
      }
    });
  });

  describe('getDomainDetail', () => {
    it('should return detailed domain information', async () => {
      const domain = 'example.com';
      const result = await getDomainDetail(domain);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.domain).toBe(domain);
      expect(result.data?.totalCitations).toBeGreaterThan(0);
      expect(result.data?.avgPosition).toBeGreaterThan(0);
      expect(result.data?.firstSeen).toBeTruthy();
      expect(result.data?.lastSeen).toBeTruthy();
      expect(Array.isArray(result.data?.providers)).toBe(true);
      expect(result.data?.citationRate).toBeGreaterThan(0);
    });
  });

  describe('getDomainCitations', () => {
    it('should return citation contexts for a domain', async () => {
      const domain = 'example.com';
      const result = await getDomainCitations(domain);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.total).toBeGreaterThan(0);
    });

    it('should include required citation context fields', async () => {
      const domain = 'example.com';
      const result = await getDomainCitations(domain);

      const citation = result.data?.[0];
      expect(citation?.id).toBeTruthy();
      expect(citation?.queryText).toBeTruthy();
      expect(citation?.provider).toBeTruthy();
      expect(citation?.position).toBeGreaterThan(0);
      expect(citation?.createdAt).toBeTruthy();
      expect(citation?.snippet).toBeTruthy();
      expect(citation?.url).toBeTruthy();
      expect(citation?.url).toContain(domain);
    });
  });
});
