/**
 * Unit Tests for Semantic Query Expansion Service
 * Feature 3: Enhanced Query Generation
 *
 * Tests:
 * - LLM-based query generation
 * - Response parsing
 * - Error handling (LLM failure)
 * - Query quality (length validation)
 * - Temperature and token settings
 */

import { semanticQueryExpansion } from '@/lib/services/query-generation/semantic-expansion';
import { createLLMClient } from '@/lib/api/llm-client-factory';
import type { QueryTaxonomy } from '@/types/query-generation';

// Mock LLM client
jest.mock('@/lib/api/llm-client-factory');

describe('SemanticQueryExpansion', () => {
  let mockLLMClient: any;

  beforeEach(() => {
    mockLLMClient = {
      query: jest.fn(),
    };
    (createLLMClient as jest.Mock).mockResolvedValue(mockLLMClient);
    jest.clearAllMocks();
  });

  describe('semanticQueryExpansion', () => {
    const taxonomy: QueryTaxonomy = {
      funnel: 'consideration',
      intent: 'compare_options',
    };

    const keyphrases = ['solar panels', 'renewable energy', 'green technology'];

    it('should generate diverse queries from keyphrases', async () => {
      const mockResponse = `1. how much do solar panels cost for a 2000 sq ft home
1. are solar panels worth it in 2025
1. solar panel installation tax credits and rebates
2. renewable energy vs fossil fuels comparison
2. what is renewable energy and how does it work
3. green technology trends 2025`;

      mockLLMClient.query.mockResolvedValueOnce({ text: mockResponse });

      const queries = await semanticQueryExpansion(keyphrases, taxonomy, 5);

      expect(queries).toHaveLength(6);
      expect(queries).toContain('how much do solar panels cost for a 2000 sq ft home');
      expect(queries).toContain('are solar panels worth it in 2025');
      expect(queries).toContain('renewable energy vs fossil fuels comparison');
      expect(createLLMClient).toHaveBeenCalledWith('claude');
    });

    it('should use correct LLM parameters', async () => {
      mockLLMClient.query.mockResolvedValueOnce({ text: '1. test query' });

      await semanticQueryExpansion(keyphrases, taxonomy, 5);

      expect(mockLLMClient.query).toHaveBeenCalledWith(
        expect.stringContaining('Funnel stage: consideration'),
        expect.objectContaining({
          maxTokens: 2000,
          temperature: 0.8, // Higher temperature for diversity
        })
      );
    });

    it('should include taxonomy context in prompt', async () => {
      mockLLMClient.query.mockResolvedValueOnce({ text: '1. test query' });

      await semanticQueryExpansion(keyphrases, taxonomy, 5);

      const promptCall = mockLLMClient.query.mock.calls[0][0];
      expect(promptCall).toContain('Funnel stage: consideration');
      expect(promptCall).toContain('User intent: compare_options');
      expect(promptCall).toContain('solar panels');
      expect(promptCall).toContain('renewable energy');
    });

    it('should limit keyphrases to first 8', async () => {
      const manyKeyphrases = Array.from({ length: 15 }, (_, i) => `keyphrase-${i}`);
      mockLLMClient.query.mockResolvedValueOnce({ text: '1. test query' });

      await semanticQueryExpansion(manyKeyphrases, taxonomy, 5);

      const promptCall = mockLLMClient.query.mock.calls[0][0];

      // Should include first 8
      expect(promptCall).toContain('keyphrase-0');
      expect(promptCall).toContain('keyphrase-7');

      // Should NOT include 9th+
      expect(promptCall).not.toContain('keyphrase-8');
      expect(promptCall).not.toContain('keyphrase-14');
    });

    it('should filter out very short queries (< 10 chars)', async () => {
      const mockResponse = `1. how much do solar panels cost
2. short
3. ab
4. what is renewable energy and how does it work`;

      mockLLMClient.query.mockResolvedValueOnce({ text: mockResponse });

      const queries = await semanticQueryExpansion(keyphrases, taxonomy, 5);

      expect(queries).toHaveLength(2);
      expect(queries).not.toContain('short');
      expect(queries).not.toContain('ab');
    });

    it('should handle LLM query with comments', async () => {
      const mockResponse = `# Solar panel queries
1. how much do solar panels cost
# Renewable energy queries
2. what is renewable energy`;

      mockLLMClient.query.mockResolvedValueOnce({ text: mockResponse });

      const queries = await semanticQueryExpansion(keyphrases, taxonomy, 5);

      expect(queries).toHaveLength(2);
      expect(queries).toContain('how much do solar panels cost');
      expect(queries).toContain('what is renewable energy');
    });

    it('should convert queries to lowercase', async () => {
      const mockResponse = `1. How Much Do Solar Panels COST
2. What Is Renewable Energy`;

      mockLLMClient.query.mockResolvedValueOnce({ text: mockResponse });

      const queries = await semanticQueryExpansion(keyphrases, taxonomy, 5);

      expect(queries).toContain('how much do solar panels cost');
      expect(queries).toContain('what is renewable energy');
    });

    it('should remove numbering prefix from queries', async () => {
      const mockResponse = `1. how much do solar panels cost
23. what is renewable energy
456. solar panel installation guide`;

      mockLLMClient.query.mockResolvedValueOnce({ text: mockResponse });

      const queries = await semanticQueryExpansion(keyphrases, taxonomy, 5);

      expect(queries).toContain('how much do solar panels cost');
      expect(queries).toContain('what is renewable energy');
      expect(queries).toContain('solar panel installation guide');
    });

    it('should handle empty LLM response gracefully', async () => {
      mockLLMClient.query.mockResolvedValueOnce({ text: '' });

      const queries = await semanticQueryExpansion(keyphrases, taxonomy, 5);

      expect(queries).toEqual([]);
    });

    it('should return empty array on LLM error', async () => {
      mockLLMClient.query.mockRejectedValueOnce(new Error('LLM API failed'));

      const queries = await semanticQueryExpansion(keyphrases, taxonomy, 5);

      expect(queries).toEqual([]);
    });

    it('should log error on LLM failure', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      mockLLMClient.query.mockRejectedValueOnce(new Error('LLM API failed'));

      await semanticQueryExpansion(keyphrases, taxonomy, 5);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[SemanticExpansion] LLM expansion failed:',
        expect.any(Error)
      );

      consoleErrorSpy.mockRestore();
    });

    it('should handle different funnel stages', async () => {
      mockLLMClient.query.mockResolvedValueOnce({ text: '1. test query' });

      const awarenesssTaxonomy: QueryTaxonomy = {
        funnel: 'awareness',
        intent: 'learn_concept',
      };

      await semanticQueryExpansion(keyphrases, awarenesssTaxonomy, 5);

      const promptCall = mockLLMClient.query.mock.calls[0][0];
      expect(promptCall).toContain('Funnel stage: awareness');
      expect(promptCall).toContain('User intent: learn_concept');
    });

    it('should handle different user intents', async () => {
      mockLLMClient.query.mockResolvedValueOnce({ text: '1. test query' });

      const evaluationTaxonomy: QueryTaxonomy = {
        funnel: 'evaluation',
        intent: 'evaluate_product',
      };

      await semanticQueryExpansion(keyphrases, evaluationTaxonomy, 5);

      const promptCall = mockLLMClient.query.mock.calls[0][0];
      expect(promptCall).toContain('Funnel stage: evaluation');
      expect(promptCall).toContain('User intent: evaluate_product');
    });

    it('should respect queriesPerKeyphrase parameter', async () => {
      mockLLMClient.query.mockResolvedValueOnce({ text: '1. test query' });

      await semanticQueryExpansion(keyphrases, taxonomy, 10);

      const promptCall = mockLLMClient.query.mock.calls[0][0];
      expect(promptCall).toContain('generate 10 semantically diverse search queries');
    });
  });
});
