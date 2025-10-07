/**
 * Template-based query generator (80% coverage, $0 cost)
 */

import { fillTemplate, getTemplatesByPersonaLevel } from '@/lib/data/query-templates';
import { getPersona, getAllPersonaIds } from '@/lib/data/personas';
import type { GeneratedQuery, StakeholderPersona } from '@/types';
import { v4 as uuidv4 } from 'uuid';

export interface TemplateGeneratorContext {
  industry?: string;
  problem?: string;
  challenge?: string;
  department?: string;
  metric?: string;
  goal?: string;
  solution?: string;
  tool?: string;
  [key: string]: string | undefined;
}

export class TemplateGenerator {
  // Minimum number of satisfied templates required to proceed
  private static readonly MIN_SATISFIED_TEMPLATES = 5;

  /**
   * Generate queries using templates for a persona
   */
  generate(
    personaId: string,
    context: TemplateGeneratorContext,
    count: number = 10
  ): GeneratedQuery[] {
    const persona = getPersona(personaId);
    if (!persona) {
      const availableIds = getAllPersonaIds().slice(0, 5).join(', ');
      throw new Error(
        `Persona not found: "${personaId}". Available personas include: ${availableIds}... (${getAllPersonaIds().length} total). Check lib/data/personas.ts for full list.`
      );
    }

    // Get templates matching persona level
    const availableTemplates = getTemplatesByPersonaLevel(persona.level);

    // Shuffle templates for variety
    const shuffled = this.shuffle([...availableTemplates]);

    const queries: GeneratedQuery[] = [];

    for (const template of shuffled) {
      if (queries.length >= count) break;

      // Check if we have all required variables
      const hasAllVariables = template.variables.every((v) => context[v]);
      if (!hasAllVariables) continue;

      // Fill template with context variables
      const queryText = fillTemplate(template.template, context as Record<string, string>);

      queries.push({
        id: uuidv4(),
        text: queryText,
        persona: personaId as StakeholderPersona,
        journeyStage: template.journeyStage,
        problemFocused: true,
        brandMentions: [],
        createdAt: new Date(),
      });
    }

    return queries;
  }

  /**
   * Check if template generator can handle this request
   */
  canGenerate(personaId: string, context: TemplateGeneratorContext): boolean {
    const persona = getPersona(personaId);
    if (!persona) return false;

    const availableTemplates = getTemplatesByPersonaLevel(persona.level);

    // Check if we have minimum required templates with satisfied variables
    const satisfiedTemplates = availableTemplates.filter((template) =>
      template.variables.every((v) => context[v])
    );

    return satisfiedTemplates.length >= TemplateGenerator.MIN_SATISFIED_TEMPLATES;
  }

  /**
   * Get coverage estimate for this persona/context combination
   */
  getCoverage(personaId: string, context: TemplateGeneratorContext): number {
    const persona = getPersona(personaId);
    if (!persona) return 0;

    const availableTemplates = getTemplatesByPersonaLevel(persona.level);
    const satisfiedTemplates = availableTemplates.filter((template) =>
      template.variables.every((v) => context[v])
    );

    return satisfiedTemplates.length / availableTemplates.length;
  }

  /**
   * Shuffle array (Fisher-Yates algorithm)
   */
  private shuffle<T>(array: T[]): T[] {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
}
