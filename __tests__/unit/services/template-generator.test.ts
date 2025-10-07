/**
 * Tests for TemplateGenerator
 */

import { TemplateGenerator } from '@/lib/services/template-generator';
import type { TemplateGeneratorContext } from '@/lib/services/template-generator';

describe('TemplateGenerator', () => {
  let generator: TemplateGenerator;

  beforeEach(() => {
    generator = new TemplateGenerator();
  });

  describe('generate', () => {
    it('should generate queries for valid persona with sufficient context', () => {
      const context: TemplateGeneratorContext = {
        industry: 'Healthcare',
        problem: 'Data silos',
        challenge: 'Integration complexity',
        department: 'IT',
        metric: 'time-to-insight',
        goal: 'Reduce analytics latency',
      };

      const queries = generator.generate('ceo', context, 10);

      expect(queries.length).toBeGreaterThan(0);
      expect(queries.length).toBeLessThanOrEqual(10);

      // Verify query structure
      queries.forEach((query) => {
        expect(query).toHaveProperty('id');
        expect(query).toHaveProperty('text');
        expect(query).toHaveProperty('persona');
        expect(query).toHaveProperty('journeyStage');
        expect(query).toHaveProperty('problemFocused');
        expect(query).toHaveProperty('brandMentions');
        expect(query).toHaveProperty('createdAt');

        expect(query.persona).toBe('ceo');
        expect(query.problemFocused).toBe(true);
        expect(query.brandMentions).toEqual([]);
        expect(query.text.length).toBeGreaterThan(0);
      });
    });

    it('should throw error for invalid persona', () => {
      const context: TemplateGeneratorContext = {
        industry: 'Healthcare',
        problem: 'Data silos',
      };

      expect(() => generator.generate('invalid-persona', context, 10)).toThrow(
        /Persona not found/
      );
    });

    it('should include available persona IDs in error message', () => {
      const context: TemplateGeneratorContext = {
        industry: 'Healthcare',
      };

      try {
        generator.generate('invalid-persona', context, 10);
      } catch (error) {
        expect((error as Error).message).toContain('Available personas include');
        expect((error as Error).message).toContain('ceo');
      }
    });

    it('should return empty array when no templates have all required variables', () => {
      const context: TemplateGeneratorContext = {
        // Minimal context that won't satisfy most templates
      };

      const queries = generator.generate('ceo', context, 10);

      expect(queries).toEqual([]);
    });

    it('should respect count parameter', () => {
      const context: TemplateGeneratorContext = {
        industry: 'Healthcare',
        problem: 'Data silos',
        challenge: 'Integration',
        department: 'IT',
        metric: 'time-to-insight',
        goal: 'Reduce latency',
      };

      const queries5 = generator.generate('ceo', context, 5);
      const queries20 = generator.generate('ceo', context, 20);

      expect(queries5.length).toBeLessThanOrEqual(5);
      expect(queries20.length).toBeLessThanOrEqual(20);
    });

    it('should use randomization when generating queries', () => {
      const context: TemplateGeneratorContext = {
        industry: 'Healthcare',
        problem: 'Data silos',
        challenge: 'Integration',
        department: 'IT',
        metric: 'time-to-insight',
        goal: 'Reduce latency',
      };

      // Generate multiple times and collect all unique queries
      const allQueries = new Set<string>();
      for (let i = 0; i < 10; i++) {
        const queries = generator.generate('ceo', context, 3);
        queries.forEach(q => allQueries.add(q.text));
      }

      // Should generate multiple unique queries over time (shuffle effect)
      // With 10 iterations of 3 queries, we should see at least 5 unique queries
      expect(allQueries.size).toBeGreaterThanOrEqual(5);
    });
  });

  describe('canGenerate', () => {
    it('should return true when minimum required templates are satisfied', () => {
      const context: TemplateGeneratorContext = {
        industry: 'Healthcare',
        problem: 'Data silos',
        challenge: 'Integration',
        department: 'IT',
        metric: 'time-to-insight',
        goal: 'Reduce latency',
      };

      const canGenerate = generator.canGenerate('ceo', context);

      expect(canGenerate).toBe(true);
    });

    it('should return false when insufficient templates are satisfied', () => {
      const context: TemplateGeneratorContext = {
        // Minimal context
      };

      const canGenerate = generator.canGenerate('ceo', context);

      expect(canGenerate).toBe(false);
    });

    it('should return false for invalid persona', () => {
      const context: TemplateGeneratorContext = {
        industry: 'Healthcare',
        problem: 'Data silos',
      };

      const canGenerate = generator.canGenerate('invalid-persona', context);

      expect(canGenerate).toBe(false);
    });
  });

  describe('getCoverage', () => {
    it('should return coverage ratio between 0 and 1', () => {
      const context: TemplateGeneratorContext = {
        industry: 'Healthcare',
        problem: 'Data silos',
        challenge: 'Integration',
      };

      const coverage = generator.getCoverage('ceo', context);

      expect(coverage).toBeGreaterThanOrEqual(0);
      expect(coverage).toBeLessThanOrEqual(1);
    });

    it('should return higher coverage with more context variables', () => {
      const minimalContext: TemplateGeneratorContext = {
        industry: 'Healthcare',
      };

      const completeContext: TemplateGeneratorContext = {
        industry: 'Healthcare',
        problem: 'Data silos',
        challenge: 'Integration',
        department: 'IT',
        metric: 'time-to-insight',
        goal: 'Reduce latency',
      };

      const minimalCoverage = generator.getCoverage('ceo', minimalContext);
      const completeCoverage = generator.getCoverage('ceo', completeContext);

      expect(completeCoverage).toBeGreaterThanOrEqual(minimalCoverage);
    });

    it('should return 0 for invalid persona', () => {
      const context: TemplateGeneratorContext = {
        industry: 'Healthcare',
      };

      const coverage = generator.getCoverage('invalid-persona', context);

      expect(coverage).toBe(0);
    });
  });

  describe('template variable substitution', () => {
    it('should substitute all provided variables in templates', () => {
      const context: TemplateGeneratorContext = {
        industry: 'Healthcare',
        problem: 'Data silos',
        challenge: 'Integration complexity',
        department: 'IT',
        metric: 'time-to-insight',
        goal: 'Reduce analytics latency',
      };

      const queries = generator.generate('ceo', context, 10);

      queries.forEach((query) => {
        // Should not contain template variable syntax
        expect(query.text).not.toContain('{{');
        expect(query.text).not.toContain('}}');

        // Should contain at least one of the provided values
        const containsValue =
          query.text.includes('Healthcare') ||
          query.text.includes('Data silos') ||
          query.text.includes('Integration complexity') ||
          query.text.includes('IT') ||
          query.text.includes('time-to-insight') ||
          query.text.includes('Reduce analytics latency');

        expect(containsValue).toBe(true);
      });
    });
  });
});
