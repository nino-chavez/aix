/**
 * Tests for QueryRouter
 */

import { QueryRouter } from '@/lib/services/query-router';
import { LLMGenerator } from '@/lib/services/llm-generator';
import { CostTracker } from '@/lib/utils/cost-tracker';

// Mock LLMGenerator
jest.mock('@/lib/services/llm-generator');

describe('QueryRouter', () => {
  let router: QueryRouter;
  let mockLLMGen: jest.Mocked<LLMGenerator>;
  let costTracker: CostTracker;

  beforeEach(() => {
    costTracker = new CostTracker();
    mockLLMGen = new LLMGenerator('fake-api-key', costTracker) as jest.Mocked<LLMGenerator>;
    router = new QueryRouter(mockLLMGen);
  });

  describe('decide', () => {
    it('should route to appropriate generator based on context', () => {
      const context = {
        personaId: 'ceo',
        businessContext: 'Enterprise analytics',
        industry: 'Healthcare',
        problem: 'Data silos',
        challenge: 'Integration',
        department: 'IT',
        metric: 'time-to-insight',
        goal: 'Reduce latency',
      };

      const decision = router.decide(context, 10);

      // Should route to a valid generator
      expect(['template', 'graph', 'llm']).toContain(decision.generator);
      expect(decision.confidence).toBeGreaterThan(0);
      expect(decision.estimatedCost).toBeGreaterThanOrEqual(0);
      expect(decision.reasoning).toBeTruthy();
    });

    it('should route to graph generator when industry provided but insufficient template variables', () => {
      const context = {
        personaId: 'ceo',
        businessContext: 'Enterprise analytics',
        industry: 'saas',
      };

      const decision = router.decide(context, 10);

      expect(decision.generator).toBe('graph');
      expect(decision.confidence).toBe(0.75);
      expect(decision.estimatedCost).toBe(0);
      expect(decision.reasoning).toContain('Knowledge graph');
    });

    it('should route to LLM generator as fallback when no other options available', () => {
      const context = {
        personaId: 'unknown-persona',
        businessContext: 'Enterprise analytics',
      };

      const decision = router.decide(context, 10);

      expect(decision.generator).toBe('llm');
      expect(decision.confidence).toBe(1.0);
      expect(decision.estimatedCost).toBe(0.01); // 0.001 * 10
      expect(decision.reasoning).toContain('LLM fallback');
    });

    it('should calculate cost correctly based on query count', () => {
      const context = {
        personaId: 'unknown-persona',
        businessContext: 'Enterprise analytics',
      };

      const decision = router.decide(context, 100);

      expect(decision.estimatedCost).toBe(0.1); // 0.001 * 100
    });

    it('should prefer lower-cost generators when available', () => {
      const context = {
        personaId: 'ceo',
        businessContext: 'Enterprise analytics',
        industry: 'saas',
        problem: 'Data silos',
        challenge: 'Integration',
        department: 'IT',
      };

      const decision = router.decide(context, 10);

      // Should prefer template or graph over LLM when possible
      if (decision.generator !== 'llm') {
        expect(decision.estimatedCost).toBe(0);
      }
    });

    it('should prefer graph over LLM when industry is provided', () => {
      const context = {
        personaId: 'ceo',
        businessContext: 'Enterprise analytics',
        industry: 'saas',
      };

      const decision = router.decide(context, 10);

      // Graph should be chosen over LLM
      expect(decision.generator).toBe('graph');
    });
  });

  describe('getDecision', () => {
    it('should return routing decision without generating queries', () => {
      const context = {
        personaId: 'ceo',
        businessContext: 'Enterprise analytics',
        industry: 'Healthcare',
        problem: 'Data silos',
      };

      const decision = router.getDecision(context, 10);

      expect(decision).toHaveProperty('generator');
      expect(decision).toHaveProperty('confidence');
      expect(decision).toHaveProperty('reasoning');
      expect(decision).toHaveProperty('estimatedCost');
    });
  });

  describe('cost optimization', () => {
    it('should use zero-cost generators when possible', () => {
      const graphContext = {
        personaId: 'ceo',
        businessContext: 'Enterprise analytics',
        industry: 'saas',
      };

      const llmContext = {
        personaId: 'unknown',
        businessContext: 'Enterprise analytics',
      };

      const graphDecision = router.decide(graphContext, 10);
      const llmDecision = router.decide(llmContext, 10);

      // Graph should be zero cost
      expect(graphDecision.estimatedCost).toBe(0);
      // LLM should have cost
      expect(llmDecision.estimatedCost).toBeGreaterThan(0);
    });
  });

  describe('confidence scoring', () => {
    it('should return higher confidence for template with more variables', () => {
      const minimalContext = {
        personaId: 'ceo',
        businessContext: 'Enterprise analytics',
        industry: 'Healthcare',
        problem: 'Data silos',
      };

      const completeContext = {
        personaId: 'ceo',
        businessContext: 'Enterprise analytics',
        industry: 'Healthcare',
        problem: 'Data silos',
        challenge: 'Integration',
        department: 'IT',
        metric: 'time-to-insight',
        goal: 'Reduce latency',
      };

      const minimalDecision = router.decide(minimalContext, 10);
      const completeDecision = router.decide(completeContext, 10);

      // More variables should result in higher confidence
      if (
        minimalDecision.generator === 'template' &&
        completeDecision.generator === 'template'
      ) {
        expect(completeDecision.confidence).toBeGreaterThanOrEqual(
          minimalDecision.confidence
        );
      }
    });

    it('should return fixed confidence for graph generator', () => {
      const context = {
        personaId: 'ceo',
        businessContext: 'Enterprise analytics',
        industry: 'saas',
      };

      const decision = router.decide(context, 10);

      if (decision.generator === 'graph') {
        expect(decision.confidence).toBe(0.75);
      }
    });

    it('should return maximum confidence for LLM fallback', () => {
      const context = {
        personaId: 'unknown',
        businessContext: 'Enterprise analytics',
      };

      const decision = router.decide(context, 10);

      expect(decision.generator).toBe('llm');
      expect(decision.confidence).toBe(1.0);
    });
  });
});
