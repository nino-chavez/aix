/**
 * Unit Tests for Enhanced Query Generation Service (Main Orchestrator)
 * Feature 3: Enhanced Query Generation
 *
 * Tests:
 * - End-to-end query generation pipeline
 * - Cross-stage allocation
 * - Semantic expansion integration
 * - Template gap-filling (optional)
 * - Deduplication
 * - Metadata generation
 */

import { generateEnhancedQueries, generateSimpleQueries } from '@/lib/services/enhanced-query-generation-service';
import { distributeCrossStageAllocation } from '@/lib/services/query-generation/stage-variation';
import { semanticQueryExpansion } from '@/lib/services/query-generation/semantic-expansion';
import { getQueryTemplates, generateTemplateQueries } from '@/lib/services/query-generation/templates';
import { deduplicateQueries } from '@/lib/services/query-generation/deduplication';
import type { QueryGenerationInput, QueryTaxonomy } from '@/types/query-generation';

// Mock all sub-modules
jest.mock('@/lib/services/query-generation/stage-variation');
jest.mock('@/lib/services/query-generation/semantic-expansion');
jest.mock('@/lib/services/query-generation/templates');
jest.mock('@/lib/services/query-generation/deduplication');

describe('EnhancedQueryGenerationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateEnhancedQueries', () => {
    const baseInput: QueryGenerationInput = {
      organizationId: 'org-123',
      domain: 'example.com',
      keyphrases: ['solar panels', 'renewable energy'],
      taxonomy: {
        funnel: 'consideration',
        intent: 'compare_options',
      },
      targetCount: 80,
      queriesPerKeyphrase: 5,
      crossStageRatio: 0.2,
      useTemplateGapFilling: false,
    };

    it('should generate queries using semantic-first approach', async () => {
      // Mock allocation
      const mockAllocation = new Map([
        [
          'consideration/compare_options',
          { taxonomy: { funnel: 'consideration' as const, intent: 'compare_options' as const }, count: 64 },
        ],
        [
          'awareness/compare_options',
          { taxonomy: { funnel: 'awareness' as const, intent: 'compare_options' as const }, count: 8 },
        ],
        [
          'evaluation/compare_options',
          { taxonomy: { funnel: 'evaluation' as const, intent: 'compare_options' as const }, count: 8 },
        ],
      ]);
      (distributeCrossStageAllocation as jest.Mock).mockReturnValueOnce(mockAllocation);

      // Mock semantic expansion
      (semanticQueryExpansion as jest.Mock)
        .mockResolvedValueOnce(['query 1', 'query 2', 'query 3'])
        .mockResolvedValueOnce(['query 4', 'query 5'])
        .mockResolvedValueOnce(['query 6', 'query 7']);

      // Mock deduplication (no duplicates)
      (deduplicateQueries as jest.Mock).mockResolvedValueOnce([
        'query 1',
        'query 2',
        'query 3',
        'query 4',
        'query 5',
        'query 6',
        'query 7',
      ]);

      const result = await generateEnhancedQueries(baseInput);

      expect(result.queries).toHaveLength(7);
      expect(result.metadata.semanticCount).toBe(7);
      expect(result.metadata.templateCount).toBe(0);
      expect(semanticQueryExpansion).toHaveBeenCalledTimes(3); // Once per stage
    });

    it('should use template gap-filling when enabled and semantic falls short', async () => {
      const mockAllocation = new Map([
        [
          'consideration/compare_options',
          { taxonomy: { funnel: 'consideration' as const, intent: 'compare_options' as const }, count: 10 },
        ],
      ]);
      (distributeCrossStageAllocation as jest.Mock).mockReturnValueOnce(mockAllocation);

      // Semantic only generates 5 queries (need 10)
      (semanticQueryExpansion as jest.Mock).mockResolvedValueOnce(['query 1', 'query 2', 'query 3', 'query 4', 'query 5']);

      // Mock template generation
      (getQueryTemplates as jest.Mock).mockReturnValueOnce(['template {term}']);
      (generateTemplateQueries as jest.Mock).mockReturnValueOnce([
        'template solar panels',
        'template renewable energy',
        'template query 3',
        'template query 4',
        'template query 5',
      ]);

      (deduplicateQueries as jest.Mock).mockResolvedValueOnce([
        'query 1',
        'query 2',
        'query 3',
        'query 4',
        'query 5',
        'template solar panels',
        'template renewable energy',
        'template query 3',
        'template query 4',
        'template query 5',
      ]);

      const result = await generateEnhancedQueries({
        ...baseInput,
        targetCount: 10,
        useTemplateGapFilling: true,
      });

      expect(result.metadata.semanticCount).toBe(5);
      expect(result.metadata.templateCount).toBe(5);
      expect(getQueryTemplates).toHaveBeenCalledWith('consideration', 'compare_options');
    });

    it('should not use templates when semantic generation meets target', async () => {
      const mockAllocation = new Map([
        [
          'consideration/compare_options',
          { taxonomy: { funnel: 'consideration' as const, intent: 'compare_options' as const }, count: 10 },
        ],
      ]);
      (distributeCrossStageAllocation as jest.Mock).mockReturnValueOnce(mockAllocation);

      // Semantic generates all 10 needed
      (semanticQueryExpansion as jest.Mock).mockResolvedValueOnce(
        Array.from({ length: 10 }, (_, i) => `query ${i + 1}`)
      );

      (deduplicateQueries as jest.Mock).mockResolvedValueOnce(
        Array.from({ length: 10 }, (_, i) => `query ${i + 1}`)
      );

      const result = await generateEnhancedQueries({
        ...baseInput,
        targetCount: 10,
        useTemplateGapFilling: true,
      });

      expect(result.metadata.semanticCount).toBe(10);
      expect(result.metadata.templateCount).toBe(0);
      expect(getQueryTemplates).not.toHaveBeenCalled();
    });

    it('should deduplicate queries before returning', async () => {
      const mockAllocation = new Map([
        [
          'consideration/compare_options',
          { taxonomy: { funnel: 'consideration' as const, intent: 'compare_options' as const }, count: 10 },
        ],
      ]);
      (distributeCrossStageAllocation as jest.Mock).mockReturnValueOnce(mockAllocation);

      (semanticQueryExpansion as jest.Mock).mockResolvedValueOnce([
        'query 1',
        'query 2',
        'query 3',
        'query 1', // Duplicate
      ]);

      // Deduplication removes 1 duplicate
      (deduplicateQueries as jest.Mock).mockResolvedValueOnce(['query 1', 'query 2', 'query 3']);

      const result = await generateEnhancedQueries({ ...baseInput, targetCount: 10 });

      expect(deduplicateQueries).toHaveBeenCalledWith(
        ['query 1', 'query 2', 'query 3', 'query 1'],
        0.92
      );
      expect(result.queries).toHaveLength(3);
      expect(result.metadata.deduplicatedCount).toBe(1);
    });

    it('should trim to target count if deduplication leaves excess', async () => {
      const mockAllocation = new Map([
        [
          'consideration/compare_options',
          { taxonomy: { funnel: 'consideration' as const, intent: 'compare_options' as const }, count: 10 },
        ],
      ]);
      (distributeCrossStageAllocation as jest.Mock).mockReturnValueOnce(mockAllocation);

      (semanticQueryExpansion as jest.Mock).mockResolvedValueOnce(
        Array.from({ length: 100 }, (_, i) => `query ${i + 1}`)
      );

      (deduplicateQueries as jest.Mock).mockResolvedValueOnce(
        Array.from({ length: 100 }, (_, i) => `query ${i + 1}`)
      );

      const result = await generateEnhancedQueries({ ...baseInput, targetCount: 10 });

      expect(result.queries).toHaveLength(10);
      expect(result.metadata.actualCount).toBe(10);
    });

    it('should calculate stage allocation correctly', async () => {
      const mockAllocation = new Map([
        [
          'consideration/compare_options',
          { taxonomy: { funnel: 'consideration' as const, intent: 'compare_options' as const }, count: 64 },
        ],
        [
          'awareness/compare_options',
          { taxonomy: { funnel: 'awareness' as const, intent: 'compare_options' as const }, count: 8 },
        ],
      ]);
      (distributeCrossStageAllocation as jest.Mock).mockReturnValueOnce(mockAllocation);

      (semanticQueryExpansion as jest.Mock)
        .mockResolvedValueOnce(Array.from({ length: 64 }, () => 'consideration query'))
        .mockResolvedValueOnce(Array.from({ length: 8 }, () => 'awareness query'));

      (deduplicateQueries as jest.Mock).mockImplementationOnce((queries) =>
        Promise.resolve(queries)
      );

      const result = await generateEnhancedQueries({ ...baseInput, targetCount: 72 });

      expect(result.metadata.primaryStageCount).toBe(64);
      expect(result.metadata.adjacentStageCount).toBe(8);
      expect(result.stageAllocation['consideration/compare_options']).toBe(64);
      expect(result.stageAllocation['awareness/compare_options']).toBe(8);
    });

    it('should include generation metadata', async () => {
      const mockAllocation = new Map([
        [
          'consideration/compare_options',
          { taxonomy: { funnel: 'consideration' as const, intent: 'compare_options' as const }, count: 10 },
        ],
      ]);
      (distributeCrossStageAllocation as jest.Mock).mockReturnValueOnce(mockAllocation);

      (semanticQueryExpansion as jest.Mock).mockResolvedValueOnce(['query 1', 'query 2']);

      (deduplicateQueries as jest.Mock).mockResolvedValueOnce(['query 1', 'query 2']);

      const result = await generateEnhancedQueries({ ...baseInput, targetCount: 10 });

      expect(result.metadata).toBeDefined();
      expect(result.metadata.totalGenerated).toBe(2);
      expect(result.metadata.semanticCount).toBe(2);
      expect(result.metadata.templateCount).toBe(0);
      expect(result.metadata.targetCount).toBe(10);
      expect(result.metadata.actualCount).toBe(2);
      expect(result.metadata.generationTime).toBeGreaterThan(0);
    });

    it('should use custom cross-stage ratio', async () => {
      const mockAllocation = new Map([
        [
          'consideration/compare_options',
          { taxonomy: { funnel: 'consideration' as const, intent: 'compare_options' as const }, count: 70 },
        ],
        [
          'awareness/compare_options',
          { taxonomy: { funnel: 'awareness' as const, intent: 'compare_options' as const }, count: 15 },
        ],
        [
          'evaluation/compare_options',
          { taxonomy: { funnel: 'evaluation' as const, intent: 'compare_options' as const }, count: 15 },
        ],
      ]);
      (distributeCrossStageAllocation as jest.Mock).mockReturnValueOnce(mockAllocation);

      (semanticQueryExpansion as jest.Mock)
        .mockResolvedValueOnce(['q1'])
        .mockResolvedValueOnce(['q2'])
        .mockResolvedValueOnce(['q3']);

      (deduplicateQueries as jest.Mock).mockResolvedValueOnce(['q1', 'q2', 'q3']);

      await generateEnhancedQueries({
        ...baseInput,
        targetCount: 100,
        crossStageRatio: 0.3, // 30% cross-stage
      });

      expect(distributeCrossStageAllocation).toHaveBeenCalledWith(
        'consideration',
        'compare_options',
        100,
        0.3
      );
    });

    it('should preserve query source metadata', async () => {
      const mockAllocation = new Map([
        [
          'consideration/compare_options',
          { taxonomy: { funnel: 'consideration' as const, intent: 'compare_options' as const }, count: 10 },
        ],
      ]);
      (distributeCrossStageAllocation as jest.Mock).mockReturnValueOnce(mockAllocation);

      (semanticQueryExpansion as jest.Mock).mockResolvedValueOnce(['semantic query']);

      (getQueryTemplates as jest.Mock).mockReturnValueOnce(['template']);
      (generateTemplateQueries as jest.Mock).mockReturnValueOnce(['template query']);

      (deduplicateQueries as jest.Mock).mockImplementationOnce((queries) =>
        Promise.resolve(queries)
      );

      const result = await generateEnhancedQueries({
        ...baseInput,
        targetCount: 10,
        useTemplateGapFilling: true,
      });

      const semanticQuery = result.queries.find((q) => q.text === 'semantic query');
      const templateQuery = result.queries.find((q) => q.text === 'template query');

      expect(semanticQuery?.source).toBe('semantic');
      expect(templateQuery?.source).toBe('template');
    });

    it('should preserve taxonomy metadata', async () => {
      const mockAllocation = new Map([
        [
          'consideration/compare_options',
          { taxonomy: { funnel: 'consideration' as const, intent: 'compare_options' as const }, count: 5 },
        ],
        [
          'awareness/compare_options',
          { taxonomy: { funnel: 'awareness' as const, intent: 'compare_options' as const }, count: 5 },
        ],
      ]);
      (distributeCrossStageAllocation as jest.Mock).mockReturnValueOnce(mockAllocation);

      (semanticQueryExpansion as jest.Mock)
        .mockResolvedValueOnce(['consideration query'])
        .mockResolvedValueOnce(['awareness query']);

      (deduplicateQueries as jest.Mock).mockImplementationOnce((queries) =>
        Promise.resolve(queries)
      );

      const result = await generateEnhancedQueries({ ...baseInput, targetCount: 10 });

      const considerationQuery = result.queries.find((q) => q.text === 'consideration query');
      const awarenessQuery = result.queries.find((q) => q.text === 'awareness query');

      expect(considerationQuery?.taxonomy.funnel).toBe('consideration');
      expect(awarenessQuery?.taxonomy.funnel).toBe('awareness');
      expect(considerationQuery?.taxonomy.intent).toBe('compare_options');
      expect(awarenessQuery?.taxonomy.intent).toBe('compare_options');
    });
  });

  describe('generateSimpleQueries', () => {
    const taxonomy: QueryTaxonomy = {
      funnel: 'awareness',
      intent: 'learn_concept',
    };

    it('should generate queries without cross-stage variation', async () => {
      const mockAllocation = new Map([
        [
          'awareness/learn_concept',
          { taxonomy: { funnel: 'awareness' as const, intent: 'learn_concept' as const }, count: 50 },
        ],
      ]);
      (distributeCrossStageAllocation as jest.Mock).mockReturnValueOnce(mockAllocation);

      (semanticQueryExpansion as jest.Mock).mockResolvedValueOnce(
        Array.from({ length: 50 }, (_, i) => `query ${i + 1}`)
      );

      (deduplicateQueries as jest.Mock).mockImplementationOnce((queries) =>
        Promise.resolve(queries)
      );

      const result = await generateSimpleQueries(['keyphrase 1'], taxonomy, 50);

      expect(distributeCrossStageAllocation).toHaveBeenCalledWith(
        'awareness',
        'learn_concept',
        50,
        0 // No cross-stage variation
      );
      expect(result).toHaveLength(50);
    });

    it('should return query text only (not objects)', async () => {
      const mockAllocation = new Map([
        [
          'awareness/learn_concept',
          { taxonomy: { funnel: 'awareness' as const, intent: 'learn_concept' as const }, count: 10 },
        ],
      ]);
      (distributeCrossStageAllocation as jest.Mock).mockReturnValueOnce(mockAllocation);

      (semanticQueryExpansion as jest.Mock).mockResolvedValueOnce(['query 1', 'query 2']);

      (deduplicateQueries as jest.Mock).mockImplementationOnce((queries) =>
        Promise.resolve(queries)
      );

      const result = await generateSimpleQueries(['keyphrase 1'], taxonomy, 10);

      expect(result).toEqual(['query 1', 'query 2']);
      expect(typeof result[0]).toBe('string');
    });

    it('should disable template gap-filling', async () => {
      const mockAllocation = new Map([
        [
          'awareness/learn_concept',
          { taxonomy: { funnel: 'awareness' as const, intent: 'learn_concept' as const }, count: 10 },
        ],
      ]);
      (distributeCrossStageAllocation as jest.Mock).mockReturnValueOnce(mockAllocation);

      (semanticQueryExpansion as jest.Mock).mockResolvedValueOnce(['query 1']);

      (deduplicateQueries as jest.Mock).mockImplementationOnce((queries) =>
        Promise.resolve(queries)
      );

      await generateSimpleQueries(['keyphrase 1'], taxonomy, 10);

      expect(getQueryTemplates).not.toHaveBeenCalled();
    });
  });
});
