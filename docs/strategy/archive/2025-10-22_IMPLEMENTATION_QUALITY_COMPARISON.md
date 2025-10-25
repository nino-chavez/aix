# Implementation Quality Comparison: AIQ vs SemanticIQ

**Date:** 2025-10-22
**Purpose:** Deep dive into overlapping features to determine which implementation is superior
**Decision:** Keep AIQ stack, enhance with SemanticIQ's better implementations

---

## Methodology

For each overlapping feature:
1. **Compare implementation sophistication**
2. **Identify which version is more robust**
3. **Determine what AIQ should adopt from SemanticIQ**
4. **Create enhancement plan**

---

## Feature 1: Query Generation (LLM-Based)

### AIQ Implementation

**File:** `lib/services/llm-generator.ts`

**Approach:**
```typescript
// Input: Persona + business context
// Output: 10-20 queries
// Model: Gemini Flash

const prompt = `Generate ${count} search queries for a ${personaTitle}
Business Context: ${context.businessContext}
Industry: ${context.industry}

Requirements:
- NO brand names
- Focus on problems/challenges
- Natural language
- Mix awareness/consideration/decision stages

Return ONLY queries, numbered 1-${count}.`
```

**Strengths:**
- ✅ Persona-based generation (WHO is searching)
- ✅ Brand detection (validates no brand mentions)
- ✅ Cost tracking integrated
- ✅ TypeScript type safety

**Weaknesses:**
- ❌ Simple prompt (just numbered list)
- ❌ No taxonomy context in prompt
- ❌ No keyphrase extraction
- ❌ Journey stage classification is INFERRED after generation (keyword matching)
- ❌ No cross-stage variation (doesn't intentionally generate queries for adjacent stages)
- ❌ Single variation per topic

**Quality Score:** 6/10 (works but basic)

---

### SemanticIQ Implementation

**Files:** `app/adapters/query_expansion.py`, `app/adapters/prompt_generator.py`

**Approach:**
```python
# Step 1: Semantic expansion (primary method)
expansion_prompt = f"""Transform search queries into natural, conversational prompts.

Context:
- Funnel stage: {funnel}
- User intent: {intent}
- Key topics: {', '.join(keyphrases[:5])}

Task: For each keyphrase, generate {n_per_keyphrase} semantically diverse queries that:
1. Reflect different user knowledge levels (beginner to expert)
2. Capture different question types (what, how, why, which, should)
3. Include related terms and synonyms
4. Match the {funnel} stage and {intent} intent

Output format (one query per line):
[keyphrase_number]. [query]"""

# Step 2: Transform to natural prompts
system_prompt = f"""Transform search queries into natural, conversational prompts.

Rules:
1. Add realistic persona/situation details
2. Use casual, conversational language (lowercase "i", contractions)
3. Match funnel stage:
   - awareness: "i've heard about...", "what is..."
   - consideration: "i'm trying to decide...", "which one..."
   - evaluation: "i'm looking at...", "how does X compare..."
4. Keep core question intact but make it natural
5. Return {variations_per_query} variations per query

Output: JSON array of variations"""

# Step 3: Cross-stage variation
allocation = distribute_cross_stage_allocation(
    primary_funnel="awareness",
    cross_stage_ratio=0.2  # 20% from adjacent stages
)
# Result: 80% awareness, 20% consideration queries
```

**Strengths:**
- ✅ Content-based generation (WHAT content we have)
- ✅ Rich taxonomy context (funnel + intent + type)
- ✅ Keyphrase extraction (ML-based)
- ✅ Journey stage classification DURING generation (not after)
- ✅ Cross-stage variation (intentionally tests content across buyer journey)
- ✅ Multiple variations per query (2-3 variations for diversity)
- ✅ Natural prompt transformation (makes queries sound human)
- ✅ Batch processing with error handling
- ✅ Deduplication using semantic similarity (not just text matching)
- ✅ Template gap-filling (optional systematic coverage)

**Weaknesses:**
- ⚠️ Python-specific (but logic is portable)
- ⚠️ Uses embeddings for deduplication (can be replaced with LLM)

**Quality Score:** 9/10 (sophisticated, production-grade)

---

### Winner: SemanticIQ ⭐

**What AIQ Should Adopt:**

1. **Rich Taxonomy Context**
```typescript
// Before (AIQ)
const prompt = `Generate queries for a ${personaTitle}`

// After (adopt from SIQ)
const prompt = `Generate queries for a ${personaTitle}

Context:
- Funnel stage: ${funnelStage}  // awareness/consideration/decision
- User intent: ${intent}         // learn_concept/compare_options/evaluate_solution
- Key topics: ${keyphrases.join(', ')}

Generate queries that match this funnel stage and intent.`
```

2. **Natural Prompt Transformation**
```typescript
// Add second LLM call to transform search-style queries into conversational prompts
async function transformToNaturalPrompts(queries: string[], taxonomy: Taxonomy) {
  const prompt = `Transform these search queries into natural, conversational prompts
  that sound like real people typing into ChatGPT.

  Funnel stage: ${taxonomy.funnelStage}

  Rules:
  1. Add realistic persona details
  2. Use casual language (lowercase "i", contractions like "i'm", "don't")
  3. Match the ${taxonomy.funnelStage} stage:
     - awareness: "i've heard about...", "what is..."
     - consideration: "i'm trying to decide...", "which one..."
     - decision: "i'm about to buy...", "any concerns with..."

  Queries:
  ${queries.map((q, i) => `${i+1}. ${q}`).join('\n')}

  Return JSON array of natural prompts.`

  return await claude.messages.create({ ... })
}
```

3. **Cross-Stage Variation**
```typescript
// Test content across buyer journey stages
interface StageAllocation {
  primary: { stage: 'awareness', count: 64 }    // 80%
  adjacent: { stage: 'consideration', count: 16 } // 20%
}

// Generate queries for both stages to test content performance across journey
```

4. **Multiple Variations**
```typescript
// Generate 2-3 variations per topic for diversity
async function generateQueryVariations(topic: string, count: number = 3) {
  const prompt = `Generate ${count} diverse variations of queries about: ${topic}

  Make each variation focus on different aspects:
  - Variation 1: General/basic question
  - Variation 2: Specific/technical question
  - Variation 3: Problem-focused question`
}
```

5. **Deduplication Strategy**
```typescript
// Hybrid approach: exact first, then semantic/LLM-based
async function deduplicateHybrid(queries: string[]) {
  // Step 1: Exact text matching (free, fast)
  const exactUnique = deduplicateExact(queries)

  // Step 2: LLM-based semantic deduplication
  const prompt = `Review these queries and identify which are semantically duplicate:
  ${exactUnique.map((q, i) => `${i+1}. ${q}`).join('\n')}

  Return JSON: { unique: [indices], duplicate_groups: [[i, j, k]] }`

  // OR use embeddings if query count > 100
}
```

---

## Feature 2: Citation Parsing

### AIQ Implementation

**File:** `lib/parsers/citation-parser.ts`

**Approach:**
```typescript
class CitationParser {
  static readonly PATTERNS = {
    markdown: /\[([^\]]+)\]\(([^)]+)\)/g,
    numbered: /\[(\d+)\]/g,
    url: /https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b/gi,
    footnote: /\^?\[([^\]]+)\]:\s*(https?:\/\/[^\s]+)/g,
  }

  static parse(responseText: string): ParsedCitation[] {
    // Extract markdown links
    // Extract plain URLs
    // Extract footnotes
    // Deduplicate by URL
    // Sort by position
  }
}
```

**Strengths:**
- ✅ Handles multiple citation formats
- ✅ Extracts domain, title, snippet, position
- ✅ Deduplicates citations
- ✅ TypeScript type safety

**Weaknesses:**
- ❌ Regex-only (might miss some formats)
- ❌ No confidence scoring
- ❌ No context extraction beyond snippet

**Quality Score:** 7/10 (solid but basic)

---

### SemanticIQ Implementation

**File:** `app/utils/citation_parser.py`

**Approach:**
```python
# Handles both:
# 1. Regex-based extraction (same as AIQ)
# 2. OpenAI API citation extraction (structured)

def parse_citations(response: dict) -> List[Citation]:
    """Extract citations from OpenAI API response."""
    citations = []

    # Method 1: Parse from message.citations field
    message_citations = response.get('choices', [{}])[0].get('message', {}).get('citations', [])

    # Method 2: Parse from annotations
    annotations = response.get('choices', [{}])[0].get('message', {}).get('annotations', [])

    # Method 3: Fallback to regex (same as AIQ)

    # Normalize and deduplicate
    return citations
```

**Strengths:**
- ✅ Multi-method extraction (API-native + regex fallback)
- ✅ Structured citation data from API
- ✅ Full response text preservation
- ✅ Prompt tracking (knows which query generated which citation)

**Weaknesses:**
- ⚠️ OpenAI-specific API fields (not portable to other providers)

**Quality Score:** 8/10 (more robust)

---

### Winner: Tie (Different Strengths)

**What AIQ Should Adopt:**

1. **Provider-Specific Citation Extraction**
```typescript
// Add provider-specific parsers for better accuracy

class ClaudeCitationParser {
  static parse(response: AnthropicMessage): Citation[] {
    // Claude-specific: check for citation metadata
    const citations = response.content
      .filter(block => block.type === 'tool_use' && block.name === 'search')
      .map(extractCitation)

    // Fallback to regex
    return citations.length > 0 ? citations : CitationParser.parse(response.text)
  }
}

class OpenAICitationParser {
  static parse(response: OpenAICompletion): Citation[] {
    // OpenAI-specific: message.citations field
    const structuredCitations = response.choices[0]?.message?.citations || []

    // Fallback to regex
    return structuredCitations.length > 0
      ? structuredCitations
      : CitationParser.parse(response.text)
  }
}
```

2. **Prompt Tracking**
```typescript
interface ParsedCitation {
  url: string
  domain: string
  title: string
  position: number

  // Add these from SIQ
  prompt: string           // Which query generated this?
  response_text: string    // Full response context
  confidence?: number      // How confident are we this is a citation?
}
```

**Enhancement Priority:** Medium (current parser works, but these additions improve data quality)

---

## Feature 3: Journey Stage Classification

### AIQ Implementation

**File:** `lib/services/llm-generator.ts` (lines 117-148)

**Approach:**
```typescript
private inferJourneyStage(query: string): JourneyStage {
  const lowerQuery = query.toLowerCase()

  // Decision stage keywords
  if (lowerQuery.includes('compare') ||
      lowerQuery.includes('best') ||
      lowerQuery.includes('vs')) {
    return 'decision'
  }

  // Consideration stage keywords
  if (lowerQuery.includes('how to') ||
      lowerQuery.includes('strategies')) {
    return 'consideration'
  }

  // Default: awareness
  return 'awareness'
}
```

**Strengths:**
- ✅ Fast (no API call)
- ✅ Zero cost

**Weaknesses:**
- ❌ Keyword-based heuristics (fragile)
- ❌ Limited accuracy
- ❌ No confidence scoring
- ❌ Hard to extend (need to manually add keywords)

**Quality Score:** 4/10 (basic heuristic)

---

### SemanticIQ Implementation

**Files:** `app/adapters/query_expansion.py` (classification during generation), `app/adapters/taxonomy_classifier.py`

**Approach:**
```python
# Method 1: Classification during generation (best)
expansion_prompt = f"""Generate queries that match:
- Funnel stage: {funnel}
- User intent: {intent}

Match the {funnel} stage:
- awareness: general questions, exploring ("what is...", "i've heard...")
- consideration: comparing solutions ("i'm trying to decide...", "which...")
- evaluation: specific questions ("i'm looking at...", "how does X compare...")
"""
# Queries are already classified by design!

# Method 2: Post-generation classification (if needed)
def classify_taxonomy(text: str) -> Dict:
    prompt = f"""Classify this text by buyer journey:

    Text: {text}

    Return JSON:
    {{
      "funnel": "awareness|consideration|evaluation|purchase|post_purchase",
      "intent": "learn_concept|solve_problem|compare_options|evaluate_solution|optimize_usage",
      "confidence": 0.0-1.0
    }}"""

    return llm_classify(prompt)
```

**Strengths:**
- ✅ LLM-based (accurate)
- ✅ Classification during generation (no post-processing)
- ✅ Confidence scoring
- ✅ Rich taxonomy (funnel + intent, not just funnel)
- ✅ Easy to extend (just update prompt)

**Weaknesses:**
- ⚠️ Costs $0.005 per query (minimal but non-zero)
- ⚠️ Slightly slower

**Quality Score:** 9/10 (production-grade)

---

### Winner: SemanticIQ ⭐⭐

**What AIQ Should Adopt:**

1. **LLM-Based Classification**
```typescript
async function classifyJourneyStage(query: string): Promise<{
  stage: JourneyStage
  intent: UserIntent
  confidence: number
}> {
  const prompt = `Classify this search query by buyer journey:

Query: "${query}"

Return JSON:
{
  "funnel_stage": "awareness|consideration|decision|retention",
  "user_intent": "learn_concept|solve_problem|compare_options|evaluate_solution|implement",
  "confidence": 0.0-1.0,
  "reasoning": "brief explanation"
}

Definitions:
- awareness: User discovering problem/topic
- consideration: User exploring solutions
- decision: User ready to choose specific solution
- retention: Existing user optimizing usage`

  const response = await anthropic.messages.create({
    model: 'claude-3-haiku-20240307',  // Cheap: $0.25/1M input tokens
    max_tokens: 200,
    messages: [{ role: 'user', content: prompt }]
  })

  return JSON.parse(response.content[0].text)
}
```

2. **Classify During Generation** (even better)
```typescript
// Instead of inferring AFTER generation, classify DURING generation
const prompt = `Generate ${count} queries for ${personaTitle} at the ${funnelStage} stage.

For ${funnelStage} stage, queries should:
- awareness: "what is...", "i've heard about...", "why do people..."
- consideration: "how do I...", "what's the best way to...", "should I..."
- decision: "which should I choose", "X vs Y", "is this the right..."

Return JSON array:
[
  {
    "query": "the actual query text",
    "stage": "awareness|consideration|decision",
    "intent": "learn_concept|solve_problem|compare_options"
  }
]`
```

**Enhancement Priority:** HIGH (significantly improves data quality)

---

## Feature 4: Deduplication

### AIQ Implementation

**File:** `lib/services/deduplicator.ts`

**Approach:**
```typescript
// Method 1: Exact text matching
deduplicateExact(queries: GeneratedQuery[]): DeduplicationResult {
  const seen = new Set<string>()
  const unique: GeneratedQuery[] = []

  for (const query of queries) {
    const normalized = query.text.toLowerCase().trim()
    if (!seen.has(normalized)) {
      seen.add(normalized)
      unique.push(query)
    }
  }
}

// Method 2: Embedding-based semantic deduplication
async deduplicate(queries: GeneratedQuery[]): Promise<DeduplicationResult> {
  // Generate embeddings for all queries
  const embeddings = await this.openai.batchEmbed(queryTexts)

  // Find duplicates using cosine similarity (threshold: 0.9)
  for each pair:
    if cosineSimilarity(emb1, emb2) >= 0.9:
      mark as duplicate
}

// Method 3: Hybrid (exact first, then semantic)
async deduplicateHybrid(queries): Promise<DeduplicationResult> {
  const exactResult = this.deduplicateExact(queries)
  const semanticResult = await this.deduplicate(exactResult.unique)
  return combined results
}
```

**Strengths:**
- ✅ Hybrid approach (cost-effective)
- ✅ Similarity pairs tracking (diagnostic)
- ✅ Cost estimation
- ✅ Configurable threshold

**Weaknesses:**
- ⚠️ Uses OpenAI embeddings (costs ~$0.02 per 1000 queries)
- ❌ No batch size optimization
- ❌ No progressive deduplication (must process all at once)

**Quality Score:** 8/10 (solid)

---

### SemanticIQ Implementation

**File:** `app/adapters/query_expansion.py` (lines 143-188)

**Approach:**
```python
def deduplicate_queries(queries: List[str], similarity_threshold: float = 0.92) -> List[str]:
    """
    Remove near-duplicate queries using embedding similarity.
    Preserves query order (earlier queries take precedence).
    """
    # Stage 1: Fast text-based exact match removal
    seen_text = set()
    text_deduped = []
    for q in queries:
        q_normalized = q.lower().strip()
        if q_normalized not in seen_text:
            seen_text.add(q_normalized)
            text_deduped.append(q)

    # Stage 2: Semantic deduplication using embeddings
    query_vecs = get_embeddings(text_deduped)
    kept_queries = [text_deduped[0]]  # Always keep first
    kept_vecs = [query_vecs[0]]

    for i in range(1, len(text_deduped)):
        current_vec = query_vecs[i]

        # Check similarity against ALL kept queries
        similarities = np.dot(kept_vecs, current_vec)
        max_sim = similarities.max()

        # Keep if sufficiently different from all existing
        if max_sim < similarity_threshold:  # 0.92 default
            kept_queries.append(text_deduped[i])
            kept_vecs.append(current_vec)

    return kept_queries
```

**Strengths:**
- ✅ Same hybrid approach
- ✅ Order preservation (earlier queries prioritized)
- ✅ Progressive filtering (each new query checked against all kept queries)
- ✅ Higher default threshold (0.92 vs AIQ's 0.9)

**Weaknesses:**
- ⚠️ Uses embeddings (same cost as AIQ)
- ⚠️ NumPy-based (Python-specific)

**Quality Score:** 8/10 (equivalent to AIQ)

---

### Winner: Tie (Nearly Identical)

**What AIQ Can Improve:**

1. **LLM-Based Deduplication** (replace embeddings for small batches)
```typescript
// For <100 queries, use LLM instead of embeddings
async function deduplicateWithLLM(queries: string[]): Promise<string[]> {
  if (queries.length > 100) {
    // Use embeddings for large batches
    return this.deduplicate(queries)
  }

  const prompt = `Review these queries and identify duplicates:

${queries.map((q, i) => `${i+1}. ${q}`).join('\n')}

Two queries are duplicates if they ask essentially the same thing, even with different wording.

Return JSON:
{
  "unique": [1, 3, 5, 7, ...],  // indices to keep
  "duplicate_groups": [[2, 4], [6, 8, 9]]  // indices that are duplicates
}`

  const response = await anthropic.messages.create({
    model: 'claude-3-haiku-20240307',
    messages: [{ role: 'user', content: prompt }]
  })

  const result = JSON.parse(response.content[0].text)
  return result.unique.map(i => queries[i-1])
}
```

**Cost Comparison:**
- Embeddings: $0.02 per 1000 queries
- LLM (Haiku): $0.05 per 100 queries (for small batches)
- **Verdict:** Use embeddings for >100 queries, LLM for <100

**Enhancement Priority:** Low (current implementation is fine)

---

## Feature 5: Multi-LLM Execution

### AIQ Implementation

**Files:** `packages/llm-clients/*`

**Approach:**
```typescript
// Supports 4+ providers
- AnthropicClient (Claude)
- OpenAIClient (GPT-4)
- GeminiClient (Gemini)
- PerplexityClient (Perplexity)

// Concurrent execution
const results = await Promise.all([
  anthropic.execute(query),
  openai.execute(query),
  gemini.execute(query),
  perplexity.execute(query)
])

// Features:
- Streaming support
- Cost tracking per provider
- Error handling & retries
- Timeout management
- Citation parsing per provider
```

**Strengths:**
- ✅ Multi-provider (4+)
- ✅ Concurrent execution
- ✅ TypeScript type safety
- ✅ Streaming support
- ✅ Comprehensive error handling

**Weaknesses:**
- (None - this is well implemented)

**Quality Score:** 9/10 (production-grade)

---

### SemanticIQ Implementation

**File:** `app/adapters/citation_client.py`

**Approach:**
```python
# Only OpenAI supported
client = OpenAI(api_key=api_key)

response = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": prompt}]
)

# Extract citations
citations = parse_citations(response)
```

**Strengths:**
- ✅ Works

**Weaknesses:**
- ❌ Only OpenAI (single provider)
- ❌ No concurrent execution
- ❌ No streaming
- ❌ Limited error handling

**Quality Score:** 4/10 (basic POC)

---

### Winner: AIQ ⭐⭐⭐

**What SemanticIQ Should Have Done:** Use AIQ's implementation

**AIQ Needs:** Nothing (this is already superior)

---

## Summary: Enhancement Roadmap for AIQ

### HIGH PRIORITY (Core Quality Improvements)

#### 1. **Rich Query Generation** (from SIQ)
- Add taxonomy context (funnel stage + intent) to generation prompt
- Add keyphrase extraction (can use LLM instead of ML)
- Generate multiple variations per topic (2-3 variations)
- Implement cross-stage variation (test content across buyer journey)
- Add natural prompt transformation (make queries sound human)

**Implementation:** 2-3 weeks
**Impact:** Dramatically improves query quality and diversity

#### 2. **LLM-Based Journey Classification** (from SIQ)
- Replace keyword heuristics with LLM classification
- Add user intent classification (not just funnel stage)
- Add confidence scoring
- Classify during generation (not after)

**Implementation:** 1 week
**Impact:** Significantly improves classification accuracy

---

### MEDIUM PRIORITY (Nice to Have)

#### 3. **Enhanced Citation Parsing** (from SIQ)
- Add provider-specific citation extractors
- Add prompt tracking (which query → which citation)
- Preserve full response context

**Implementation:** 1 week
**Impact:** Better data quality for analytics

#### 4. **Content Library** (new feature from SIQ)
- Add content_library table
- Build CRUD UI
- Add text extraction (trafilatura or LLM)
- Link citations to content

**Implementation:** 2 weeks
**Impact:** Enables content-based query generation

---

### LOW PRIORITY (Current Implementation Sufficient)

#### 5. **Deduplication Optimization**
- Add LLM-based deduplication for small batches
- Keep embeddings for large batches

**Implementation:** 1 week
**Impact:** Marginal cost savings

---

## Total Enhancement Timeline

**Phase 1 (Weeks 1-4): Core Query Generation**
- Week 1-2: Rich query generation (taxonomy, variations, cross-stage)
- Week 3: LLM-based journey classification
- Week 4: Natural prompt transformation

**Phase 2 (Weeks 5-7): Content Features**
- Week 5-6: Content library (CRUD + text extraction)
- Week 7: Content-based query generation

**Phase 3 (Week 8+): Polish**
- Week 8: Enhanced citation parsing
- Week 9: Testing & documentation
- Week 10: Beta launch

**Total: 10 weeks** (vs 28 weeks for greenfield)

---

## Key Insights

### What We Learned

1. **AIQ has solid infrastructure** (multi-LLM, cost tracking, SaaS features)
2. **SemanticIQ has sophisticated ML/NLP logic** (query generation, classification)
3. **Most "ML features" can be LLM calls** (no embeddings needed for logic, just replace implementation)
4. **Query generation is where quality matters most** (SIQ's approach is significantly better)

### What Should Be Prioritized

**Adopt from SemanticIQ:**
1. ✅ Rich query generation prompt engineering
2. ✅ Taxonomy-aware generation
3. ✅ Cross-stage variation
4. ✅ Natural prompt transformation
5. ✅ LLM-based classification

**Keep from AIQ:**
1. ✅ Multi-LLM execution architecture
2. ✅ Cost tracking & budgets
3. ✅ Multi-tenant SaaS infrastructure
4. ✅ Real-time updates
5. ✅ TypeScript/Next.js stack

---

## Next Steps

1. **Review this analysis** - Agree on priorities
2. **Create detailed implementation tasks** - Break down each enhancement
3. **Start with Phase 1** - Core query generation improvements
4. **Validate with beta users** - Test enhanced query quality

---

**Version:** 1.0
**Status:** Analysis Complete
**Next:** Implementation planning

