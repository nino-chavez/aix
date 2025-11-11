/**
 * Persona Mapping Utilities
 * Maps query generation personas to search execution personas
 */

import type { SearchPersona } from '@/packages/llm-clients/src/llm-client-base';

// Generation personas (from query generation)
export type GenerationPersona = 'consumer' | 'professional' | 'beginner' | 'expert' | 'decision-maker';

/**
 * Maps a generation persona (who asks the question) to a suggested search persona (how to search)
 *
 * Logic:
 * - "consumer" / "beginner" → consumer sources (reviews, forums, social media)
 * - "professional" / "decision-maker" → enterprise sources (B2B platforms, case studies)
 * - "expert" → research sources (academic papers, technical docs)
 *
 * @param generationPersona - The persona used during query generation
 * @returns Recommended search persona for execution
 */
export function mapGenerationToSearchPersona(
  generationPersona?: string | null
): SearchPersona {
  if (!generationPersona) {
    return 'default';
  }

  const normalized = generationPersona.toLowerCase();

  switch (normalized) {
    case 'consumer':
    case 'beginner':
      return 'consumer';

    case 'professional':
    case 'decision-maker':
      return 'enterprise-buyer';

    case 'expert':
      return 'researcher';

    default:
      return 'default';
  }
}

/**
 * Infers the most common search persona from a list of generation personas
 *
 * @param generationPersonas - Array of generation personas from query set
 * @returns Most appropriate search persona for the set
 */
export function inferSearchPersonaFromSet(
  generationPersonas: (string | null)[]
): SearchPersona {
  if (generationPersonas.length === 0) {
    return 'default';
  }

  // Map all personas and count occurrences
  const personaCounts: Partial<Record<SearchPersona, number>> = {};

  for (const genPersona of generationPersonas) {
    const searchPersona = mapGenerationToSearchPersona(genPersona);
    personaCounts[searchPersona] = (personaCounts[searchPersona] || 0) + 1;
  }

  // Find the most common
  let maxCount = 0;
  let mostCommon: SearchPersona = 'default';

  for (const [persona, count] of Object.entries(personaCounts)) {
    if (count > maxCount) {
      maxCount = count;
      mostCommon = persona as SearchPersona;
    }
  }

  return mostCommon;
}

/**
 * Explains the persona mapping for UI display
 *
 * @param generationPersona - The generation persona
 * @param searchPersona - The mapped search persona
 * @returns Human-readable explanation
 */
export function explainPersonaMapping(
  generationPersona: string | null,
  searchPersona: SearchPersona
): string {
  if (!generationPersona) {
    return 'No generation persona specified - using balanced search approach';
  }

  const mappings: Record<string, string> = {
    consumer:
      'Consumer queries → Prioritizing consumer-facing sources (reviews, forums, social media)',
    beginner:
      'Beginner queries → Prioritizing consumer-facing sources (reviews, forums, guides)',
    professional:
      'Professional queries → Prioritizing enterprise sources (B2B platforms, case studies)',
    'decision-maker':
      'Decision-maker queries → Prioritizing enterprise sources (analyst reports, G2, Gartner)',
    expert: 'Expert queries → Prioritizing research sources (academic papers, technical docs)',
  };

  return (
    mappings[generationPersona.toLowerCase()] ||
    `${generationPersona} queries → Using ${searchPersona} search approach`
  );
}
