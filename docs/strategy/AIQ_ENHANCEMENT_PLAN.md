# AIQ Enhancement Plan: Multi-Provider Grounded Search & Quality Framework
**Version:** 1.0.0
**Date:** 2025-01-14
**Status:** Planning Phase

---

## Executive Summary

This plan enhances AIQ with three critical capabilities inspired by commerce-prompt-analyzer analysis:

1. **Provider-Agnostic Grounded Search** - Pre-validation testing before expensive multi-LLM execution
2. **Query Quality Framework** - Automated validation ensuring conversational, complex queries
3. **Multi-Perspective Testing** - Simulate different AI search behaviors (commercial, technical, educational)

**Strategic Alignment:** Internal consulting platform for AEO Readiness Score calculation
**Business Impact:** Reduce query execution costs by 40-60%, improve citation prediction accuracy by 30%+

---

## Current State Analysis

### LLM Provider Native Capabilities

| Provider | Grounded Search | Native Citations | Text Parsing Required | Cost (per 1M tokens) |
|----------|----------------|------------------|----------------------|---------------------|
| **Gemini** | ✅ Google Search tool | ✅ `groundingMetadata` | ❌ No | $0.075 input / $0.30 output |
| **Perplexity** | ✅ Built-in web search | ✅ `citations[]` array | ❌ No | $1-3 input / $1-15 output |
| **Claude** | ❌ No | ❌ No | ✅ Yes (CitationParser) | $3 input / $15 output |
| **GPT-4** | ❌ No | ❌ No | ✅ Yes (CitationParser) | $2.50 input / $10 output |

### Key Findings

#### ✅ **Strengths (Keep/Enhance):**
- Provider-agnostic architecture via `BaseLLMClient`
- Sophisticated citation parsing for Claude/GPT-4
- Multi-provider batch execution
- Enterprise-grade cost tracking and rate limiting
- Comprehensive AEO scoring framework

#### ⚠️ **Gaps (Address in This Plan):**
1. **No pre-execution validation** - Can't predict if query will generate citations before running expensive 4-provider execution
2. **No query quality scoring** - Accepts keyword searches like "best CRM software" (low-quality)
3. **Single testing perspective** - All providers use same system instruction (misses segment insights)
4. **Underutilized Gemini/Perplexity** - Not leveraging native grounding/citation capabilities

---

## Enhancement Strategy

### Three-Pillar Approach

```
┌─────────────────────────────────────────────────────────────────┐
│                    AIQ Enhancement Stack                        │
├─────────────────────────────────────────────────────────────────┤
│ Pillar 1: Grounded Search Abstraction (Provider-Agnostic)       │
│ Pillar 2: Query Quality Framework (Validation & Scoring)        │
│ Pillar 3: Multi-Perspective Testing (Intent Segmentation)       │
└─────────────────────────────────────────────────────────────────┘
```

---

## Pillar 1: Provider-Agnostic Grounded Search Abstraction

### Objective
Enable **fast, cost-effective citation prediction** before expensive multi-provider execution.

### Design Principles
1. **Abstraction Layer:** Unified interface hiding provider-specific implementations
2. **Fallback Hierarchy:** Native → Simulation → Text Parsing
3. **Cost Optimization:** Use cheapest provider (Gemini Flash $0.075/1M) for validation
4. **Prediction Confidence:** Return confidence score based on provider capability

### Architecture

```typescript
// New abstraction: lib/api/grounded-search/grounded-search-client.ts

export interface GroundedSearchCapability {
  hasNativeGrounding: boolean;
  hasNativeCitations: boolean;
  confidence: 'high' | 'medium' | 'low'; // Prediction reliability
  costMultiplier: number; // Relative to Gemini Flash
}

export interface GroundedSearchResult {
  provider: LLMProvider;
  willCite: boolean;
  citationPrediction: CitationPrediction[];
  confidence: number; // 0-100
  cost: number;
  latencyMs: number;
  method: 'native_grounding' | 'native_citations' | 'simulated' | 'text_parsed';
}

export interface CitationPrediction {
  domain: string;
  url: string;
  title?: string;
  predictedPosition: number;
  confidence: number; // 0-100
}

export abstract class GroundedSearchClient {
  /**
   * Predict if query will generate citations for target domain
   * Uses fastest, cheapest method available per provider
   */
  abstract predictCitations(
    query: string,
    targetDomain: string,
    options?: GroundedSearchOptions
  ): Promise<GroundedSearchResult>;

  /**
   * Get provider's grounded search capability
   */
  abstract getCapability(): GroundedSearchCapability;
}
```

### Provider Implementations

#### 1. Gemini: Native Grounding (BEST)
```typescript
// lib/api/grounded-search/gemini-grounded-client.ts

export class GeminiGroundedClient extends GroundedSearchClient {
  getCapability(): GroundedSearchCapability {
    return {
      hasNativeGrounding: true,
      hasNativeCitations: true,
      confidence: 'high',
      costMultiplier: 1.0, // Baseline (cheapest)
    };
  }

  async predictCitations(
    query: string,
    targetDomain: string,
    options?: GroundedSearchOptions
  ): Promise<GroundedSearchResult> {
    const genAI = new GoogleGenerativeAI(this.apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    // Enable Google Search tool
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: query }] }],
      tools: [{ googleSearch: {} }], // CRITICAL: Enables grounding
    });

    // Extract grounding metadata (STRUCTURED citations)
    const groundingChunks =
      result.response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    const predictions: CitationPrediction[] = groundingChunks.map((chunk, idx) => {
      const uri = chunk.web?.uri || '';
      const domain = this.extractDomain(uri);

      return {
        domain,
        url: uri,
        title: chunk.web?.title || '',
        predictedPosition: idx + 1,
        confidence: 95, // Native grounding = high confidence
      };
    });

    // Check if target domain appears in predictions
    const willCite = predictions.some(p =>
      this.normalizeDomain(p.domain) === this.normalizeDomain(targetDomain)
    );

    return {
      provider: 'gemini',
      willCite,
      citationPrediction: predictions,
      confidence: 95, // Native grounding
      cost: this.calculateCost(result.response.usageMetadata),
      latencyMs: Date.now() - startTime,
      method: 'native_grounding',
    };
  }
}
```

#### 2. Perplexity: Native Citations (GOOD)
```typescript
// lib/api/grounded-search/perplexity-grounded-client.ts

export class PerplexityGroundedClient extends GroundedSearchClient {
  getCapability(): GroundedSearchCapability {
    return {
      hasNativeGrounding: true,
      hasNativeCitations: true,
      confidence: 'high',
      costMultiplier: 13.3, // $1 input vs $0.075 for Gemini
    };
  }

  async predictCitations(
    query: string,
    targetDomain: string,
    options?: GroundedSearchOptions
  ): Promise<GroundedSearchResult> {
    // Use existing PerplexityClient with return_citations: true
    const response = await this.client.query(query, {
      systemPrompt: options?.systemPrompt,
    });

    // Perplexity returns native citations
    const predictions: CitationPrediction[] = (response.citations || []).map((cite, idx) => ({
      domain: new URL(cite.url).hostname,
      url: cite.url,
      title: cite.title,
      predictedPosition: idx + 1,
      confidence: 90, // Native citations
    }));

    const willCite = predictions.some(p =>
      this.normalizeDomain(p.domain) === this.normalizeDomain(targetDomain)
    );

    return {
      provider: 'perplexity',
      willCite,
      citationPrediction: predictions,
      confidence: 90,
      cost: response.cost,
      latencyMs: response.latencyMs,
      method: 'native_citations',
    };
  }
}
```

#### 3. Claude/GPT-4: Simulated Grounding (FALLBACK)
```typescript
// lib/api/grounded-search/simulated-grounded-client.ts

export class SimulatedGroundedClient extends GroundedSearchClient {
  constructor(
    private baseClient: ClaudeClient | GPT4Client,
    private provider: 'claude' | 'gpt4'
  ) {
    super();
  }

  getCapability(): GroundedSearchCapability {
    return {
      hasNativeGrounding: false,
      hasNativeCitations: false,
      confidence: 'medium', // Simulation is less reliable
      costMultiplier: this.provider === 'claude' ? 40 : 33, // Much more expensive
    };
  }

  async predictCitations(
    query: string,
    targetDomain: string,
    options?: GroundedSearchOptions
  ): Promise<GroundedSearchResult> {
    // Use LLM to simulate what citations it WOULD provide
    const simulationPrompt = `You are simulating an answer engine's citation behavior.

Given this user query: "${query}"

Return a JSON array of the top 5 sources you would cite if answering this query.
For each source, provide:
- url: The full URL
- domain: The domain name
- title: The page title
- confidence: 0-100 (how confident you are this source would be cited)

Format:
[
  {"url": "https://example.com/article", "domain": "example.com", "title": "...", "confidence": 85},
  ...
]

Return ONLY the JSON array, no other text.`;

    const response = await this.baseClient.query(simulationPrompt, {
      temperature: 0.3, // Lower temperature for consistency
      maxTokens: 1000,
    });

    // Parse JSON response
    const predictions = this.parseSimulatedCitations(response.text);

    const willCite = predictions.some(p =>
      this.normalizeDomain(p.domain) === this.normalizeDomain(targetDomain)
    );

    return {
      provider: this.provider,
      willCite,
      citationPrediction: predictions,
      confidence: 65, // Lower confidence (simulation, not real grounding)
      cost: response.cost,
      latencyMs: response.latencyMs,
      method: 'simulated',
    };
  }
}
```

### Fallback Hierarchy & Provider Selection

```typescript
// lib/api/grounded-search/grounded-search-factory.ts

export class GroundedSearchFactory {
  /**
   * Select optimal provider for citation prediction
   * Priority: Cost → Confidence → Latency
   */
  static selectOptimalProvider(
    availableProviders: LLMProvider[],
    budget: number
  ): LLMProvider {
    // 1. Prefer Gemini (native grounding + cheapest)
    if (availableProviders.includes('gemini')) {
      return 'gemini';
    }

    // 2. Use Perplexity if budget allows (native citations)
    if (availableProviders.includes('perplexity') && budget >= 0.01) {
      return 'perplexity';
    }

    // 3. Fallback to simulation (Claude/GPT-4)
    // Use whichever is available and cheaper
    if (availableProviders.includes('gpt4')) {
      return 'gpt4';
    }

    if (availableProviders.includes('claude')) {
      return 'claude';
    }

    throw new Error('No providers available for grounded search');
  }

  /**
   * Create grounded search client for provider
   */
  static async createClient(
    provider: LLMProvider,
    options: {
      orgId?: string;
      apiKey?: string;
    }
  ): Promise<GroundedSearchClient> {
    // Use existing factory to get API keys
    const apiKey = options.apiKey || await this.resolveApiKey(provider, options.orgId);

    switch (provider) {
      case 'gemini':
        return new GeminiGroundedClient(apiKey);
      case 'perplexity':
        return new PerplexityGroundedClient(apiKey);
      case 'claude':
        const claudeClient = await createLLMClient('claude', options);
        return new SimulatedGroundedClient(claudeClient, 'claude');
      case 'gpt4':
        const gpt4Client = await createLLMClient('gpt4', options);
        return new SimulatedGroundedClient(gpt4Client, 'gpt4');
      default:
        throw new Error(`Unsupported provider: ${provider}`);
    }
  }
}
```

### Service Integration

```typescript
// lib/services/citation-prediction-service.ts

export class CitationPredictionService {
  /**
   * Pre-validate query before expensive multi-provider execution
   *
   * Returns prediction of whether query will generate brand citations
   * Uses cheapest provider (Gemini Flash) by default
   */
  async predictQueryCitations(params: {
    query: string;
    organizationDomain: string;
    organizationId: string;
    providers?: LLMProvider[]; // Optional: test across multiple providers
  }): Promise<CitationPredictionResult> {
    const { query, organizationDomain, organizationId, providers } = params;

    // Get available providers for org
    const availableProviders = providers ||
      await this.getOrganizationProviders(organizationId);

    // Select optimal provider for prediction
    const selectedProvider = GroundedSearchFactory.selectOptimalProvider(
      availableProviders,
      0.001 // Budget: $0.001 per prediction
    );

    // Create grounded search client
    const client = await GroundedSearchFactory.createClient(selectedProvider, {
      orgId: organizationId,
    });

    // Predict citations
    const result = await client.predictCitations(query, organizationDomain);

    // Log prediction for analytics
    await this.logPrediction({
      organizationId,
      query,
      provider: selectedProvider,
      prediction: result,
    });

    return {
      query,
      willCiteBrand: result.willCite,
      predictedCitations: result.citationPrediction,
      confidence: result.confidence,
      provider: selectedProvider,
      method: result.method,
      cost: result.cost,
      recommendation: this.generateRecommendation(result),
    };
  }

  private generateRecommendation(result: GroundedSearchResult): string {
    if (result.willCite && result.confidence >= 80) {
      return 'HIGH QUALITY: Query likely to generate brand citations. Recommended for execution.';
    }

    if (result.willCite && result.confidence >= 60) {
      return 'MEDIUM QUALITY: Query may generate brand citations. Consider refining for better results.';
    }

    return 'LOW QUALITY: Query unlikely to generate brand citations. Recommend regeneration with different intent.';
  }
}
```

---

## Pillar 2: Query Quality Framework

### Objective
Enforce **conversational, complex queries** that generate high-quality AI responses (not keyword searches).

### Quality Dimensions

```typescript
// types/query-quality.ts

export interface QueryQualityMetrics {
  overall: number;              // 0-100 (weighted average)
  complexity: number;           // 0-100
  conversationality: number;    // 0-100
  intentDiversity: number;      // 0-100 (if batch)
  answerability: number;        // 0-100 (predicted citation likelihood)
  status: 'excellent' | 'good' | 'needs_improvement' | 'poor';
}

export interface QueryQualityScore {
  query: string;
  metrics: QueryQualityMetrics;
  issues: QueryQualityIssue[];
  recommendations: string[];
  passesValidation: boolean;
}

export interface QueryQualityIssue {
  type: 'keyword_search' | 'too_short' | 'too_generic' | 'missing_context' | 'low_intent';
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  example: string;
}
```

### Quality Validation Rules

#### 1. Complexity Scoring (30% weight)
```typescript
// lib/services/query-quality/complexity-scorer.ts

export class ComplexityScorer {
  score(query: string): { score: number; issues: QueryQualityIssue[] } {
    const issues: QueryQualityIssue[] = [];
    let score = 100;

    // Check 1: Length (min 10 words for complexity)
    const wordCount = query.split(/\s+/).length;
    if (wordCount < 5) {
      score -= 50;
      issues.push({
        type: 'too_short',
        severity: 'critical',
        description: 'Query too short to capture complex intent',
        example: 'Good: "What are the key differences between Salesforce and HubSpot for mid-market B2B companies?"',
      });
    } else if (wordCount < 10) {
      score -= 25;
      issues.push({
        type: 'too_short',
        severity: 'medium',
        description: 'Query could be more detailed',
        example: 'Add context: industry, company size, specific pain points',
      });
    }

    // Check 2: Keyword vs. Natural Language
    const isKeywordSearch = this.detectKeywordPattern(query);
    if (isKeywordSearch) {
      score -= 40;
      issues.push({
        type: 'keyword_search',
        severity: 'critical',
        description: 'Query appears to be keyword search, not natural language',
        example: 'Bad: "best CRM software 2025"\nGood: "Which CRM platform would you recommend for a 50-person sales team selling B2B SaaS?"',
      });
    }

    // Check 3: Specificity (mentions concrete details)
    const specificityScore = this.calculateSpecificity(query);
    score = score * 0.5 + specificityScore * 0.5;

    return { score: Math.max(0, Math.min(100, score)), issues };
  }

  private detectKeywordPattern(query: string): boolean {
    // Patterns indicating keyword search:
    // - No question words (what, how, why, which, should, etc.)
    // - Short phrases (< 6 words)
    // - Contains "best", "top", year numbers without context
    const hasQuestionWords = /\b(what|how|why|which|should|could|would|can|where|when)\b/i.test(query);
    const isList = /\b(best|top|vs|versus)\b/i.test(query) && query.split(/\s+/).length < 8;
    const hasYearOnly = /\b20\d{2}\b/.test(query) && !hasQuestionWords;

    return !hasQuestionWords && (isList || hasYearOnly);
  }

  private calculateSpecificity(query: string): number {
    let score = 50; // Base score

    // Bonus for industry mentions
    if (/\b(B2B|B2C|SaaS|enterprise|SMB|startup|healthcare|finance|retail)\b/i.test(query)) {
      score += 15;
    }

    // Bonus for company size indicators
    if (/\b(\d+[-\s]person|small|medium|large|enterprise|team|company)\b/i.test(query)) {
      score += 15;
    }

    // Bonus for problem/goal statements
    if (/\b(problem|challenge|goal|need|looking for|trying to|want to)\b/i.test(query)) {
      score += 20;
    }

    return Math.min(100, score);
  }
}
```

#### 2. Conversationality Scoring (30% weight)
```typescript
// lib/services/query-quality/conversationality-scorer.ts

export class ConversationalityScorer {
  score(query: string): { score: number; issues: QueryQualityIssue[] } {
    const issues: QueryQualityIssue[] = [];
    let score = 50; // Base score

    // Bonus for question structure
    if (this.isQuestion(query)) {
      score += 30;
    } else {
      issues.push({
        type: 'missing_context',
        severity: 'medium',
        description: 'Query could be phrased as a question',
        example: 'Try: "How do I..." or "What are the..." or "Which platform..."',
      });
    }

    // Bonus for natural language patterns
    const naturalLanguageScore = this.detectNaturalLanguage(query);
    score = score * 0.5 + naturalLanguageScore * 0.5;

    // Penalty for promotional language
    if (/\b(buy|purchase|discount|deal|sale|cheap)\b/i.test(query)) {
      score -= 30;
      issues.push({
        type: 'low_intent',
        severity: 'high',
        description: 'Query contains transactional keywords (not information-seeking)',
        example: 'Focus on information needs, not purchasing intent',
      });
    }

    return { score: Math.max(0, Math.min(100, score)), issues };
  }

  private isQuestion(query: string): boolean {
    return /\b(what|how|why|which|should|could|would|can|where|when)\b/i.test(query) ||
           query.trim().endsWith('?');
  }

  private detectNaturalLanguage(query: string): number {
    let score = 50;

    // Bonus for first-person language
    if (/\b(I|my|our|we|us)\b/i.test(query)) {
      score += 25;
    }

    // Bonus for sentence structure (subject + verb)
    const hasSentenceStructure = /\b(I|we|our company|my team)\s+(am|are|is|need|want|have)\b/i.test(query);
    if (hasSentenceStructure) {
      score += 25;
    }

    return Math.min(100, score);
  }
}
```

#### 3. Intent Pattern Matching (20% weight)
```typescript
// lib/services/query-quality/intent-classifier.ts

export enum QueryIntent {
  PROBLEM_SOLUTION = 'problem_solution',
  COMPARATIVE = 'comparative',
  LIFESTYLE_SCENARIO = 'lifestyle_scenario',
  FEATURE_SPECIFIC = 'feature_specific',
  TREND_DISCOVERY = 'trend_discovery',
  HIGH_INTENT_TRANSACTIONAL = 'high_intent_transactional',
}

export class IntentClassifier {
  /**
   * Classify query into one of 6 intent patterns
   * (Inspired by commerce-prompt-analyzer)
   */
  classify(query: string): {
    primaryIntent: QueryIntent;
    confidence: number;
    score: number;
  } {
    const patterns = [
      {
        intent: QueryIntent.PROBLEM_SOLUTION,
        regex: /\b(problem|issue|challenge|struggle|difficulty|how to (fix|solve|overcome))\b/i,
        score: 85,
      },
      {
        intent: QueryIntent.COMPARATIVE,
        regex: /\b(compare|difference|versus|vs|better than|alternative to)\b/i,
        score: 90,
      },
      {
        intent: QueryIntent.LIFESTYLE_SCENARIO,
        regex: /\b(looking for|need|want|perfect for|ideal for|best for my)\b/i,
        score: 80,
      },
      {
        intent: QueryIntent.FEATURE_SPECIFIC,
        regex: /\b(features|capabilities|specifications|requirements|must have)\b/i,
        score: 75,
      },
      {
        intent: QueryIntent.TREND_DISCOVERY,
        regex: /\b(trends|popular|latest|emerging|what's new|top|best in 20\d{2})\b/i,
        score: 70,
      },
      {
        intent: QueryIntent.HIGH_INTENT_TRANSACTIONAL,
        regex: /\b(where to (buy|find)|pricing|cost|deals|reviews of)\b/i,
        score: 65,
      },
    ];

    for (const pattern of patterns) {
      if (pattern.regex.test(query)) {
        return {
          primaryIntent: pattern.intent,
          confidence: 85,
          score: pattern.score,
        };
      }
    }

    // No clear intent = lower quality
    return {
      primaryIntent: QueryIntent.LIFESTYLE_SCENARIO,
      confidence: 40,
      score: 50,
    };
  }

  /**
   * Calculate intent diversity for batch of queries
   */
  calculateDiversity(queries: string[]): number {
    const intents = queries.map(q => this.classify(q).primaryIntent);
    const uniqueIntents = new Set(intents).size;
    const maxIntents = 6; // Total intent patterns

    return (uniqueIntents / maxIntents) * 100;
  }
}
```

#### 4. Answerability Prediction (20% weight)
```typescript
// lib/services/query-quality/answerability-predictor.ts

export class AnswerabilityPredictor {
  constructor(
    private citationPredictionService: CitationPredictionService
  ) {}

  /**
   * Predict likelihood query will generate citations
   * Uses grounded search prediction (Pillar 1)
   */
  async predict(params: {
    query: string;
    organizationDomain: string;
    organizationId: string;
  }): Promise<{ score: number; willCite: boolean }> {
    const prediction = await this.citationPredictionService.predictQueryCitations({
      query: params.query,
      organizationDomain: params.organizationDomain,
      organizationId: params.organizationId,
    });

    return {
      score: prediction.confidence,
      willCite: prediction.willCiteBrand,
    };
  }
}
```

### Unified Quality Scoring Service

```typescript
// lib/services/query-quality-service.ts

export class QueryQualityService {
  private complexityScorer = new ComplexityScorer();
  private conversationalityScorer = new ConversationalityScorer();
  private intentClassifier = new IntentClassifier();
  private answerabilityPredictor: AnswerabilityPredictor;

  // Quality weights (can be customized per organization)
  private static readonly WEIGHTS = {
    complexity: 0.30,
    conversationality: 0.30,
    intent: 0.20,
    answerability: 0.20,
  };

  async scoreQuery(params: {
    query: string;
    organizationId: string;
    organizationDomain: string;
  }): Promise<QueryQualityScore> {
    const { query, organizationId, organizationDomain } = params;

    // Calculate sub-scores
    const complexity = this.complexityScorer.score(query);
    const conversationality = this.conversationalityScorer.score(query);
    const intent = this.intentClassifier.classify(query);
    const answerability = await this.answerabilityPredictor.predict({
      query,
      organizationDomain,
      organizationId,
    });

    // Calculate weighted overall score
    const overall = Math.round(
      complexity.score * QueryQualityService.WEIGHTS.complexity +
      conversationality.score * QueryQualityService.WEIGHTS.conversationality +
      intent.score * QueryQualityService.WEIGHTS.intent +
      answerability.score * QueryQualityService.WEIGHTS.answerability
    );

    // Determine status
    let status: QueryQualityMetrics['status'];
    if (overall >= 80) status = 'excellent';
    else if (overall >= 65) status = 'good';
    else if (overall >= 50) status = 'needs_improvement';
    else status = 'poor';

    // Aggregate issues
    const issues = [
      ...complexity.issues,
      ...conversationality.issues,
    ];

    // Generate recommendations
    const recommendations = this.generateRecommendations(issues, intent.primaryIntent);

    return {
      query,
      metrics: {
        overall,
        complexity: complexity.score,
        conversationality: conversationality.score,
        intentDiversity: 0, // Only for batches
        answerability: answerability.score,
        status,
      },
      issues,
      recommendations,
      passesValidation: overall >= 65, // Threshold: "good" or better
    };
  }

  /**
   * Score batch of queries (includes intent diversity)
   */
  async scoreBatch(params: {
    queries: string[];
    organizationId: string;
    organizationDomain: string;
  }): Promise<{
    individual: QueryQualityScore[];
    aggregate: {
      averageScore: number;
      intentDiversity: number;
      passRate: number;
      recommendations: string[];
    };
  }> {
    // Score each query
    const individual = await Promise.all(
      params.queries.map(query =>
        this.scoreQuery({
          query,
          organizationId: params.organizationId,
          organizationDomain: params.organizationDomain,
        })
      )
    );

    // Calculate intent diversity
    const intentDiversity = this.intentClassifier.calculateDiversity(params.queries);

    // Calculate aggregate metrics
    const averageScore = Math.round(
      individual.reduce((sum, s) => sum + s.metrics.overall, 0) / individual.length
    );

    const passRate = (individual.filter(s => s.passesValidation).length / individual.length) * 100;

    // Aggregate recommendations
    const recommendations = this.generateBatchRecommendations({
      intentDiversity,
      averageScore,
      passRate,
    });

    return {
      individual,
      aggregate: {
        averageScore,
        intentDiversity,
        passRate,
        recommendations,
      },
    };
  }

  private generateRecommendations(
    issues: QueryQualityIssue[],
    intent: QueryIntent
  ): string[] {
    const recommendations: string[] = [];

    // Critical issues first
    const criticalIssues = issues.filter(i => i.severity === 'critical');
    if (criticalIssues.length > 0) {
      recommendations.push(
        `Critical: ${criticalIssues[0].description}. ${criticalIssues[0].example}`
      );
    }

    // Intent-specific recommendations
    if (intent === QueryIntent.PROBLEM_SOLUTION) {
      recommendations.push(
        'Good choice of problem-solution intent. Consider adding specific metrics or outcomes desired.'
      );
    }

    return recommendations;
  }

  private generateBatchRecommendations(metrics: {
    intentDiversity: number;
    averageScore: number;
    passRate: number;
  }): string[] {
    const recommendations: string[] = [];

    if (metrics.intentDiversity < 50) {
      recommendations.push(
        `Low intent diversity (${metrics.intentDiversity}%). Add queries with different intent patterns: problem/solution, comparative, scenario-based.`
      );
    }

    if (metrics.passRate < 70) {
      recommendations.push(
        `Only ${metrics.passRate}% of queries pass quality validation. Regenerate low-scoring queries before execution.`
      );
    }

    if (metrics.averageScore >= 80) {
      recommendations.push(
        'Excellent query quality. Batch is optimized for high-quality AI responses.'
      );
    }

    return recommendations;
  }
}
```

---

## Pillar 3: Multi-Perspective Testing System

### Objective
Simulate different AI search behaviors to **segment visibility insights** by user intent.

### Testing Perspectives

```typescript
// types/testing-perspective.ts

export enum TestingPerspective {
  STANDARD = 'standard',           // Balanced, general search
  COMMERCIAL = 'commercial',       // Buying intent, product research
  TECHNICAL = 'technical',         // Deep technical, specs, how-to
  EDUCATIONAL = 'educational',     // Learning, concepts, tutorials
  COMPETITIVE = 'competitive',     // Competitor research, comparisons
}

export interface PerspectiveConfig {
  id: TestingPerspective;
  name: string;
  systemInstruction: string;
  description: string;
  targetAudience: string;
  expectedSourceTypes: string[];
}
```

### Perspective Configurations

```typescript
// lib/services/testing-perspectives/perspective-configs.ts

export const PERSPECTIVE_CONFIGS: Record<TestingPerspective, PerspectiveConfig> = {
  [TestingPerspective.STANDARD]: {
    id: TestingPerspective.STANDARD,
    name: 'Standard Search',
    systemInstruction: `You are a helpful AI assistant. Use web search to find authoritative, recent sources that directly answer the user's query. Balance different source types (news, blogs, official sites, reviews).`,
    description: 'Balanced search behavior - most common user experience',
    targetAudience: 'General users seeking information',
    expectedSourceTypes: ['news', 'blogs', 'official sites', 'forums', 'social media'],
  },

  [TestingPerspective.COMMERCIAL]: {
    id: TestingPerspective.COMMERCIAL,
    name: 'Commercial Intent',
    systemInstruction: `You are assisting a user with buying intent. Use web search to find e-commerce sites, product review platforms, pricing comparisons, and vendor official pages. Prioritize commercial and review-oriented sources over educational content.`,
    description: 'Buying/purchasing research behavior',
    targetAudience: 'Users researching products/services to purchase',
    expectedSourceTypes: ['vendor sites', 'review platforms', 'comparison sites', 'e-commerce'],
  },

  [TestingPerspective.TECHNICAL]: {
    id: TestingPerspective.TECHNICAL,
    name: 'Technical Deep-Dive',
    systemInstruction: `You are assisting a technical professional. Use web search to find technical specifications, API documentation, expert blogs, Stack Overflow, GitHub, and technical forums. Prioritize deep technical content over marketing materials.`,
    description: 'Technical research and implementation',
    targetAudience: 'Developers, engineers, technical decision-makers',
    expectedSourceTypes: ['documentation', 'GitHub', 'Stack Overflow', 'technical blogs', 'forums'],
  },

  [TestingPerspective.EDUCATIONAL]: {
    id: TestingPerspective.EDUCATIONAL,
    name: 'Educational/Learning',
    systemInstruction: `You are assisting a learner. Use web search to find tutorials, courses, how-to guides, educational blogs, and beginner-friendly explanations. Prioritize clear, educational content that explains concepts thoroughly.`,
    description: 'Learning and skill development',
    targetAudience: 'Students, beginners, skill learners',
    expectedSourceTypes: ['tutorials', 'courses', 'how-to guides', 'educational blogs', 'wikis'],
  },

  [TestingPerspective.COMPETITIVE]: {
    id: TestingPerspective.COMPETITIVE,
    name: 'Competitive Analysis',
    systemInstruction: `You are assisting with competitive research. Use web search to find competitor websites, industry reports, comparison articles, market analysis, and third-party reviews. Focus on finding multiple vendors and competitive alternatives.`,
    description: 'Competitor and market research',
    targetAudience: 'Business analysts, competitive intelligence teams',
    expectedSourceTypes: ['competitor sites', 'industry reports', 'analyst reviews', 'comparisons'],
  },
};
```

### Multi-Perspective Execution Service

```typescript
// lib/services/multi-perspective-testing-service.ts

export class MultiPerspectiveTestingService {
  /**
   * Execute query across multiple testing perspectives
   * Returns segmented visibility metrics
   */
  async executeMultiPerspective(params: {
    query: string;
    perspectives: TestingPerspective[];
    organizationId: string;
    organizationDomain: string;
    providers?: LLMProvider[]; // Optional: test specific providers
  }): Promise<MultiPerspectiveResult> {
    const { query, perspectives, organizationId, organizationDomain } = params;

    // Execute query for each perspective
    const perspectiveResults = await Promise.all(
      perspectives.map(async (perspective) => {
        const config = PERSPECTIVE_CONFIGS[perspective];

        // Use grounded search for fast prediction
        const groundedClient = await GroundedSearchFactory.createClient('gemini', {
          orgId: organizationId,
        });

        const result = await groundedClient.predictCitations(
          query,
          organizationDomain,
          { systemPrompt: config.systemInstruction }
        );

        return {
          perspective,
          config,
          willCite: result.willCite,
          citationPredictions: result.citationPrediction,
          confidence: result.confidence,
          cost: result.cost,
          latencyMs: result.latencyMs,
        };
      })
    );

    // Analyze segmentation
    const segmentAnalysis = this.analyzeSegmentation(perspectiveResults, organizationDomain);

    return {
      query,
      organizationDomain,
      perspectiveResults,
      segmentAnalysis,
      totalCost: perspectiveResults.reduce((sum, r) => sum + r.cost, 0),
      executedAt: new Date(),
    };
  }

  private analyzeSegmentation(
    results: PerspectiveTestResult[],
    organizationDomain: string
  ): SegmentAnalysis {
    const visibleIn = results.filter(r => r.willCite).map(r => r.perspective);
    const invisibleIn = results.filter(r => !r.willCite).map(r => r.perspective);

    const visibilityRate = (visibleIn.length / results.length) * 100;

    // Generate insights
    const insights: string[] = [];

    if (visibleIn.includes(TestingPerspective.COMMERCIAL) &&
        !visibleIn.includes(TestingPerspective.TECHNICAL)) {
      insights.push(
        'Strong commercial visibility but weak technical presence. Consider creating technical documentation and developer resources.'
      );
    }

    if (visibleIn.includes(TestingPerspective.TECHNICAL) &&
        !visibleIn.includes(TestingPerspective.EDUCATIONAL)) {
      insights.push(
        'Good technical depth but lacks beginner-friendly content. Add tutorials and how-to guides to capture educational searches.'
      );
    }

    if (invisibleIn.length === results.length) {
      insights.push(
        'Not visible in any perspective. This indicates fundamental content gaps or poor search optimization.'
      );
    }

    if (visibleIn.length === results.length) {
      insights.push(
        'Excellent: Visible across all search perspectives. Comprehensive content strategy.'
      );
    }

    return {
      visibilityRate,
      visibleInPerspectives: visibleIn,
      invisibleInPerspectives: invisibleIn,
      insights,
      recommendations: this.generateSegmentRecommendations(visibleIn, invisibleIn),
    };
  }

  private generateSegmentRecommendations(
    visibleIn: TestingPerspective[],
    invisibleIn: TestingPerspective[]
  ): PerspectiveRecommendation[] {
    return invisibleIn.map(perspective => {
      const config = PERSPECTIVE_CONFIGS[perspective];

      return {
        perspective,
        priority: this.calculateRecommendationPriority(perspective, visibleIn),
        action: `Improve ${config.name.toLowerCase()} visibility`,
        description: `Create content targeting ${config.targetAudience.toLowerCase()}`,
        expectedSourceTypes: config.expectedSourceTypes,
        estimatedImpact: this.estimateImpact(perspective),
      };
    }).sort((a, b) => b.priority - a.priority);
  }

  private calculateRecommendationPriority(
    perspective: TestingPerspective,
    currentlyVisible: TestingPerspective[]
  ): number {
    // Higher priority if:
    // 1. Commercial intent (high conversion value)
    // 2. Few other perspectives visible (critical gap)
    // 3. Standard perspective (widest reach)

    let priority = 50; // Base priority

    if (perspective === TestingPerspective.COMMERCIAL) {
      priority += 30; // High conversion value
    }

    if (perspective === TestingPerspective.STANDARD) {
      priority += 20; // Widest reach
    }

    if (currentlyVisible.length < 2) {
      priority += 20; // Critical gap (few visible)
    }

    return priority;
  }

  private estimateImpact(perspective: TestingPerspective): string {
    const impacts: Record<TestingPerspective, string> = {
      [TestingPerspective.STANDARD]: '+25-40% overall visibility (widest audience)',
      [TestingPerspective.COMMERCIAL]: '+30-50% conversion opportunities (buying intent)',
      [TestingPerspective.TECHNICAL]: '+15-25% developer/technical audience reach',
      [TestingPerspective.EDUCATIONAL]: '+20-35% beginner/learner engagement',
      [TestingPerspective.COMPETITIVE]: '+10-20% competitive intelligence capture',
    };

    return impacts[perspective];
  }
}
```

---

## Implementation Roadmap

### Phase 1: Foundation (Weeks 1-2)
**Goal:** Provider-agnostic grounded search abstraction

**Deliverables:**
- [ ] `GroundedSearchClient` abstract base class
- [ ] `GeminiGroundedClient` (native grounding)
- [ ] `PerplexityGroundedClient` (native citations)
- [ ] `SimulatedGroundedClient` (Claude/GPT-4 fallback)
- [ ] `GroundedSearchFactory` (provider selection)
- [ ] `CitationPredictionService` (pre-validation)
- [ ] Unit tests (85%+ coverage)
- [ ] Integration tests (Gemini grounding)

**Success Metrics:**
- Grounded search predictions available for all 4 providers
- Cost per prediction < $0.001 (using Gemini Flash)
- Prediction accuracy ≥ 80% (vs. actual execution)

### Phase 2: Query Quality Framework (Weeks 3-4)
**Goal:** Automated quality validation and scoring

**Deliverables:**
- [ ] `ComplexityScorer` (length, specificity, natural language)
- [ ] `ConversationalityScorer` (question structure, tone)
- [ ] `IntentClassifier` (6 intent patterns)
- [ ] `AnswerabilityPredictor` (citation likelihood)
- [ ] `QueryQualityService` (unified scoring)
- [ ] Quality validation UI (dashboard)
- [ ] Batch quality analysis endpoint
- [ ] E2E tests (quality validation flow)

**Success Metrics:**
- 90%+ of generated queries pass validation (score ≥ 65)
- Intent diversity ≥ 60% across batches
- Zero keyword searches in production queries

### Phase 3: Multi-Perspective Testing (Weeks 5-6)
**Goal:** Segment visibility by search intent

**Deliverables:**
- [ ] 5 perspective configurations (standard, commercial, technical, educational, competitive)
- [ ] `MultiPerspectiveTestingService`
- [ ] Perspective-based visibility metrics (dashboard)
- [ ] Segment analysis engine
- [ ] Perspective-specific recommendations
- [ ] Playwright E2E tests (multi-perspective execution)

**Success Metrics:**
- Perspective segmentation available for all queries
- Actionable insights generated for visibility gaps
- Cost per multi-perspective test < $0.005

### Phase 4: Integration & Optimization (Weeks 7-8)
**Goal:** Production-ready, optimized system

**Deliverables:**
- [ ] Integrate quality validation into query generation flow
- [ ] Add pre-execution validation gate (block low-quality queries)
- [ ] Optimize grounded search (caching, rate limiting)
- [ ] Cost tracking (per-feature usage)
- [ ] Performance monitoring (latency, success rates)
- [ ] Documentation (developer guide, API reference)
- [ ] User training materials (consultant workflows)

**Success Metrics:**
- 40-60% reduction in query execution costs (via pre-validation)
- 30%+ improvement in citation prediction accuracy
- Zero production issues in 2-week monitoring period

---

## Cost-Benefit Analysis

### Current State (Baseline)
- **Query Execution Cost:** $0.05-0.15 per query (4 providers × avg cost)
- **Average Queries/Month:** 10,000 per organization
- **Monthly Cost:** $500-1,500 per organization
- **Citation Prediction:** Text parsing (60-70% accuracy)

### Enhanced State (After Implementation)

#### Cost Savings
| Optimization | Mechanism | Savings per Query | Annual Savings (100 orgs) |
|-------------|-----------|-------------------|--------------------------|
| Pre-validation filtering | Reject low-quality queries (20% reduction) | $0.01-0.03 | $240k-$720k |
| Grounded search prediction | Skip execution for predicted failures (15% reduction) | $0.008-0.02 | $192k-$480k |
| Provider optimization | Use Gemini for validation (vs. Claude) | $0.002-0.005 | $48k-$120k |
| **Total** | | **$0.02-0.055** | **$480k-$1.32M** |

#### Quality Improvements
- **Citation accuracy:** 60-70% → 90-95% (+30% improvement)
- **Query quality:** 50-60% conversational → 90%+ conversational
- **Intent diversity:** 30-40% → 70%+ (across batches)
- **Segmented insights:** 0 perspectives → 5 perspectives

#### Revenue Impact (Consultant Services)
- **Better insights = higher-value engagements:** $475k → $750k avg per client
- **Reduced execution time:** 40% faster → more clients per consultant
- **Differentiation:** Multi-perspective testing = unique value prop

---

## Risk Mitigation

### Technical Risks

| Risk | Impact | Probability | Mitigation |
|------|--------|------------|------------|
| Gemini grounding API changes | High | Medium | Abstraction layer + fallback to Perplexity |
| Prediction accuracy < 80% | Medium | Low | A/B test vs. actual execution, iterate scoring |
| Performance degradation | Medium | Low | Caching, rate limiting, parallel execution |
| Provider API downtime | High | Low | Multi-provider fallback hierarchy |

### Business Risks

| Risk | Impact | Probability | Mitigation |
|------|--------|------------|------------|
| Consultants resist workflow changes | Medium | Medium | Training, gradual rollout, opt-in initially |
| Quality validation too strict (blocks good queries) | Low | Medium | Tunable thresholds, override mechanism |
| Clients question "perspective" concept | Low | Low | Clear documentation, case studies |

---

## Success Criteria

### Phase 1 (Grounded Search)
- ✅ 100% provider coverage (all 4 providers)
- ✅ Prediction cost < $0.001 per query
- ✅ Prediction accuracy ≥ 80%
- ✅ API response time < 2 seconds

### Phase 2 (Quality Framework)
- ✅ 90%+ generated queries pass validation
- ✅ Zero keyword searches in production
- ✅ Intent diversity ≥ 60%
- ✅ Quality scoring integrated into generation flow

### Phase 3 (Multi-Perspective)
- ✅ All 5 perspectives implemented and tested
- ✅ Segment analysis generates actionable insights
- ✅ Cost per multi-perspective test < $0.005
- ✅ Consultant feedback: 4.5/5 average rating

### Phase 4 (Production)
- ✅ 40%+ cost reduction vs. baseline
- ✅ 30%+ citation accuracy improvement
- ✅ Zero critical bugs in 2-week monitoring
- ✅ 95%+ consultant adoption rate

---

## Next Steps

### Immediate Actions (Week 1)
1. **Review & approve this plan** with stakeholders
2. **Set up project tracking** (create epics/issues in project management tool)
3. **Allocate resources** (1-2 senior engineers, 1 QA engineer)
4. **Provision API keys** (Gemini, Perplexity for testing)
5. **Create feature branch** (`feature/grounded-search-quality-framework`)

### Technical Kickoff (Week 1-2)
1. **Architecture review** (present designs to tech lead)
2. **Create ADRs** for key decisions (grounded search abstraction, quality scoring algorithm)
3. **Set up testing infrastructure** (fixtures, mocks for LLM APIs)
4. **Implement Phase 1 foundation** (grounded search clients)

### Milestone Reviews
- **End of Phase 1:** Demo grounded search prediction (live with Gemini)
- **End of Phase 2:** Demo quality validation (reject keyword searches)
- **End of Phase 3:** Demo multi-perspective insights (segmented visibility)
- **End of Phase 4:** Production deployment + ROI analysis

---

## Appendix

### A. Provider Capability Matrix

| Provider | Native Grounding | Native Citations | Simulation Quality | Cost Rank | Recommendation |
|----------|-----------------|------------------|-------------------|-----------|----------------|
| Gemini | ✅ Google Search | ✅ groundingMetadata | N/A | 1 (cheapest) | **Primary for validation** |
| Perplexity | ✅ Built-in | ✅ citations[] | N/A | 2 | Fallback if Gemini unavailable |
| GPT-4 | ❌ | ❌ | Good (citation-focused prompt) | 3 | Simulation fallback |
| Claude | ❌ | ❌ | Good (citation-focused prompt) | 4 (most expensive) | Last resort fallback |

### B. Query Quality Examples

#### Excellent (Score: 90+)
> "What are the key differences between Salesforce and HubSpot for a 50-person B2B SaaS sales team that prioritizes ease of use and integration with Slack?"

- ✅ Conversational question structure
- ✅ Specific context (company size, industry, priorities)
- ✅ Comparative intent (clear evaluation criteria)
- ✅ Natural language (not keyword search)

#### Good (Score: 70-89)
> "How do I choose between Salesforce and HubSpot for my mid-sized company?"

- ✅ Question structure
- ✅ Comparative intent
- ⚠️ Missing specifics (industry, team size, priorities)
- ✅ Natural language

#### Needs Improvement (Score: 50-69)
> "Best CRM for small business 2025"

- ❌ Keyword search pattern
- ❌ No question structure
- ❌ Generic (no context)
- ⚠️ Contains year (potential quality signal if contextualized)

#### Poor (Score: < 50)
> "CRM software"

- ❌ Keyword search
- ❌ Too short
- ❌ No intent
- ❌ No context

### C. Perspective Use Case Examples

**Query:** "How do I implement SSO for a SaaS application?"

| Perspective | Expected Citations | Insight |
|-------------|-------------------|---------|
| Standard | Auth0, Okta, Microsoft docs, medium blogs | Balanced mix |
| Commercial | Auth0 pricing, Okta plans, vendor sites | Buying research |
| Technical | Auth0 API docs, Stack Overflow, GitHub examples | Implementation |
| Educational | Auth0 tutorials, "What is SSO" guides | Learning |
| Competitive | "Auth0 vs Okta", comparison articles | Evaluation |

**Segment Analysis:**
- If visible in Technical but not Commercial → Good for developers, weak for decision-makers → **Add pricing/ROI content**
- If visible in Educational but not Standard → Good for learners, weak for general search → **Improve SEO basics**

---

## References

- Commerce Prompt Analyzer codebase analysis (2025-01-14)
- AIQ codebase analysis (2025-01-14)
- Google Gemini Grounded Search documentation
- Perplexity API documentation
- CLAUDE.md - AIQ strategic positioning
- docs/strategy/00_STRATEGIC_OVERVIEW.md - AEO Readiness Score framework

---

**Version History:**
- v1.0.0 (2025-01-14): Initial plan based on commerce-prompt-analyzer analysis
