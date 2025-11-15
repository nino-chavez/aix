# Query Execution & Response Evaluation: Gap Analysis
**AIQ vs Prompt Analyzer Comparison**

**Date:** 2025-11-15
**Status:** Analysis Complete - Roadmap Needed
**Priority:** HIGH (Completes the full workflow after Phase 1-3 query generation enhancements)

---

## Executive Summary

**Key Finding:** We've enhanced query **generation** (Phases 1-3) but AIQ's query **execution** and **evaluation** capabilities are already superior to Prompt Analyzer.

**Strategic Decision:**
- ✅ **Keep AIQ's execution infrastructure** (multi-LLM, parallel processing, cost tracking)
- ✅ **Keep AIQ's evaluation framework** (response quality scoring, citation verification)
- 🔄 **Enhance with Prompt Analyzer's testing perspective concept** (already implemented in Phase 3!)

**No migration needed** - We already have better execution. Focus on integrating Phase 1-3 enhancements.

---

## 1. Query Execution Capabilities

### AIQ's Current Execution (SUPERIOR)

**File:** `app/actions/queries.ts`

**Architecture:**
```typescript
// Multi-provider parallel execution
executeQuery(request: {
  queryText: string,
  providers: LLMProvider[],  // Multiple providers simultaneously
  webSearchConfig?: { ... }   // Fine-grained control
})

executeBatch(request: {
  queries: string[],          // Batch processing
  providers: LLMProvider[],
  batchName?: string
})
```

**Supported Providers:**
- ✅ Claude (with web search via Citations API)
- ✅ GPT-4 (via OpenAI)
- ✅ Gemini (with native grounding)
- ✅ Perplexity (specialized search)

**Execution Features:**
1. **Parallel Multi-LLM Processing** (`lib/services/llm-batch-processor.ts`)
   - Execute same query across 4 providers simultaneously
   - Automatic cost tracking per provider
   - Latency measurement per response
   - Citation extraction for each provider

2. **Budget & Rate Limiting** (Lines 134-185)
   - Pre-execution cost estimation
   - Per-provider budget checks (hard/soft enforcement)
   - Rate limiting (100 queries/hour, 1000/day)
   - Workspace and org-level budget controls

3. **Web Search Integration**
   - Claude: Citations API with configurable max searches
   - Gemini: Native grounding search
   - Fine-grained per-provider config

4. **Real-time Tracking** (Lines 242-317)
   - Query volume tracking (fire-and-forget)
   - Brand mention extraction (background processing)
   - Brand alert checking (automated notifications)
   - Budget alert triggers

5. **Database Persistence** (`lib/services/llm-database-service.ts`)
   - Full response storage
   - Citation extraction and storage
   - Query metadata (persona, journey stage)
   - Provider-specific response IDs

**Score: 9/10** ⭐

### Prompt Analyzer's Execution (BASIC)

**File:** `/wip/commerce-prompt-analyzer/services/geminiService.ts`

**Architecture:**
```typescript
// Single provider, sequential execution
testPromptWithGrounding(
  prompt: string,
  systemInstruction: string
): Promise<GroundingSource[]>
```

**Supported Providers:**
- ❌ Gemini only (single provider)
- ❌ No Claude support
- ❌ No GPT-4 support
- ❌ No Perplexity support

**Execution Features:**
1. **Sequential Testing**
   - One prompt at a time
   - No batch processing
   - No parallel execution

2. **No Budget/Rate Limiting**
   - No cost tracking
   - No rate limiting
   - No budget controls

3. **Limited Web Search**
   - Gemini grounding only
   - No provider choice
   - No configuration options

4. **No Persistence**
   - In-memory results only
   - No database storage
   - No historical tracking

**Score: 4/10**

---

## 2. Response Evaluation Capabilities

### AIQ's Current Evaluation (COMPREHENSIVE)

**File:** `lib/services/response-quality-service.ts`

**Evaluation Framework:**
```typescript
interface ResponseQualityScore {
  overallScore: number; // 0-100
  grade: 'excellent' | 'good' | 'fair' | 'poor';

  // Component scores (0-100 each)
  completeness: number;
  relevance: number;
  structure: number;
  citationQuality: number;

  // Detailed metrics
  metrics: {
    wordCount, sentenceCount, paragraphCount
    hasIntroduction, hasConclusion
    citationCount, avgCitationQuality
    readabilityScore, keywordDensity
  }

  // Actionable insights
  strengths: string[]
  weaknesses: string[]
  recommendations: string[]
}
```

**Scoring Algorithms:**

1. **Completeness (30% weight)** - Lines 170-210
   - Word count analysis (threshold: 100-500 words optimal)
   - Paragraph structure check
   - Introduction/conclusion detection
   - Coverage of query keywords

2. **Relevance (30% weight)** - Lines 140-168
   - Keyword density calculation
   - Query term matching
   - Semantic alignment (heuristic)

3. **Structure (20% weight)** - Lines 215-240
   - Paragraph count
   - Sentence length distribution
   - Readability (Flesch Reading Ease approximation)
   - Formatting quality

4. **Citation Quality (20% weight)** - Lines 245-280
   - Citation count evaluation
   - Source quality heuristics
   - Domain authority indicators

**Additional Services:**

1. **Citation Quality Scoring** (`lib/services/citation-quality-scoring-service.ts`)
   - Authority assessment
   - Recency evaluation
   - Relevance matching

2. **Response Comparison** (`lib/services/response-comparison-service.ts`)
   ```typescript
   interface ResponseComparison {
     similarity: number; // Overall similarity (0-100)
     citationOverlap: number; // Shared citations %
     uniqueCitations: Array<{ provider, citations }>
     sharedCitations: Array<{ url, domain }>
     providerDifferences: Array<{ provider, uniquePoints }>
   }
   ```

3. **AEO Score Service** (`lib/services/aeo-score-service.ts`)
   - Visibility Score (30%)
   - Content Readiness (25%)
   - Data Quality (25%)
   - AI Optimization (20%)

**Score: 8/10** ⭐

### Prompt Analyzer's Evaluation (MINIMAL)

**Testing Logic:** Simple found/not-found binary

```typescript
type TestStatus = 'untested' | 'testing' | 'found' | 'not-found' | 'error'

interface TestResult {
  status: TestStatus;
  sources?: GroundingSource[];
}
```

**Evaluation Features:**
1. ✅ **Binary answerability** - Does the prompt return grounded results?
2. ✅ **Source extraction** - Basic grounding source URLs
3. ❌ **No quality scoring** - Just found vs not found
4. ❌ **No comparison** - Can't compare across engines
5. ❌ **No metrics** - No quantitative evaluation

**Score: 3/10**

---

## 3. Testing & Comparison Capabilities

### AIQ's Testing Features (GOOD)

**Multi-Perspective Testing (Phase 3 - JUST IMPLEMENTED!)**

**File:** `lib/services/testing-perspectives/multi-perspective-testing-service.ts`

```typescript
enum TestingPerspective {
  STANDARD = 'standard',
  COMMERCIAL = 'commercial',
  TECHNICAL = 'technical',
  EDUCATIONAL = 'educational',
  COMPETITIVE = 'competitive'
}

executeMultiPerspective({
  query: string,
  perspectives?: TestingPerspective[],
  provider?: LLMProvider
}): Promise<MultiPerspectiveResult>
```

**This is EXACTLY what Prompt Analyzer does with their "engines"!**

Prompt Analyzer:
```typescript
gemini_grounded   → AIQ: STANDARD perspective
competitor_ai     → AIQ: COMMERCIAL perspective
technical_ai      → AIQ: TECHNICAL perspective
```

**AIQ has MORE perspectives and BETTER provider support:**
- ✅ 5 perspectives vs 3 engines
- ✅ Works with Claude, GPT-4, Gemini, Perplexity
- ✅ Prompt Analyzer only has Gemini

**Additional Testing:**

1. **Response Comparison Service**
   - Cross-provider similarity analysis
   - Citation overlap detection
   - Unique insights extraction

2. **A/B Testing** (Placeholder - `docs/strategy/15_AGENTIC_INTELLIGENCE_ROADMAP.md`)
   - Prompt variation testing framework mentioned
   - Not yet implemented (future enhancement)

**Score: 7/10** ⭐ (8/10 after Phase 3 integration)

### Prompt Analyzer's Testing (CONCEPT ONLY)

**Engine System:**
```typescript
const ENGINES = {
  gemini_grounded: {
    systemInstruction: 'Standard balanced search...'
  },
  competitor_ai: {
    systemInstruction: 'Find competitors and review sites...'
  },
  technical_ai: {
    systemInstruction: 'Find technical docs and forums...'
  }
}
```

**Testing Features:**
1. ✅ **Concept:** Different "perspectives" via system instructions
2. ❌ **Limitation:** Gemini only (no multi-provider)
3. ❌ **No comparison:** Can't test all 3 simultaneously
4. ❌ **No metrics:** Just sources, no quality scores

**Score: 5/10** (Good concept, limited implementation)

---

## 4. What We Should Adopt from Prompt Analyzer

### Already Implemented ✅

1. **Multi-Perspective Testing** (Phase 3)
   - We implemented this as `TestingPerspective` enum
   - Better than Prompt Analyzer (5 perspectives vs 3)
   - Works across all providers, not just Gemini

### Consider Adopting 🔄

1. **Simplified Testing UI/UX**
   - Prompt Analyzer has nice visual status indicators:
     - 🔵 Untested
     - 🟡 Testing
     - 🟢 Found
     - 🔴 Not Found
   - Could enhance our QueryExecutionForm component

2. **Test Results Summary Component**
   - They have a clean summary view showing:
     - Total prompts tested
     - Success rate by engine
     - Quick visual overview
   - Could add to our analytics dashboard

### Don't Need ❌

1. **Single-provider execution** - We have multi-LLM
2. **Binary found/not-found** - We have quality scoring
3. **Sequential testing** - We have parallel batch processing
4. **In-memory results** - We have full persistence

---

## 5. Integration Roadmap

### Phase 4: Execution & Evaluation Integration
**Timeline:** 2 weeks
**Goal:** Integrate Phases 1-3 query generation with existing execution

#### Week 1: Query Generation → Execution Pipeline

**Files to modify:**
1. `app/actions/queries.ts`
   - Add `queryGenerationMode` parameter to `executeQuery()`
   - Add `queryGenerationMode` parameter to `executeBatch()`
   - Store mode metadata in database

2. `components/dashboard/execute/QueryExecutionForm.tsx`
   - Add mode selector UI (Simple/Default/Rich/Premium)
   - Show cost estimates per mode
   - Display quality scores for Rich mode
   - Show perspective insights for Premium mode

3. `lib/services/llm-database-service.ts`
   - Add `query_generation_mode` column to `llm_queries` table
   - Store quality assessment metadata
   - Store perspective test results

**Implementation:**
```typescript
// Enhanced executeQuery with generation modes
export async function executeQuery(request: {
  queryText: string;
  providers: LLMProvider[];
  queryGenerationMode?: QueryGenerationMode; // NEW
  qualityThreshold?: number; // For Rich/Premium modes
  perspectives?: TestingPerspective[]; // For Premium mode
}) {
  // Existing budget/rate limit checks...

  // NEW: If Rich or Premium mode, validate query quality first
  if (mode === 'rich' || mode === 'premium') {
    const qualityService = new QueryQualityService();
    const assessment = await qualityService.assessQuery(queryText);

    if (assessment.overallScore < qualityThreshold) {
      return {
        success: false,
        error: `Query quality too low (${assessment.overallScore}/100). ` +
               `Issues: ${assessment.issues.join(', ')}`
      };
    }
  }

  // Execute query (existing logic)...

  // NEW: If Premium mode, run multi-perspective testing
  if (mode === 'premium' && perspectives) {
    const perspectiveService = new MultiPerspectiveTestingService();
    const perspectiveResults = await perspectiveService.executeMultiPerspective({
      query: queryText,
      perspectives,
      organizationId,
      organizationDomain
    });

    // Store perspective insights in metadata
  }
}
```

#### Week 2: UI Enhancements & Testing

**Components to create:**

1. `components/dashboard/execute/QueryModeSelector.tsx`
   ```typescript
   interface QueryModeSelectorProps {
     selectedMode: QueryGenerationMode;
     onChange: (mode: QueryGenerationMode) => void;
     showCostEstimate?: boolean;
   }
   ```

2. `components/dashboard/execute/QueryQualityIndicator.tsx`
   ```typescript
   interface QueryQualityIndicatorProps {
     assessment: QueryQualityAssessment;
     threshold: number;
   }
   ```

3. `components/dashboard/execute/PerspectiveResultsPanel.tsx`
   ```typescript
   interface PerspectiveResultsPanelProps {
     results: MultiPerspectiveResult;
   }
   ```

**Dashboard Updates:**

1. `app/dashboard/analytics/page.tsx`
   - Add mode breakdown metrics
   - Show quality score trends
   - Display perspective visibility patterns

2. `components/dashboard/analytics/QueryDetailView.tsx`
   - Show generation mode used
   - Display quality assessment
   - Show perspective test results

---

## 6. Summary & Recommendations

### Current State Assessment

| Capability | AIQ Score | Prompt Analyzer Score | Winner |
|------------|-----------|----------------------|--------|
| **Query Generation** | 6/10 → **9/10** (after Phases 1-3) | 9/10 | 🔄 **AIQ (enhanced)** |
| **Query Execution** | **9/10** | 4/10 | ✅ **AIQ** |
| **Response Evaluation** | **8/10** | 3/10 | ✅ **AIQ** |
| **Multi-Perspective Testing** | **8/10** (Phase 3) | 5/10 | ✅ **AIQ** |
| **Overall Workflow** | **8.25/10** | 5.25/10 | ✅ **AIQ** |

### Strategic Decision

**KEEP AIQ's execution and evaluation infrastructure.**

We've successfully enhanced the weakest part (query generation) while preserving our strengths (execution, evaluation, multi-provider support).

### Next Steps

1. ✅ **Complete Phase 3 integration** (multi-perspective testing service)
2. 🔄 **Phase 4: Connect generation → execution** (2 weeks)
3. 🔄 **Phase 5: UI/UX enhancements** (1 week)
4. 🔄 **Phase 6: Analytics dashboard updates** (1 week)

**Total Timeline:** 4 weeks to production-ready unified platform

---

## Appendix: File Reference

### AIQ Key Files

**Execution:**
- `app/actions/queries.ts` - Main execution logic
- `lib/services/llm-batch-processor.ts` - Parallel processing
- `lib/api/llm-client-factory.ts` - Provider abstraction
- `lib/api/claude-client.ts` - Claude with Citations
- `lib/api/gemini-llm-client.ts` - Gemini grounding
- `lib/api/gpt4-client.ts` - GPT-4 integration
- `lib/api/perplexity-client.ts` - Perplexity search

**Evaluation:**
- `lib/services/response-quality-service.ts` - Quality scoring
- `lib/services/response-comparison-service.ts` - Cross-provider comparison
- `lib/services/citation-quality-scoring-service.ts` - Citation evaluation
- `lib/services/aeo-score-service.ts` - AEO framework

**Query Generation (Phases 1-3):**
- `lib/services/grounded-search/` - Phase 1: Grounded search
- `lib/services/query-quality/` - Phase 2: Quality framework
- `lib/services/testing-perspectives/` - Phase 3: Multi-perspective

### Prompt Analyzer Reference Files

**Execution:**
- `/wip/commerce-prompt-analyzer/services/geminiService.ts` - Basic Gemini calls

**Evaluation:**
- `/wip/commerce-prompt-analyzer/types.ts` - Simple found/not-found

**Testing:**
- `/wip/commerce-prompt-analyzer/components/TestResultsSummary.tsx` - UI concept

---

**Conclusion:** We already have superior execution and evaluation. Focus on Phase 4 integration to complete the enhancement cycle.
