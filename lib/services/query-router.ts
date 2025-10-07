/**
 * Intelligent routing logic: Template → Graph → LLM
 * Maximizes cost efficiency by using cheapest viable generator
 */

import type { TemplateGeneratorContext } from './template-generator';
import { TemplateGenerator } from './template-generator';
import type { GraphGeneratorContext } from './graph-generator';
import { GraphGenerator } from './graph-generator';
import type { LLMGenerator, LLMGeneratorContext } from './llm-generator';
import type { GeneratedQuery } from '@/types';

export type GeneratorType = 'template' | 'graph' | 'llm';

export interface RoutingDecision {
  generator: GeneratorType;
  confidence: number;
  reasoning: string;
  estimatedCost: number;
}

export interface RouterContext {
  personaId: string;
  industry?: string;
  businessContext: string;
  problem?: string;
  challenge?: string;
  department?: string;
  metric?: string;
  goal?: string;
  additionalContext?: string;
}

export class QueryRouter {
  private templateGen: TemplateGenerator;
  private graphGen: GraphGenerator;
  private llmGen: LLMGenerator;

  // Estimated costs per query
  private static readonly COSTS = {
    template: 0,
    graph: 0,
    llm: 0.001, // ~$0.001 per query with Gemini Flash
  };

  // Coverage thresholds
  private static readonly MIN_TEMPLATE_COVERAGE = 0.5; // Require 50% template variable coverage

  constructor(llmGen: LLMGenerator) {
    this.templateGen = new TemplateGenerator();
    this.graphGen = new GraphGenerator();
    this.llmGen = llmGen;
  }

  /**
   * Decide which generator to use based on context
   */
  decide(context: RouterContext, count: number): RoutingDecision {
    // Try template first (80% coverage, $0 cost)
    const templateContext: TemplateGeneratorContext = {
      industry: context.industry,
      problem: context.problem,
      challenge: context.challenge,
      department: context.department,
      metric: context.metric,
      goal: context.goal,
    };

    if (this.templateGen.canGenerate(context.personaId, templateContext)) {
      const coverage = this.templateGen.getCoverage(context.personaId, templateContext);
      if (coverage >= QueryRouter.MIN_TEMPLATE_COVERAGE) {
        return {
          generator: 'template',
          confidence: coverage,
          reasoning: `Template bank can generate queries with ${Math.round(coverage * 100)}% variable coverage`,
          estimatedCost: QueryRouter.COSTS.template * count,
        };
      }
    }

    // Try graph second (15% coverage, $0 cost)
    const graphContext: GraphGeneratorContext = {
      industry: context.industry || '',
      personaId: context.personaId,
    };

    if (this.graphGen.canGenerate(graphContext)) {
      return {
        generator: 'graph',
        confidence: 0.75,
        reasoning: `Knowledge graph has coverage for industry: ${context.industry}`,
        estimatedCost: QueryRouter.COSTS.graph * count,
      };
    }

    // Fallback to LLM (5% coverage, ~$0.001/query)
    return {
      generator: 'llm',
      confidence: 1.0,
      reasoning: 'LLM fallback for maximum flexibility and quality',
      estimatedCost: QueryRouter.COSTS.llm * count,
    };
  }

  /**
   * Route and generate queries using optimal generator
   */
  async generate(context: RouterContext, count: number = 10): Promise<GeneratedQuery[]> {
    const decision = this.decide(context, count);

    switch (decision.generator) {
      case 'template': {
        const templateContext: TemplateGeneratorContext = {
          industry: context.industry,
          problem: context.problem,
          challenge: context.challenge,
          department: context.department,
          metric: context.metric,
          goal: context.goal,
        };
        return this.templateGen.generate(context.personaId, templateContext, count);
      }

      case 'graph': {
        const graphContext: GraphGeneratorContext = {
          industry: context.industry || '',
          personaId: context.personaId,
        };
        return this.graphGen.generate(graphContext, count);
      }

      case 'llm': {
        const llmContext: LLMGeneratorContext = {
          personaId: context.personaId,
          industry: context.industry,
          businessContext: context.businessContext,
          additionalContext: context.additionalContext,
        };
        return await this.llmGen.generate(llmContext, count);
      }

      default:
        throw new Error(`Unknown generator type: ${decision.generator}`);
    }
  }

  /**
   * Get routing decision without generating
   */
  getDecision(context: RouterContext, count: number): RoutingDecision {
    return this.decide(context, count);
  }
}
