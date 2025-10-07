/**
 * Tests for BatchProcessor
 */

import { BatchProcessor } from '@/lib/services/batch-processor';
import { QueryRouter } from '@/lib/services/query-router';
import { LLMGenerator } from '@/lib/services/llm-generator';
import { CostTracker } from '@/lib/utils/cost-tracker';
import type { GeneratedQuery } from '@/types';

// Mock dependencies
jest.mock('@/lib/services/query-router');
jest.mock('@/lib/services/llm-generator');

describe('BatchProcessor', () => {
  let processor: BatchProcessor;
  let mockRouter: jest.Mocked<QueryRouter>;
  let mockLLMGen: jest.Mocked<LLMGenerator>;
  let costTracker: CostTracker;

  beforeEach(() => {
    costTracker = new CostTracker();
    mockLLMGen = new LLMGenerator('fake-key', costTracker) as jest.Mocked<LLMGenerator>;
    mockRouter = new QueryRouter(mockLLMGen) as jest.Mocked<QueryRouter>;
    processor = new BatchProcessor(mockRouter);
  });

  describe('processPersonas', () => {
    it('should process multiple personas successfully', async () => {
      const mockQueries: GeneratedQuery[] = [
        {
          id: '1',
          text: 'Test query',
          persona: 'ceo',
          journeyStage: 'awareness',
          problemFocused: true,
          brandMentions: [],
          createdAt: new Date(),
        },
      ];

      mockRouter.generate = jest.fn().mockResolvedValue(mockQueries);
      mockRouter.getDecision = jest.fn().mockReturnValue({
        generator: 'template',
        confidence: 1.0,
        reasoning: 'Template match',
        estimatedCost: 0,
      });

      const result = await processor.processPersonas(
        ['ceo', 'cto'],
        {
          businessContext: 'Enterprise software',
          industry: 'Healthcare',
        },
        10
      );

      expect(result.queries.length).toBeGreaterThan(0);
      expect(result.byPersona.size).toBeGreaterThan(0);
      expect(result.totalQueries).toBeGreaterThan(0);
      expect(result.totalCost).toBeGreaterThanOrEqual(0);
      expect(mockRouter.generate).toHaveBeenCalledTimes(2);
    });

    it('should handle partial failures gracefully with Promise.allSettled', async () => {
      mockRouter.generate = jest
        .fn()
        .mockResolvedValueOnce([
          {
            id: '1',
            text: 'Success query',
            persona: 'ceo',
            journeyStage: 'awareness',
            problemFocused: true,
            brandMentions: [],
            createdAt: new Date(),
          },
        ])
        .mockRejectedValueOnce(new Error('Failed to generate for CTO'));

      mockRouter.getDecision = jest.fn().mockReturnValue({
        generator: 'llm',
        confidence: 1.0,
        reasoning: 'LLM fallback',
        estimatedCost: 0.01,
      });

      const result = await processor.processPersonas(
        ['ceo', 'cto'],
        {
          businessContext: 'Enterprise software',
        },
        10
      );

      // Should continue processing despite one failure
      expect(result.queries.length).toBe(1);
      expect(result.byPersona.has('ceo')).toBe(true);
      expect(result.totalQueries).toBe(1);
    });

    it('should process personas in parallel', async () => {
      const delays: number[] = [];
      mockRouter.generate = jest.fn().mockImplementation(async () => {
        const start = Date.now();
        await new Promise((resolve) => setTimeout(resolve, 10));
        delays.push(Date.now() - start);
        return [
          {
            id: '1',
            text: 'Test query',
            persona: 'ceo',
            journeyStage: 'awareness',
            problemFocused: true,
            brandMentions: [],
            createdAt: new Date(),
          },
        ];
      });

      const start = Date.now();
      await processor.processPersonas(
        ['ceo', 'cto', 'cfo'],
        {
          businessContext: 'Enterprise software',
        },
        10
      );
      const duration = Date.now() - start;

      // Parallel processing should take ~10ms, not 30ms
      expect(duration).toBeLessThan(50); // Allow some overhead
    });

    it('should aggregate cost from all personas', async () => {
      let callCount = 0;
      mockRouter.getDecision = jest.fn().mockImplementation(() => ({
        generator: 'llm',
        confidence: 1.0,
        reasoning: 'LLM fallback',
        estimatedCost: 0.01,
      }));

      mockRouter.generate = jest.fn().mockImplementation(async () => {
        callCount++;
        return [
          {
            id: `${callCount}`,
            text: 'Test query',
            persona: 'ceo',
            journeyStage: 'awareness',
            problemFocused: true,
            brandMentions: [],
            createdAt: new Date(),
          },
        ];
      });

      const result = await processor.processPersonas(
        ['ceo', 'cto'],
        {
          businessContext: 'Enterprise software',
        },
        10
      );

      expect(result.totalCost).toBe(0.02); // 0.01 per persona
    });

    it('should group queries by persona correctly', async () => {
      mockRouter.generate = jest
        .fn()
        .mockResolvedValueOnce([
          {
            id: '1',
            text: 'CEO query',
            persona: 'ceo',
            journeyStage: 'awareness',
            problemFocused: true,
            brandMentions: [],
            createdAt: new Date(),
          },
        ])
        .mockResolvedValueOnce([
          {
            id: '2',
            text: 'CTO query',
            persona: 'cto',
            journeyStage: 'awareness',
            problemFocused: true,
            brandMentions: [],
            createdAt: new Date(),
          },
        ]);

      mockRouter.getDecision = jest.fn().mockReturnValue({
        generator: 'llm',
        confidence: 1.0,
        reasoning: 'LLM fallback',
        estimatedCost: 0.01,
      });

      const result = await processor.processPersonas(
        ['ceo', 'cto'],
        {
          businessContext: 'Enterprise software',
        },
        10
      );

      expect(result.byPersona.size).toBe(2);
      expect(result.byPersona.get('ceo')).toHaveLength(1);
      expect(result.byPersona.get('cto')).toHaveLength(1);
      expect(result.byPersona.get('ceo')?.[0].text).toBe('CEO query');
      expect(result.byPersona.get('cto')?.[0].text).toBe('CTO query');
    });

    it('should handle empty persona array', async () => {
      const result = await processor.processPersonas(
        [],
        {
          businessContext: 'Enterprise software',
        },
        10
      );

      expect(result.queries).toEqual([]);
      expect(result.byPersona.size).toBe(0);
      expect(result.totalQueries).toBe(0);
      expect(result.totalCost).toBe(0);
    });

    it('should pass context correctly to router', async () => {
      mockRouter.generate = jest.fn().mockResolvedValue([]);

      await processor.processPersonas(
        ['ceo'],
        {
          businessContext: 'Enterprise software',
          industry: 'Healthcare',
          problem: 'Data silos',
        },
        10
      );

      expect(mockRouter.generate).toHaveBeenCalledWith(
        expect.objectContaining({
          personaId: 'ceo',
          businessContext: 'Enterprise software',
          industry: 'Healthcare',
          problem: 'Data silos',
        }),
        10
      );
    });
  });

  describe('error resilience', () => {
    it('should continue processing when all personas fail', async () => {
      mockRouter.generate = jest.fn().mockRejectedValue(new Error('All failed'));

      const result = await processor.processPersonas(
        ['ceo', 'cto'],
        {
          businessContext: 'Enterprise software',
        },
        10
      );

      expect(result.queries).toEqual([]);
      expect(result.byPersona.size).toBe(0);
      expect(result.totalQueries).toBe(0);
    });

    it('should log errors but not throw', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      mockRouter.generate = jest.fn().mockRejectedValue(new Error('Generation failed'));

      await expect(
        processor.processPersonas(
          ['ceo'],
          {
            businessContext: 'Enterprise software',
          },
          10
        )
      ).resolves.not.toThrow();

      expect(consoleErrorSpy).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });
  });
});
