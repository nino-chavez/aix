/**
 * Tests for Zod validation schemas
 */

import {
  QueryGenerationRequestSchema,
  formatValidationErrors,
} from '@/lib/services/validation-schemas';
import { ZodError } from 'zod';

describe('QueryGenerationRequestSchema', () => {
  describe('valid inputs', () => {
    it('should validate a minimal valid request', () => {
      const request = {
        personaIds: ['ceo'],
        businessContext: 'Enterprise software for analytics',
      };

      const result = QueryGenerationRequestSchema.parse(request);
      expect(result.personaIds).toEqual(['ceo']);
      expect(result.businessContext).toBe('Enterprise software for analytics');
      expect(result.queriesPerPersona).toBeUndefined(); // defaults handled by service
      expect(result.deduplicate).toBeUndefined(); // defaults handled by service
      expect(result.useCache).toBeUndefined(); // defaults handled by service
    });

    it('should validate a complete request with all optional fields', () => {
      const request = {
        personaIds: ['ceo', 'cto', 'cfo'],
        businessContext: 'Enterprise software for analytics',
        industry: 'Healthcare',
        problem: 'Data silos across departments',
        challenge: 'Integration complexity',
        department: 'IT',
        metric: 'time-to-insight',
        goal: 'Reduce analytics latency by 50%',
        queriesPerPersona: 20,
        deduplicate: false,
        useCache: false,
      };

      const result = QueryGenerationRequestSchema.parse(request);
      expect(result).toEqual(request);
    });

    it('should accept maximum boundary values', () => {
      const request = {
        personaIds: Array(50).fill('ceo'), // max 50
        businessContext: 'A'.repeat(1000), // max 1000
        queriesPerPersona: 100, // max 100
      };

      const result = QueryGenerationRequestSchema.parse(request);
      expect(result.personaIds).toHaveLength(50);
      expect(result.businessContext).toHaveLength(1000);
      expect(result.queriesPerPersona).toBe(100);
    });
  });

  describe('invalid inputs', () => {
    it('should reject empty personaIds array', () => {
      const request = {
        personaIds: [],
        businessContext: 'Enterprise software',
      };

      expect(() => QueryGenerationRequestSchema.parse(request)).toThrow();
    });

    it('should reject businessContext that is too short', () => {
      const request = {
        personaIds: ['ceo'],
        businessContext: 'Short',
      };

      expect(() => QueryGenerationRequestSchema.parse(request)).toThrow(
        'Business context must be at least 10 characters'
      );
    });

    it('should reject businessContext that is too long', () => {
      const request = {
        personaIds: ['ceo'],
        businessContext: 'A'.repeat(1001),
      };

      expect(() => QueryGenerationRequestSchema.parse(request)).toThrow(
        'Business context must not exceed 1000 characters'
      );
    });

    it('should reject too many personaIds', () => {
      const request = {
        personaIds: Array(51).fill('ceo'),
        businessContext: 'Enterprise software',
      };

      expect(() => QueryGenerationRequestSchema.parse(request)).toThrow(
        'Maximum 50 personas per request'
      );
    });

    it('should reject queriesPerPersona below minimum', () => {
      const request = {
        personaIds: ['ceo'],
        businessContext: 'Enterprise software',
        queriesPerPersona: 0,
      };

      expect(() => QueryGenerationRequestSchema.parse(request)).toThrow(
        'Minimum 1 query per persona'
      );
    });

    it('should reject queriesPerPersona above maximum', () => {
      const request = {
        personaIds: ['ceo'],
        businessContext: 'Enterprise software',
        queriesPerPersona: 101,
      };

      expect(() => QueryGenerationRequestSchema.parse(request)).toThrow(
        'Maximum 100 queries per persona'
      );
    });

    it('should reject non-integer queriesPerPersona', () => {
      const request = {
        personaIds: ['ceo'],
        businessContext: 'Enterprise software',
        queriesPerPersona: 5.5,
      };

      expect(() => QueryGenerationRequestSchema.parse(request)).toThrow(
        'Queries per persona must be an integer'
      );
    });

    it('should reject optional fields that are too short', () => {
      const request = {
        personaIds: ['ceo'],
        businessContext: 'Enterprise software',
        industry: 'A', // too short
      };

      expect(() => QueryGenerationRequestSchema.parse(request)).toThrow(
        'Industry must be at least 2 characters'
      );
    });
  });

  describe('formatValidationErrors', () => {
    it('should format single validation error', () => {
      const request = {
        personaIds: [],
        businessContext: 'Enterprise software',
      };

      try {
        QueryGenerationRequestSchema.parse(request);
      } catch (error) {
        if (error instanceof ZodError) {
          const formatted = formatValidationErrors(error);
          expect(formatted).toContain('Validation failed:');
          expect(formatted).toContain('personaIds');
        }
      }
    });

    it('should format multiple validation errors', () => {
      const request = {
        personaIds: [],
        businessContext: 'Short',
        queriesPerPersona: 0,
      };

      try {
        QueryGenerationRequestSchema.parse(request);
      } catch (error) {
        if (error instanceof ZodError) {
          const formatted = formatValidationErrors(error);
          expect(formatted).toContain('Validation failed:');
          expect(formatted).toContain('personaIds');
          expect(formatted).toContain('businessContext');
          expect(formatted).toContain('queriesPerPersona');
        }
      }
    });
  });
});
