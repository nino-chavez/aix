/**
 * Unit Tests: GroundedSearchFactory
 * Phase 1: Provider Selection and Client Creation
 */

import { GroundedSearchFactory } from '@/lib/api/grounded-search/grounded-search-factory';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import type { GroundedSearchConfig } from '@/types/grounded-search';

describe('GroundedSearchFactory', () => {
  describe('selectOptimalProvider', () => {
    it('should select Gemini as first choice (cheapest + native grounding)', () => {
      const providers: LLMProvider[] = ['gemini', 'perplexity', 'claude', 'gpt4'];
      const selected = GroundedSearchFactory.selectOptimalProvider(providers);
      expect(selected).toBe('gemini');
    });

    it('should select Perplexity if Gemini unavailable', () => {
      const providers: LLMProvider[] = ['perplexity', 'claude', 'gpt4'];
      const selected = GroundedSearchFactory.selectOptimalProvider(providers);
      expect(selected).toBe('perplexity');
    });

    it('should select GPT-4 if only Claude/GPT-4 available (GPT-4 is cheaper)', () => {
      const providers: LLMProvider[] = ['claude', 'gpt4'];
      const selected = GroundedSearchFactory.selectOptimalProvider(providers);
      expect(selected).toBe('gpt4');
    });

    it('should select Claude if only Claude available', () => {
      const providers: LLMProvider[] = ['claude'];
      const selected = GroundedSearchFactory.selectOptimalProvider(providers);
      expect(selected).toBe('claude');
    });

    it('should respect preferred provider if available', () => {
      const providers: LLMProvider[] = ['gemini', 'perplexity', 'claude'];
      const config: GroundedSearchConfig = {
        preferredProvider: 'claude',
      };
      const selected = GroundedSearchFactory.selectOptimalProvider(providers, config);
      expect(selected).toBe('claude');
    });

    it('should ignore preferred provider if not available', () => {
      const providers: LLMProvider[] = ['gemini', 'perplexity'];
      const config: GroundedSearchConfig = {
        preferredProvider: 'claude',
      };
      const selected = GroundedSearchFactory.selectOptimalProvider(providers, config);
      expect(selected).toBe('gemini');
    });

    it('should throw if no providers available', () => {
      const providers: LLMProvider[] = [];
      expect(() => {
        GroundedSearchFactory.selectOptimalProvider(providers);
      }).toThrow('No providers available');
    });
  });

  describe('rankProviders', () => {
    it('should rank Gemini highest (cheapest + native + high confidence)', () => {
      const providers: LLMProvider[] = ['gemini', 'perplexity', 'claude', 'gpt4'];
      const rankings = GroundedSearchFactory.rankProviders(providers);

      expect(rankings.length).toBeGreaterThan(0);
      expect(rankings[0].provider).toBe('gemini');
      expect(rankings[0].score).toBeGreaterThan(90); // High score
    });

    it('should rank Perplexity second (native + high confidence but expensive)', () => {
      const providers: LLMProvider[] = ['gemini', 'perplexity', 'claude', 'gpt4'];
      const rankings = GroundedSearchFactory.rankProviders(providers);

      expect(rankings.length).toBeGreaterThan(1);
      expect(rankings[1].provider).toBe('perplexity');
    });

    it('should filter by budget constraint', () => {
      const providers: LLMProvider[] = ['gemini', 'perplexity', 'claude', 'gpt4'];
      const config: GroundedSearchConfig = {
        maxBudgetPerPrediction: 0.0001, // Very low budget
      };
      const rankings = GroundedSearchFactory.rankProviders(providers, config);

      // Only Gemini should pass (cheapest)
      expect(rankings.length).toBe(1);
      expect(rankings[0].provider).toBe('gemini');
    });

    it('should filter by minimum confidence', () => {
      const providers: LLMProvider[] = ['gemini', 'perplexity', 'claude', 'gpt4'];
      const config: GroundedSearchConfig = {
        minConfidence: 80, // High confidence required
      };
      const rankings = GroundedSearchFactory.rankProviders(providers, config);

      // Only Gemini and Perplexity should pass (high confidence = 90-95)
      expect(rankings.length).toBe(2);
      expect(rankings[0].provider).toBe('gemini');
      expect(rankings[1].provider).toBe('perplexity');
    });

    it('should return all providers if none pass filters (fallback)', () => {
      const providers: LLMProvider[] = ['gemini', 'perplexity'];
      const config: GroundedSearchConfig = {
        maxBudgetPerPrediction: 0, // Impossible budget
        minConfidence: 100, // Impossible confidence
      };
      const rankings = GroundedSearchFactory.rankProviders(providers, config);

      // Should still rank all (fallback mode)
      expect(rankings.length).toBe(2);
    });

    it('should include reasoning for each provider', () => {
      const providers: LLMProvider[] = ['gemini', 'claude'];
      const rankings = GroundedSearchFactory.rankProviders(providers);

      expect(rankings[0].reasoning).toContain('gemini');
      expect(rankings[0].reasoning).toContain('Native grounding');
      expect(rankings[0].reasoning).toContain('cheapest');
    });
  });

  describe('createClient', () => {
    it('should throw for unsupported provider', async () => {
      await expect(
        GroundedSearchFactory.createClient('unsupported' as LLMProvider, {
          apiKey: 'test-key',
        })
      ).rejects.toThrow('Unsupported provider');
    });

    // Note: Actual client creation tests require mocking dependencies
    // Integration tests will cover full client creation
  });
});
