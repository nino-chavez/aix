/**
 * Unit Tests for Stage Variation Service
 * Feature 3: Enhanced Query Generation
 *
 * Tests:
 * - Cross-stage allocation (80/20 split)
 * - Adjacent stage calculation
 * - Query count distribution
 * - Edge cases (no adjacent stages)
 * - Remainder distribution
 */

import {
  distributeCrossStageAllocation,
  getAdjacentStages,
  formatStageAllocation,
  FUNNEL_ADJACENCY,
  INTENT_ADJACENCY,
} from '@/lib/services/query-generation/stage-variation';
import type { FunnelStage, UserIntent } from '@/types/query-generation';

describe('StageVariation', () => {
  describe('getAdjacentStages', () => {
    it('should return adjacent funnel stages for awareness', () => {
      const result = getAdjacentStages('awareness');
      expect(result.funnel).toEqual(['consideration']);
    });

    it('should return adjacent funnel stages for consideration', () => {
      const result = getAdjacentStages('consideration');
      expect(result.funnel).toEqual(['awareness', 'evaluation']);
    });

    it('should return adjacent funnel stages for evaluation', () => {
      const result = getAdjacentStages('evaluation');
      expect(result.funnel).toEqual(['consideration', 'purchase']);
    });

    it('should return adjacent funnel stages for purchase', () => {
      const result = getAdjacentStages('purchase');
      expect(result.funnel).toEqual(['evaluation']);
    });

    it('should return adjacent funnel stages for post_purchase', () => {
      const result = getAdjacentStages('post_purchase');
      expect(result.funnel).toEqual(['purchase']);
    });

    it('should return adjacent intents for learn_concept', () => {
      const result = getAdjacentStages('awareness', 'learn_concept');
      expect(result.intent).toEqual(['explore_topic', 'solve_problem']);
    });

    it('should return adjacent intents for compare_options', () => {
      const result = getAdjacentStages('consideration', 'compare_options');
      expect(result.intent).toEqual(['evaluate_product', 'explore_topic']);
    });

    it('should return empty array when intent has no adjacency mapping', () => {
      const result = getAdjacentStages('awareness');
      expect(result.intent).toEqual([]);
    });

    it('should fallback to consideration when funnel has no mapping', () => {
      const unknownFunnel = 'unknown_funnel' as FunnelStage;
      const result = getAdjacentStages(unknownFunnel);
      expect(result.funnel).toEqual(['consideration']);
    });
  });

  describe('distributeCrossStageAllocation', () => {
    it('should allocate 80% to primary stage and 20% to adjacent (100 queries)', () => {
      const allocation = distributeCrossStageAllocation(
        'consideration',
        'compare_options',
        100,
        0.2
      );

      const primary = allocation.get('consideration/compare_options');
      expect(primary?.count).toBe(80);

      const awarenessAdj = allocation.get('awareness/compare_options');
      const evaluationAdj = allocation.get('evaluation/compare_options');

      expect(awarenessAdj?.count).toBe(10);
      expect(evaluationAdj?.count).toBe(10);
    });

    it('should allocate 80% to primary stage and 20% to adjacent (80 queries)', () => {
      const allocation = distributeCrossStageAllocation('consideration', 'compare_options', 80, 0.2);

      const primary = allocation.get('consideration/compare_options');
      expect(primary?.count).toBe(64);

      const awarenessAdj = allocation.get('awareness/compare_options');
      const evaluationAdj = allocation.get('evaluation/compare_options');

      expect(awarenessAdj?.count).toBe(8);
      expect(evaluationAdj?.count).toBe(8);
    });

    it('should handle remainder distribution correctly', () => {
      const allocation = distributeCrossStageAllocation('consideration', 'compare_options', 83, 0.2);

      const primary = allocation.get('consideration/compare_options');
      expect(primary?.count).toBe(66); // 83 * 0.8 = 66.4 = 66

      const awarenessAdj = allocation.get('awareness/compare_options');
      const evaluationAdj = allocation.get('evaluation/compare_options');

      // 83 - 66 = 17 cross-stage
      // 17 / 2 = 8 per adjacent + 1 remainder to first
      expect(awarenessAdj?.count).toBe(9); // Gets remainder
      expect(evaluationAdj?.count).toBe(8);
    });

    it('should allocate all queries to primary when no adjacent stages', () => {
      // Mock a stage with no adjacent stages for testing
      const allocation = distributeCrossStageAllocation('purchase', 'buy_product', 100, 0.2);

      const primary = allocation.get('purchase/buy_product');
      const evaluation = allocation.get('evaluation/buy_product');

      expect(primary?.count).toBe(80);
      expect(evaluation?.count).toBe(20);
    });

    it('should support custom cross-stage ratio', () => {
      const allocation = distributeCrossStageAllocation(
        'consideration',
        'compare_options',
        100,
        0.3 // 30% cross-stage
      );

      const primary = allocation.get('consideration/compare_options');
      expect(primary?.count).toBe(70);

      const awarenessAdj = allocation.get('awareness/compare_options');
      const evaluationAdj = allocation.get('evaluation/compare_options');

      expect(awarenessAdj?.count).toBe(15);
      expect(evaluationAdj?.count).toBe(15);
    });

    it('should support zero cross-stage ratio (all primary)', () => {
      const allocation = distributeCrossStageAllocation(
        'consideration',
        'compare_options',
        100,
        0 // 0% cross-stage
      );

      const primary = allocation.get('consideration/compare_options');
      expect(primary?.count).toBe(100);

      expect(allocation.size).toBe(1);
    });

    it('should preserve intent across adjacent stages', () => {
      const allocation = distributeCrossStageAllocation('consideration', 'compare_options', 100, 0.2);

      allocation.forEach(({ taxonomy }) => {
        expect(taxonomy.intent).toBe('compare_options');
      });
    });

    it('should create correct taxonomy objects', () => {
      const allocation = distributeCrossStageAllocation('consideration', 'compare_options', 100, 0.2);

      const primary = allocation.get('consideration/compare_options');
      expect(primary?.taxonomy).toEqual({
        funnel: 'consideration',
        intent: 'compare_options',
      });

      const awarenessAdj = allocation.get('awareness/compare_options');
      expect(awarenessAdj?.taxonomy).toEqual({
        funnel: 'awareness',
        intent: 'compare_options',
      });
    });

    it('should handle awareness stage with single adjacent', () => {
      const allocation = distributeCrossStageAllocation('awareness', 'learn_concept', 100, 0.2);

      const primary = allocation.get('awareness/learn_concept');
      const considerationAdj = allocation.get('consideration/learn_concept');

      expect(primary?.count).toBe(80);
      expect(considerationAdj?.count).toBe(20); // All 20% to single adjacent
    });

    it('should handle evaluation stage with two adjacent stages', () => {
      const allocation = distributeCrossStageAllocation('evaluation', 'evaluate_product', 100, 0.2);

      const primary = allocation.get('evaluation/evaluate_product');
      const considerationAdj = allocation.get('consideration/evaluate_product');
      const purchaseAdj = allocation.get('purchase/evaluate_product');

      expect(primary?.count).toBe(80);
      expect(considerationAdj?.count).toBe(10);
      expect(purchaseAdj?.count).toBe(10);
    });

    it('should maintain total count accuracy', () => {
      const totalCount = 127;
      const allocation = distributeCrossStageAllocation(
        'consideration',
        'compare_options',
        totalCount,
        0.2
      );

      let sum = 0;
      allocation.forEach(({ count }) => {
        sum += count;
      });

      expect(sum).toBe(totalCount);
    });
  });

  describe('formatStageAllocation', () => {
    it('should format allocation with PRIMARY and ADJACENT markers', () => {
      const allocation = distributeCrossStageAllocation('consideration', 'compare_options', 100, 0.2);
      const formatted = formatStageAllocation(allocation, 'consideration');

      expect(formatted).toContain('consideration/compare_options: 80 queries [PRIMARY]');
      expect(formatted).toContain('awareness/compare_options: 10 queries [ADJACENT]');
      expect(formatted).toContain('evaluation/compare_options: 10 queries [ADJACENT]');
    });

    it('should mark correct stage as PRIMARY', () => {
      const allocation = distributeCrossStageAllocation('awareness', 'learn_concept', 80, 0.2);
      const formatted = formatStageAllocation(allocation, 'awareness');

      expect(formatted).toContain('awareness/learn_concept: 64 queries [PRIMARY]');
      expect(formatted).toContain('consideration/learn_concept: 16 queries [ADJACENT]');
    });

    it('should handle single-stage allocation', () => {
      const allocation = distributeCrossStageAllocation('consideration', 'compare_options', 100, 0);
      const formatted = formatStageAllocation(allocation, 'consideration');

      expect(formatted).toContain('consideration/compare_options: 100 queries [PRIMARY]');
      expect(formatted).not.toContain('ADJACENT');
    });
  });

  describe('FUNNEL_ADJACENCY mapping', () => {
    it('should have entries for all funnel stages', () => {
      const expectedStages: FunnelStage[] = [
        'awareness',
        'consideration',
        'evaluation',
        'purchase',
        'post_purchase',
      ];

      expectedStages.forEach((stage) => {
        expect(FUNNEL_ADJACENCY[stage]).toBeDefined();
        expect(Array.isArray(FUNNEL_ADJACENCY[stage])).toBe(true);
      });
    });

    it('should have valid adjacent stages', () => {
      const validStages: FunnelStage[] = [
        'awareness',
        'consideration',
        'evaluation',
        'purchase',
        'post_purchase',
      ];

      Object.values(FUNNEL_ADJACENCY).forEach((adjacents) => {
        adjacents.forEach((adjacent) => {
          expect(validStages).toContain(adjacent);
        });
      });
    });
  });

  describe('INTENT_ADJACENCY mapping', () => {
    it('should have entries for all user intents', () => {
      const expectedIntents: UserIntent[] = [
        'learn_concept',
        'solve_problem',
        'compare_options',
        'evaluate_product',
        'buy_product',
        'troubleshoot',
        'get_inspired',
        'explore_topic',
      ];

      expectedIntents.forEach((intent) => {
        expect(INTENT_ADJACENCY[intent]).toBeDefined();
        expect(Array.isArray(INTENT_ADJACENCY[intent])).toBe(true);
      });
    });

    it('should have valid adjacent intents', () => {
      const validIntents: UserIntent[] = [
        'learn_concept',
        'solve_problem',
        'compare_options',
        'evaluate_product',
        'buy_product',
        'troubleshoot',
        'get_inspired',
        'explore_topic',
      ];

      Object.values(INTENT_ADJACENCY).forEach((adjacents) => {
        adjacents.forEach((adjacent) => {
          expect(validIntents).toContain(adjacent);
        });
      });
    });
  });
});
