/**
 * Unit tests for Persona definitions
 */

import {
  PERSONAS,
  getPersona,
  getPersonasByLevel,
  getPersonasByFunction,
  getAllPersonaIds,
} from '@/lib/data/personas';

describe('Persona Data', () => {
  it('should have 24 personas defined', () => {
    expect(PERSONAS).toHaveLength(24);
  });

  it('should have 4 personas per level (6 levels)', () => {
    for (let level = 1; level <= 6; level++) {
      const personas = getPersonasByLevel(level);
      expect(personas.length).toBe(4);
    }
  });

  it('should have personas distributed across all functions', () => {
    const functions: Array<'technical' | 'business' | 'operations' | 'product'> = [
      'technical',
      'business',
      'operations',
      'product',
    ];

    for (const func of functions) {
      const personas = getPersonasByFunction(func);
      expect(personas.length).toBeGreaterThan(0);
    }

    // All personas should sum to 24
    const total = functions.reduce(
      (sum, func) => sum + getPersonasByFunction(func).length,
      0
    );
    expect(total).toBe(24);
  });

  it('should retrieve persona by ID', () => {
    const ceo = getPersona('ceo');
    expect(ceo).toBeDefined();
    expect(ceo?.title).toBe('CEO');
    expect(ceo?.level).toBe(1);
  });

  it('should return undefined for non-existent persona', () => {
    const result = getPersona('nonexistent');
    expect(result).toBeUndefined();
  });

  it('should have unique persona IDs', () => {
    const ids = getAllPersonaIds();
    const uniqueIds = new Set(ids);
    expect(ids.length).toBe(uniqueIds.size);
  });

  it('should have pain points for all personas', () => {
    for (const persona of PERSONAS) {
      expect(persona.painPoints.length).toBeGreaterThan(0);
    }
  });

  it('should have search behavior defined for all personas', () => {
    for (const persona of PERSONAS) {
      expect(persona.searchBehavior).toBeTruthy();
      expect(persona.searchBehavior.length).toBeGreaterThan(0);
    }
  });
});
