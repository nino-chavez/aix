/**
 * Knowledge graph-based query generator (15% coverage, $0 cost)
 */

import { generateQueriesFromGraph, getIndustryIds } from '@/lib/data/knowledge-graph';
import { getPersona } from '@/lib/data/personas';
import type { GeneratedQuery, JourneyStage, StakeholderPersona } from '@/types';
import { v4 as uuidv4 } from 'uuid';

export interface GraphGeneratorContext {
  industry?: string;
  personaId: string;
}

export class GraphGenerator {
  /**
   * Generate queries using knowledge graph
   */
  generate(context: GraphGeneratorContext, count: number = 10): GeneratedQuery[] {
    const persona = getPersona(context.personaId);
    if (!persona || !context.industry) {
      return [];
    }

    // Generate queries from knowledge graph
    const queryTexts = generateQueriesFromGraph(context.industry, persona.level, count);

    // Convert to GeneratedQuery format
    return queryTexts.map((text) => ({
      id: uuidv4(),
      text,
      persona: context.personaId as StakeholderPersona,
      journeyStage: this.inferJourneyStage(text),
      problemFocused: true,
      brandMentions: [],
      createdAt: new Date(),
    }));
  }

  /**
   * Check if graph generator can handle this request
   */
  canGenerate(context: GraphGeneratorContext): boolean {
    if (!context.industry) return false;

    const validIndustries = getIndustryIds();
    return validIndustries.includes(context.industry);
  }

  /**
   * Get estimated coverage
   */
  getCoverage(context: GraphGeneratorContext): number {
    if (!this.canGenerate(context)) return 0;

    // Graph generator has limited industry coverage
    // If industry is in graph, return 0.15 (15% coverage)
    return 0.15;
  }

  /**
   * Infer journey stage from query text
   */
  private inferJourneyStage(query: string): JourneyStage {
    const lowerQuery = query.toLowerCase();

    // Decision stage keywords
    if (
      lowerQuery.includes('compare') ||
      lowerQuery.includes('best') ||
      lowerQuery.includes('how to') ||
      lowerQuery.includes('step by step') ||
      lowerQuery.includes('implement')
    ) {
      return 'decision';
    }

    // Consideration stage keywords
    if (
      lowerQuery.includes('strategies') ||
      lowerQuery.includes('approaches') ||
      lowerQuery.includes('practices') ||
      lowerQuery.includes('ways to') ||
      lowerQuery.includes('methods')
    ) {
      return 'consideration';
    }

    // Awareness stage (default)
    return 'awareness';
  }
}
