/**
 * Unit Tests for Query Deduplication Service
 * Feature 3: Enhanced Query Generation
 *
 * Tests:
 * - Text-based deduplication (exact matches, case variations)
 * - Semantic deduplication (embedding similarity)
 * - Cosine similarity calculation
 * - Error handling (embedding failures)
 * - Threshold behavior
 */

import { deduplicateQueries } from '@/lib/services/query-generation/deduplication';
import { getOpenAIEmbeddings } from '@/lib/api/openai-client';

// Mock OpenAI embeddings
jest.mock('@/lib/api/openai-client');

describe('QueryDeduplication', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('deduplicateQueries', () => {
    it('should return empty array for empty input', async () => {
      const result = await deduplicateQueries([]);
      expect(result).toEqual([]);
    });

    it('should return single query unchanged', async () => {
      const result = await deduplicateQueries(['how much do solar panels cost']);
      expect(result).toEqual(['how much do solar panels cost']);
    });

    it('should remove exact duplicates', async () => {
      const queries = [
        'how much do solar panels cost',
        'how much do solar panels cost',
        'what is renewable energy',
      ];

      // Mock embeddings (won't be called if text dedup removes all duplicates)
      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [0.1, 0.2, 0.3],
        [0.4, 0.5, 0.6],
      ]);

      const result = await deduplicateQueries(queries);

      expect(result).toHaveLength(2);
      expect(result).toContain('how much do solar panels cost');
      expect(result).toContain('what is renewable energy');
    });

    it('should remove case-insensitive duplicates', async () => {
      const queries = [
        'how much do solar panels cost',
        'How Much Do Solar Panels Cost',
        'HOW MUCH DO SOLAR PANELS COST',
      ];

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([[0.1, 0.2, 0.3]]);

      const result = await deduplicateQueries(queries);

      expect(result).toHaveLength(1);
      expect(result[0]).toBe('how much do solar panels cost'); // First occurrence preserved
    });

    it('should remove queries with whitespace variations', async () => {
      const queries = [
        'how much do solar panels cost',
        '  how much do solar panels cost  ',
        'how much do solar panels cost   ',
      ];

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([[0.1, 0.2, 0.3]]);

      const result = await deduplicateQueries(queries);

      expect(result).toHaveLength(1);
    });

    it('should preserve query order (first occurrence wins)', async () => {
      const queries = [
        'How Much Do Solar Panels Cost',
        'how much do solar panels cost',
        'what is renewable energy',
      ];

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [0.1, 0.2, 0.3],
        [0.4, 0.5, 0.6],
      ]);

      const result = await deduplicateQueries(queries);

      expect(result).toHaveLength(2);
      expect(result[0]).toBe('How Much Do Solar Panels Cost'); // Preserves original casing
    });

    it('should remove semantically similar queries above threshold', async () => {
      const queries = [
        'how much do solar panels cost',
        'what is the cost of solar panels',
        'solar panel pricing information',
      ];

      // Mock embeddings where query 2 and 3 are similar to query 1 (> 0.92)
      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [1.0, 0.0, 0.0], // Query 1
        [0.96, 0.28, 0.0], // Query 2 (similarity ~0.96 with Q1)
        [0.5, 0.5, 0.5], // Query 3 (different)
      ]);

      const result = await deduplicateQueries(queries, 0.92);

      expect(result).toHaveLength(2); // Q1 + Q3 (Q2 removed)
      expect(result).toContain('how much do solar panels cost');
      expect(result).toContain('solar panel pricing information');
    });

    it('should keep queries below similarity threshold', async () => {
      const queries = [
        'how much do solar panels cost',
        'what is renewable energy',
        'green technology trends 2025',
      ];

      // Mock embeddings where all queries are different (< 0.92)
      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [1.0, 0.0, 0.0],
        [0.0, 1.0, 0.0],
        [0.0, 0.0, 1.0],
      ]);

      const result = await deduplicateQueries(queries, 0.92);

      expect(result).toHaveLength(3);
      expect(result).toEqual(queries);
    });

    it('should use custom semantic threshold', async () => {
      const queries = ['query 1', 'query 2', 'query 3'];

      // Embeddings with moderate similarity (0.85)
      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [1.0, 0.0, 0.0],
        [0.85, 0.527, 0.0], // Similarity ~0.85 with Q1
        [0.0, 0.0, 1.0],
      ]);

      // With threshold 0.92, Q2 should be kept
      const result1 = await deduplicateQueries(queries, 0.92);
      expect(result1).toHaveLength(3);

      jest.clearAllMocks();

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [1.0, 0.0, 0.0],
        [0.85, 0.527, 0.0],
        [0.0, 0.0, 1.0],
      ]);

      // With threshold 0.80, Q2 should be removed
      const result2 = await deduplicateQueries(queries, 0.80);
      expect(result2).toHaveLength(2);
      expect(result2).toContain('query 1');
      expect(result2).toContain('query 3');
    });

    it('should fallback to text deduplication when embeddings fail', async () => {
      const queries = [
        'how much do solar panels cost',
        'how much do solar panels cost',
        'what is renewable energy',
      ];

      (getOpenAIEmbeddings as jest.Mock).mockRejectedValueOnce(
        new Error('OpenAI API failed')
      );

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const result = await deduplicateQueries(queries);

      // Should still remove text duplicates
      expect(result).toHaveLength(2);
      expect(result).toContain('how much do solar panels cost');
      expect(result).toContain('what is renewable energy');

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[Deduplication] Semantic dedup failed:',
        expect.any(Error)
      );

      consoleErrorSpy.mockRestore();
    });

    it('should always keep first query in semantic dedup', async () => {
      const queries = ['first query', 'second query', 'third query'];

      // Mock all queries as very similar (> threshold)
      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [1.0, 0.0, 0.0],
        [0.99, 0.14, 0.0], // Very similar to first
        [0.98, 0.20, 0.0], // Very similar to first
      ]);

      const result = await deduplicateQueries(queries, 0.92);

      expect(result).toHaveLength(1);
      expect(result[0]).toBe('first query');
    });

    it('should handle large query lists efficiently', async () => {
      const queries = Array.from({ length: 100 }, (_, i) => `query ${i}`);

      // Mock unique embeddings
      const embeddings = Array.from({ length: 100 }, (_, i) => {
        const vec = new Array(1536).fill(0);
        vec[i % 1536] = 1;
        return vec;
      });

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce(embeddings);

      const result = await deduplicateQueries(queries, 0.92);

      expect(result).toHaveLength(100); // All unique
    });

    it('should log removed duplicates', async () => {
      const queries = ['query 1', 'query 2 very similar to 1'];

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [1.0, 0.0, 0.0],
        [0.96, 0.28, 0.0], // Similarity ~0.96
      ]);

      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

      await deduplicateQueries(queries, 0.92);

      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('[Deduplication] Removed duplicate:'),
        expect.anything()
      );

      consoleLogSpy.mockRestore();
    });

    it('should call getOpenAIEmbeddings with deduplicated queries', async () => {
      const queries = [
        'how much do solar panels cost',
        'how much do solar panels cost', // Duplicate
        'what is renewable energy',
      ];

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [0.1, 0.2, 0.3],
        [0.4, 0.5, 0.6],
      ]);

      await deduplicateQueries(queries);

      // Should only request embeddings for text-deduplicated queries
      expect(getOpenAIEmbeddings).toHaveBeenCalledWith([
        'how much do solar panels cost',
        'what is renewable energy',
      ]);
    });

    it('should handle queries with special characters', async () => {
      const queries = [
        'what is solar panel cost?',
        'What Is Solar Panel Cost?', // Case variation
        'what is solar panel efficiency %',
      ];

      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [0.1, 0.2, 0.3],
        [0.4, 0.5, 0.6],
      ]);

      const result = await deduplicateQueries(queries);

      expect(result).toHaveLength(2);
      expect(result[0]).toBe('what is solar panel cost?');
    });
  });

  describe('cosine similarity calculation', () => {
    it('should calculate correct similarity for identical vectors', async () => {
      const queries = ['query 1', 'query 2'];

      // Identical embeddings (similarity = 1.0)
      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [1.0, 0.0, 0.0],
        [1.0, 0.0, 0.0],
      ]);

      const result = await deduplicateQueries(queries, 0.99);

      // Second query should be removed (similarity = 1.0 > 0.99)
      expect(result).toHaveLength(1);
    });

    it('should calculate correct similarity for orthogonal vectors', async () => {
      const queries = ['query 1', 'query 2'];

      // Orthogonal embeddings (similarity = 0.0)
      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [1.0, 0.0, 0.0],
        [0.0, 1.0, 0.0],
      ]);

      const result = await deduplicateQueries(queries, 0.92);

      // Both should be kept (similarity = 0.0 < 0.92)
      expect(result).toHaveLength(2);
    });

    it('should handle zero vectors gracefully', async () => {
      const queries = ['query 1', 'query 2'];

      // Zero vectors (edge case)
      (getOpenAIEmbeddings as jest.Mock).mockResolvedValueOnce([
        [0.0, 0.0, 0.0],
        [0.0, 0.0, 0.0],
      ]);

      // Should not crash
      const result = await deduplicateQueries(queries, 0.92);

      expect(result).toHaveLength(2); // Similarity = 0, both kept
    });
  });
});
