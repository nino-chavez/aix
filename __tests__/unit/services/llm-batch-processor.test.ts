/**
 * Tests for LLMBatchProcessor
 */

import { LLMBatchProcessor } from '@/lib/services/llm-batch-processor';
import type {
  BaseLLMClient,
  LLMResponse,
  LLMProvider,
} from '@/lib/api/llm-client-base';

// Mock LLM client
class MockLLMClient {
  private provider: LLMProvider;

  constructor(provider: LLMProvider) {
    this.provider = provider;
  }

  async query(prompt: string): Promise<LLMResponse> {
    return {
      provider: this.provider,
      text: `Response from ${this.provider}: ${prompt}`,
      tokensUsed: { input: 10, output: 20, total: 30 },
      cost: 0.001,
      latencyMs: 100,
      model: 'mock-model',
    };
  }

  getProvider(): LLMProvider {
    return this.provider;
  }

  getModel(): string {
    return 'mock-model';
  }
}

describe('LLMBatchProcessor', () => {
  let processor: LLMBatchProcessor;
  let mockClients: Map<LLMProvider, BaseLLMClient>;

  beforeEach(() => {
    mockClients = new Map();
    mockClients.set('claude', new MockLLMClient('claude') as any);
    mockClients.set('gemini', new MockLLMClient('gemini') as any);
    mockClients.set('gpt4', new MockLLMClient('gpt4') as any);

    processor = new LLMBatchProcessor(mockClients, {
      providers: ['claude', 'gemini', 'gpt4'],
      extractCitations: true,
    });
  });

  describe('processBatch', () => {
    it('should process multiple queries across all providers', async () => {
      const queries = [
        { id: '1', text: 'Query 1' },
        { id: '2', text: 'Query 2' },
      ];

      const results = await processor.processBatch(queries);

      expect(results).toHaveLength(2);
      expect(results[0].queryId).toBe('1');
      expect(results[0].responses.size).toBe(3); // 3 providers
      expect(results[1].queryId).toBe('2');
      expect(results[1].responses.size).toBe(3);
    });

    it('should include responses from each provider', async () => {
      const queries = [{ id: '1', text: 'Test query' }];

      const results = await processor.processBatch(queries);

      expect(results[0].responses.has('claude')).toBe(true);
      expect(results[0].responses.has('gemini')).toBe(true);
      expect(results[0].responses.has('gpt4')).toBe(true);
    });

    it('should calculate total cost correctly', async () => {
      const queries = [{ id: '1', text: 'Test query' }];

      const results = await processor.processBatch(queries);

      // 3 providers × $0.001 = $0.003
      expect(results[0].totalCost).toBeCloseTo(0.003, 5);
    });

    it('should track execution timestamp', async () => {
      const queries = [{ id: '1', text: 'Test query' }];

      const results = await processor.processBatch(queries);

      expect(results[0].executedAt).toBeInstanceOf(Date);
    });

    it('should handle empty query array', async () => {
      const results = await processor.processBatch([]);

      expect(results).toEqual([]);
    });

    it('should call onProgress callback if provided', async () => {
      const progressUpdates: any[] = [];

      const processorWithCallback = new LLMBatchProcessor(mockClients, {
        providers: ['claude', 'gemini', 'gpt4'],
        onProgress: (progress) => progressUpdates.push(progress),
      });

      const queries = [
        { id: '1', text: 'Query 1' },
        { id: '2', text: 'Query 2' },
      ];

      await processorWithCallback.processBatch(queries);

      expect(progressUpdates.length).toBeGreaterThan(0);
      expect(progressUpdates[0]).toHaveProperty('totalQueries');
      expect(progressUpdates[0]).toHaveProperty('completedQueries');
      expect(progressUpdates[0]).toHaveProperty('percentComplete');
    });

    it('should extract citations when enabled', async () => {
      const queries = [
        {
          id: '1',
          text: 'Query with [citation](https://example.com)',
        },
      ];

      const results = await processor.processBatch(queries);

      expect(results[0].citations.size).toBeGreaterThan(0);
      // Each provider should have citations extracted
      results[0].citations.forEach((cites) => {
        expect(Array.isArray(cites)).toBe(true);
      });
    });
  });

  describe('getAggregateStats', () => {
    it('should calculate aggregate statistics', async () => {
      const queries = [
        { id: '1', text: 'Query 1' },
        { id: '2', text: 'Query 2' },
      ];

      const results = await processor.processBatch(queries);
      const stats = LLMBatchProcessor.getAggregateStats(results);

      expect(stats.totalQueries).toBe(2);
      expect(stats.totalResponses).toBe(6); // 2 queries × 3 providers
      expect(stats.totalCost).toBeCloseTo(0.006, 5); // 6 × $0.001
      expect(stats.byProvider.size).toBe(3);
    });

    it('should calculate per-provider statistics', async () => {
      const queries = [{ id: '1', text: 'Test query' }];

      const results = await processor.processBatch(queries);
      const stats = LLMBatchProcessor.getAggregateStats(results);

      const claudeStats = stats.byProvider.get('claude');
      expect(claudeStats).toBeDefined();
      expect(claudeStats!.responses).toBe(1);
      expect(claudeStats!.cost).toBeCloseTo(0.001, 5);
      expect(claudeStats!.avgLatencyMs).toBe(100);
    });
  });

  describe('exportToJSON', () => {
    it('should export results to JSON format', async () => {
      const queries = [{ id: '1', text: 'Test query' }];

      const results = await processor.processBatch(queries);
      const json = LLMBatchProcessor.exportToJSON(results);

      expect(typeof json).toBe('string');

      const parsed = JSON.parse(json);
      expect(Array.isArray(parsed)).toBe(true);
      expect(parsed[0].queryId).toBe('1');
      expect(parsed[0].responses).toHaveLength(3);
    });

    it('should include all necessary fields in export', async () => {
      const queries = [{ id: '1', text: 'Test query' }];

      const results = await processor.processBatch(queries);
      const json = LLMBatchProcessor.exportToJSON(results);
      const parsed = JSON.parse(json);

      const exported = parsed[0];
      expect(exported).toHaveProperty('queryId');
      expect(exported).toHaveProperty('query');
      expect(exported).toHaveProperty('responses');
      expect(exported).toHaveProperty('citations');
      expect(exported).toHaveProperty('totalCost');
      expect(exported).toHaveProperty('totalLatencyMs');
      expect(exported).toHaveProperty('executedAt');
    });
  });

  describe('error handling', () => {
    it('should continue processing other providers if one fails', async () => {
      // Create a mock client that throws an error
      const failingClient = {
        query: jest.fn().mockRejectedValue(new Error('API error')),
        getProvider: () => 'claude' as LLMProvider,
        getModel: () => 'mock-model',
      };

      const clientsWithFailure = new Map();
      clientsWithFailure.set('claude', failingClient as any);
      clientsWithFailure.set('gemini', new MockLLMClient('gemini') as any);

      const processorWithFailure = new LLMBatchProcessor(clientsWithFailure, {
        providers: ['claude', 'gemini'],
      });

      const queries = [{ id: '1', text: 'Test query' }];
      const results = await processorWithFailure.processBatch(queries);

      // Should still complete with gemini response
      expect(results).toHaveLength(1);
      expect(results[0].responses.has('gemini')).toBe(true);
      expect(results[0].responses.has('claude')).toBe(false);
    });
  });
});
