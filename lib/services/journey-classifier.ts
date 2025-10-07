/**
 * Hybrid journey classifier with confidence scoring
 * Routes through: Rule-based (70%) → Embedding (30%) → LLM fallback (<1%)
 */

import { RuleClassifier } from './rule-classifier';
import { EmbeddingClassifier } from './embedding-classifier';
import { GeminiClient } from '@/lib/api/gemini-client';
import type { JourneyStage } from '@/types';
import type { CostTracker } from '@/lib/utils/cost-tracker';

export interface JourneyClassificationResult {
  stage: JourneyStage;
  confidence: number;
  method: 'rule' | 'embedding' | 'llm';
  metadata?: {
    matchedRules?: string[];
    similarities?: {
      awareness: number;
      consideration: number;
      decision: number;
    };
  };
}

export class JourneyClassifier {
  private ruleClassifier: RuleClassifier;
  private embeddingClassifier: EmbeddingClassifier;
  private gemini: GeminiClient;
  private costTracker: CostTracker;
  private confidenceThreshold: number;

  // Default confidence threshold for classification routing
  private static readonly DEFAULT_CONFIDENCE_THRESHOLD = 0.7;
  // LLM classification confidence (generally reliable)
  private static readonly LLM_CONFIDENCE = 0.9;

  constructor(
    geminiApiKey: string,
    openaiApiKey: string,
    costTracker: CostTracker,
    confidenceThreshold: number = JourneyClassifier.DEFAULT_CONFIDENCE_THRESHOLD
  ) {
    this.ruleClassifier = new RuleClassifier();
    this.embeddingClassifier = new EmbeddingClassifier(openaiApiKey, costTracker);
    this.gemini = new GeminiClient(geminiApiKey);
    this.costTracker = costTracker;
    this.confidenceThreshold = confidenceThreshold;
  }

  /**
   * Initialize embedding classifier
   */
  async initialize(examples: { [key in JourneyStage]: string[] }): Promise<void> {
    await this.embeddingClassifier.initialize(examples);
  }

  /**
   * Classify journey stage using hybrid approach
   */
  async classify(query: string): Promise<JourneyClassificationResult> {
    // Try rule-based first (70% coverage, $0 cost)
    const ruleResult = this.ruleClassifier.classify(query);
    if (ruleResult && ruleResult.confidence >= this.confidenceThreshold) {
      return {
        stage: ruleResult.stage,
        confidence: ruleResult.confidence,
        method: 'rule',
        metadata: {
          matchedRules: ruleResult.matchedRules,
        },
      };
    }

    // Try embedding-based (30% coverage, ~$0.0000002/query)
    if (this.embeddingClassifier.isInitialized()) {
      const embeddingResult = await this.embeddingClassifier.classify(query);
      if (embeddingResult.confidence >= this.confidenceThreshold) {
        return {
          stage: embeddingResult.stage,
          confidence: embeddingResult.confidence,
          method: 'embedding',
          metadata: {
            similarities: embeddingResult.similarities,
          },
        };
      }
    }

    // Fallback to LLM (<1% coverage, $0.001/query)
    const llmResult = await this.classifyWithLLM(query);
    return llmResult;
  }

  /**
   * Classify using LLM fallback
   */
  private async classifyWithLLM(query: string): Promise<JourneyClassificationResult> {
    const prompt = `Classify the following search query into one of three journey stages:

1. AWARENESS - User is discovering a problem or learning about challenges
2. CONSIDERATION - User is exploring solutions and approaches
3. DECISION - User is comparing specific options or implementing

Query: "${query}"

Respond with ONLY one word: AWARENESS, CONSIDERATION, or DECISION`;

    const response = await this.gemini.generate(prompt, {
      temperature: 0.1,
      maxOutputTokens: 10,
    });

    // Track cost
    this.costTracker.track({
      provider: 'gemini',
      operation: 'journey_classification_llm',
      tokensUsed: response.tokensUsed.input + response.tokensUsed.output,
      cost: response.cost,
      metadata: { query },
    });

    const stage = this.parseStage(response.text);

    return {
      stage,
      confidence: JourneyClassifier.LLM_CONFIDENCE,
      method: 'llm',
    };
  }

  /**
   * Parse stage from LLM response
   */
  private parseStage(text: string): JourneyStage {
    const cleaned = text.trim().toUpperCase();
    if (cleaned.includes('AWARENESS')) return 'awareness';
    if (cleaned.includes('CONSIDERATION')) return 'consideration';
    if (cleaned.includes('DECISION')) return 'decision';

    // Default to awareness if unclear
    return 'awareness';
  }

  /**
   * Check if classifier is ready
   */
  isReady(): boolean {
    return this.embeddingClassifier.isInitialized();
  }
}
