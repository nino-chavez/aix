/**
 * Integration Test: Gemini Grounded Search
 * Phase 1: Real API testing with Gemini native grounding
 *
 * NOTE: Requires GEMINI_API_KEY environment variable
 * Run with: npm test -- grounded-search-gemini.test.ts
 */

import { GeminiGroundedClient } from '@/lib/api/grounded-search';

describe('Gemini Grounded Search Integration', () => {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY;

  // Skip tests if API key not available
  const describeIfKey = apiKey ? describe : describe.skip;

  describeIfKey('with real API', () => {
    let client: GeminiGroundedClient;

    beforeAll(() => {
      client = new GeminiGroundedClient(apiKey!);
    });

    it('should have correct capability metadata', () => {
      const capability = client.getCapability();

      expect(capability.hasNativeGrounding).toBe(true);
      expect(capability.hasNativeCitations).toBe(true);
      expect(capability.confidence).toBe('high');
      expect(capability.costMultiplier).toBe(1.0);
    });

    it('should predict citations for brand mention query', async () => {
      const result = await client.predictCitations(
        'What are the key features of Salesforce CRM?',
        'salesforce.com'
      );

      expect(result.provider).toBe('gemini');
      expect(result.method).toBe('native_grounding');
      expect(result.confidence).toBe(95);
      expect(result.cost).toBeGreaterThan(0);
      expect(result.latencyMs).toBeGreaterThan(0);
      expect(result.citationPredictions).toBeInstanceOf(Array);

      // Should find Salesforce in citations
      expect(result.willCite).toBe(true);

      // Should have at least one Salesforce citation
      const salesforceCitations = result.citationPredictions.filter((c) =>
        c.domain.includes('salesforce')
      );
      expect(salesforceCitations.length).toBeGreaterThan(0);
    }, 30000); // 30s timeout for API call

    it('should return metadata with token usage', async () => {
      const result = await client.predictCitations(
        'What is TypeScript?',
        'typescriptlang.org'
      );

      expect(result.metadata).toBeDefined();
      expect(result.metadata?.model).toBe('gemini-2.5-flash');
      expect(result.metadata?.tokensUsed).toHaveProperty('input');
      expect(result.metadata?.tokensUsed).toHaveProperty('output');
      expect(result.metadata?.tokensUsed).toHaveProperty('total');
    }, 30000);

    it('should respect maxCitations option', async () => {
      const result = await client.predictCitations(
        'What are the best project management tools?',
        'asana.com',
        { maxCitations: 5 }
      );

      expect(result.citationPredictions.length).toBeLessThanOrEqual(5);
    }, 30000);

    it('should handle queries with no brand match', async () => {
      const result = await client.predictCitations(
        'What is the capital of France?',
        'example.com' // Should not appear in geography query
      );

      expect(result.willCite).toBe(false);
      expect(result.citationPredictions.length).toBeGreaterThan(0); // Should still get citations
    }, 30000);

    it('should calculate cost correctly', async () => {
      const result = await client.predictCitations(
        'Short query',
        'example.com'
      );

      // Cost should be very low for short query
      expect(result.cost).toBeLessThan(0.001); // Less than $0.001
      expect(result.cost).toBeGreaterThan(0); // But not zero
    }, 30000);
  });

  describe('without API key', () => {
    it('should have correct capability even without API key', () => {
      const client = new GeminiGroundedClient('fake-key');
      const capability = client.getCapability();

      expect(capability.hasNativeGrounding).toBe(true);
    });
  });
});
