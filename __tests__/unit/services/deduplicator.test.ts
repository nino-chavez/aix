/**
 * Tests for Deduplicator
 */

import { Deduplicator } from '@/lib/services/deduplicator';
import { OpenAIEmbeddingsClient } from '@/lib/api/openai-client';
import { CostTracker } from '@/lib/utils/cost-tracker';
import type { GeneratedQuery } from '@/types';

// Mock OpenAIEmbeddingsClient
jest.mock('@/lib/api/openai-client', () => {
  return {
    OpenAIEmbeddingsClient: jest.fn().mockImplementation(() => ({
      batchEmbed: jest.fn(),
      embed: jest.fn(),
    })),
  };
});

describe('Deduplicator', () => {
  let deduplicator: Deduplicator;
  let costTracker: CostTracker;

  beforeEach(() => {
    jest.clearAllMocks();
    costTracker = new CostTracker();
    deduplicator = new Deduplicator('fake-api-key', costTracker);
  });

  const createMockQuery = (id: string, text: string): GeneratedQuery => ({
    id,
    text,
    persona: 'ceo',
    journeyStage: 'awareness',
    problemFocused: true,
    brandMentions: [],
    createdAt: new Date(),
  });

  describe('deduplicateExact', () => {
    it('should remove exact duplicate queries', () => {
      const queries = [
        createMockQuery('1', 'How to improve data quality'),
        createMockQuery('2', 'How to improve data quality'),
        createMockQuery('3', 'What is data governance'),
      ];

      const result = deduplicator.deduplicateExact(queries);

      expect(result.unique).toHaveLength(2);
      expect(result.duplicates).toHaveLength(1);
      expect(result.similarityPairs).toHaveLength(0);
    });

    it('should be case-insensitive', () => {
      const queries = [
        createMockQuery('1', 'How to improve data quality'),
        createMockQuery('2', 'how to improve data quality'),
        createMockQuery('3', 'HOW TO IMPROVE DATA QUALITY'),
      ];

      const result = deduplicator.deduplicateExact(queries);

      expect(result.unique).toHaveLength(1);
      expect(result.duplicates).toHaveLength(2);
    });

    it('should trim whitespace before comparison', () => {
      const queries = [
        createMockQuery('1', '  How to improve data quality  '),
        createMockQuery('2', 'How to improve data quality'),
        createMockQuery('3', 'How to improve data quality\n'),
      ];

      const result = deduplicator.deduplicateExact(queries);

      expect(result.unique).toHaveLength(1);
      expect(result.duplicates).toHaveLength(2);
    });

    it('should handle empty array', () => {
      const result = deduplicator.deduplicateExact([]);

      expect(result.unique).toEqual([]);
      expect(result.duplicates).toEqual([]);
      expect(result.similarityPairs).toEqual([]);
    });

    it('should preserve first occurrence in unique list', () => {
      const queries = [
        createMockQuery('1', 'First occurrence'),
        createMockQuery('2', 'First occurrence'),
      ];

      const result = deduplicator.deduplicateExact(queries);

      expect(result.unique[0].id).toBe('1');
      expect(result.duplicates[0].id).toBe('2');
    });
  });

  describe('deduplicate', () => {
    it('should identify semantic duplicates using embeddings', async () => {
      const queries = [
        createMockQuery('1', 'How to improve data quality'),
        createMockQuery('2', 'Ways to enhance data quality'),
        createMockQuery('3', 'What is data governance'),
      ];

      // Mock embeddings
      const mockEmbeddings = [
        { embedding: [0.1, 0.2, 0.3], tokensUsed: 10, cost: 0.0001 },
        { embedding: [0.11, 0.21, 0.31], tokensUsed: 10, cost: 0.0001 }, // Similar to first
        { embedding: [0.9, 0.8, 0.7], tokensUsed: 10, cost: 0.0001 }, // Different
      ];

      // Mock the instance methods
      (deduplicator as any).openai.batchEmbed = jest.fn().mockResolvedValue(mockEmbeddings);
      OpenAIEmbeddingsClient.cosineSimilarity = jest
        .fn()
        .mockReturnValueOnce(0.95) // query 1 vs 2: high similarity
        .mockReturnValueOnce(0.3) // query 1 vs 3: low similarity
        .mockReturnValueOnce(0.3); // query 2 vs 3: low similarity

      const result = await deduplicator.deduplicate(queries);

      expect(result.unique.length).toBeLessThan(queries.length);
      expect(result.duplicates.length).toBeGreaterThan(0);
      expect(result.similarityPairs.length).toBeGreaterThan(0);
    });

    it('should track cost in cost tracker', async () => {
      const queries = [
        createMockQuery('1', 'How to improve data quality'),
        createMockQuery('2', 'What is data governance'),
      ];

      const mockEmbeddings = [
        { embedding: [0.1, 0.2, 0.3], tokensUsed: 10, cost: 0.0001 },
        { embedding: [0.9, 0.8, 0.7], tokensUsed: 10, cost: 0.0001 },
      ];

      (deduplicator as any).openai.batchEmbed = jest.fn().mockResolvedValue(mockEmbeddings);
      OpenAIEmbeddingsClient.cosineSimilarity = jest.fn().mockReturnValue(0.5);

      await deduplicator.deduplicate(queries);

      const summary = costTracker.getSummary();
      expect(summary.byOperation['deduplication']).toBeDefined();
      expect(summary.byOperation['deduplication'].cost).toBeGreaterThan(0);
    });

    it('should handle empty array', async () => {
      const result = await deduplicator.deduplicate([]);

      expect(result.unique).toEqual([]);
      expect(result.duplicates).toEqual([]);
      expect(result.similarityPairs).toEqual([]);
    });

    it('should preserve first occurrence when duplicates found', async () => {
      const queries = [
        createMockQuery('1', 'First query'),
        createMockQuery('2', 'Second query similar to first'),
      ];

      const mockEmbeddings = [
        { embedding: [0.1, 0.2, 0.3], tokensUsed: 10, cost: 0.0001 },
        { embedding: [0.11, 0.21, 0.31], tokensUsed: 10, cost: 0.0001 },
      ];

      (deduplicator as any).openai.batchEmbed = jest.fn().mockResolvedValue(mockEmbeddings);
      OpenAIEmbeddingsClient.cosineSimilarity = jest.fn().mockReturnValue(0.95);

      const result = await deduplicator.deduplicate(queries);

      expect(result.unique[0].id).toBe('1');
      expect(result.duplicates[0].id).toBe('2');
    });
  });

  describe('deduplicateHybrid', () => {
    it('should use exact deduplication first, then semantic', async () => {
      const queries = [
        createMockQuery('1', 'How to improve data quality'),
        createMockQuery('2', 'How to improve data quality'), // Exact duplicate
        createMockQuery('3', 'Ways to enhance data quality'), // Semantic duplicate
        createMockQuery('4', 'What is data governance'), // Unique
      ];

      const mockEmbeddings = [
        { embedding: [0.1, 0.2, 0.3], tokensUsed: 10, cost: 0.0001 },
        { embedding: [0.11, 0.21, 0.31], tokensUsed: 10, cost: 0.0001 },
        { embedding: [0.9, 0.8, 0.7], tokensUsed: 10, cost: 0.0001 },
      ];

      (deduplicator as any).openai.batchEmbed = jest.fn().mockResolvedValue(mockEmbeddings);
      OpenAIEmbeddingsClient.cosineSimilarity = jest
        .fn()
        .mockReturnValueOnce(0.95) // query 1 vs 3: high similarity
        .mockReturnValueOnce(0.3) // query 1 vs 4: low similarity
        .mockReturnValueOnce(0.3); // query 3 vs 4: low similarity

      const result = await deduplicator.deduplicateHybrid(queries);

      // Should find both exact and semantic duplicates
      expect(result.unique.length).toBe(2);
      expect(result.duplicates.length).toBe(2);
    });

    it('should optimize API calls by removing exact duplicates first', async () => {
      const queries = [
        createMockQuery('1', 'Query A'),
        createMockQuery('2', 'Query A'),
        createMockQuery('3', 'Query A'),
        createMockQuery('4', 'Query B'),
      ];

      (deduplicator as any).openai.batchEmbed = jest.fn().mockResolvedValue([
        { embedding: [0.1, 0.2, 0.3], tokensUsed: 10, cost: 0.0001 },
        { embedding: [0.9, 0.8, 0.7], tokensUsed: 10, cost: 0.0001 },
      ]);
      OpenAIEmbeddingsClient.cosineSimilarity = jest.fn().mockReturnValue(0.5);

      await deduplicator.deduplicateHybrid(queries);

      // Should only call batchEmbed with 2 unique queries after exact deduplication
      expect((deduplicator as any).openai.batchEmbed).toHaveBeenCalledWith(
        expect.arrayContaining(['Query A', 'Query B'])
      );
    });
  });

  describe('estimateCost', () => {
    it('should estimate cost based on query count', () => {
      const cost100 = deduplicator.estimateCost(100);
      const cost1000 = deduplicator.estimateCost(1000);

      expect(cost100).toBeGreaterThan(0);
      expect(cost1000).toBeGreaterThan(cost100);
      expect(cost1000).toBeCloseTo(cost100 * 10, 10);
    });

    it('should return zero for zero queries', () => {
      const cost = deduplicator.estimateCost(0);
      expect(cost).toBe(0);
    });
  });

  describe('similarity threshold', () => {
    it('should use custom similarity threshold', async () => {
      const customDeduplicator = new Deduplicator('fake-api-key', costTracker, 0.8);

      const queries = [
        createMockQuery('1', 'Query A'),
        createMockQuery('2', 'Query B'),
      ];

      const mockEmbeddings = [
        { embedding: [0.1, 0.2, 0.3], tokensUsed: 10, cost: 0.0001 },
        { embedding: [0.2, 0.3, 0.4], tokensUsed: 10, cost: 0.0001 },
      ];

      (customDeduplicator as any).openai.batchEmbed = jest.fn().mockResolvedValue(mockEmbeddings);
      OpenAIEmbeddingsClient.cosineSimilarity = jest.fn().mockReturnValue(0.85);

      const result = await customDeduplicator.deduplicate(queries);

      // With 0.85 similarity and 0.8 threshold, should be marked as duplicate
      expect(result.duplicates.length).toBe(1);
    });
  });
});
