/**
 * Unit tests for Query Templates
 */

import {
  QUERY_TEMPLATES,
  getTemplatesByStage,
  getTemplatesByPersonaLevel,
  fillTemplate,
} from '@/lib/data/query-templates';

describe('Query Templates', () => {
  it('should have 40+ templates defined', () => {
    expect(QUERY_TEMPLATES.length).toBeGreaterThanOrEqual(40);
  });

  it('should have templates for all journey stages', () => {
    const awareness = getTemplatesByStage('awareness');
    const consideration = getTemplatesByStage('consideration');
    const decision = getTemplatesByStage('decision');

    expect(awareness.length).toBeGreaterThan(0);
    expect(consideration.length).toBeGreaterThan(0);
    expect(decision.length).toBeGreaterThan(0);
  });

  it('should have templates for all persona levels', () => {
    for (let level = 1; level <= 6; level++) {
      const templates = getTemplatesByPersonaLevel(level);
      expect(templates.length).toBeGreaterThan(0);
    }
  });

  it('should fill template variables correctly', () => {
    const template = 'What causes {problem} in {industry} companies?';
    const filled = fillTemplate(template, {
      problem: 'high turnover',
      industry: 'tech',
    });

    expect(filled).toBe('What causes high turnover in tech companies?');
  });

  it('should handle multiple occurrences of same variable', () => {
    const template = '{industry} companies in {industry} sector';
    const filled = fillTemplate(template, { industry: 'healthcare' });

    expect(filled).toBe('healthcare companies in healthcare sector');
  });

  it('should have valid template structure', () => {
    for (const template of QUERY_TEMPLATES) {
      expect(template.id).toBeTruthy();
      expect(template.template).toBeTruthy();
      expect(template.journeyStage).toMatch(/^(awareness|consideration|decision)$/);
      expect(template.personaLevels.length).toBeGreaterThan(0);
      expect(template.category).toBeTruthy();
    }
  });
});
