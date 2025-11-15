# Important Clarifications: Query Generation vs Grounded Search

---

## Q1: Is Claude Being Replaced by Gemini?

**❌ NO - Claude is NOT being replaced**

### Current System Uses BOTH Providers for DIFFERENT Purposes:

| Purpose | Provider | Why | Cost | File |
|---------|----------|-----|------|------|
| **Query Generation** | **Claude Sonnet 4.5** | High-quality, creative, natural language generation | ~$0.005/query | `app/actions/query-generation.ts:101` |
| **Citation Prediction** | **Gemini Flash** | Cheapest native grounding ($0.000158 vs $0.005) | ~$0.0001/prediction | `lib/services/citation-prediction-service.ts` |

### Why Different Providers?

```typescript
// QUERY GENERATION (Creating queries)
// Uses Claude: Best for creative, natural language
await createLLMClient('claude') // Line 101 in query-generation.ts
  .query(prompt, { maxTokens: 20480 });

// CITATION PREDICTION (Testing queries)
// Uses Gemini: Cheapest native Google Search grounding
await GeminiGroundedClient
  .predictCitations(query, targetDomain);
```

### Claude Strengths (Why We Keep It for Generation):
- ✅ Superior creative writing
- ✅ Better at complex instructions
- ✅ More natural language output
- ✅ Industry-specific terminology
- ✅ URL content analysis & synthesis

### Gemini Strengths (Why We Use It for Prediction):
- ✅ 95% cheaper than Claude ($0.075/1M vs $3/1M)
- ✅ Native Google Search grounding
- ✅ Structured `groundingMetadata` with citations
- ✅ Real-time web search results

---

## Q2: Should Users Choose Between Generation Modes?

**✅ YES - Great Idea!**

We've designed **4 query generation modes** to give users control over quality/cost trade-offs:

### Mode Overview

```
Simple (Templates)
  ↓ Zero cost, instant, predictable

Default (Claude AI) ← CURRENT PRODUCTION
  ↓ Best balance, $0.10/20 queries

Rich (Default + Quality Validation) ← PHASE 2
  ↓ Guaranteed quality, $0.12/20 queries

Premium (Rich + Multi-Perspective) ← PHASE 3
  ↓ Full insights, $0.25/20 queries
```

### Mode 1: **Simple** (Legacy Templates)

**What it is:**
- 100+ pre-built query templates (existing `lib/data/query-templates.ts`)
- Simple variable substitution: `"How to solve {problem} in {context}"`
- Zero LLM cost
- Instant generation

**When to use:**
- Quick testing without budget
- Need predictable results
- Don't need URL-specific queries

**Example:**
```typescript
await generateQueries({
  industry: 'Healthcare',
  mode: 'simple', // Template-based
  count: 20,
});
// Cost: $0
// Output: Generic template-based queries
```

---

### Mode 2: **Default** (Current Production) ✅

**What it is:**
- **Claude Sonnet 4.5** for natural language generation
- URL content analysis (web crawling)
- Persona & journey stage distribution
- Current production behavior (no changes for existing users)

**When to use:**
- Standard production use
- Need high-quality, contextual queries
- Have URL content to analyze

**Example:**
```typescript
await generateQueries({
  industry: 'Healthcare',
  url: 'https://example.com',
  mode: 'default', // Current behavior (can omit - it's default)
  count: 20,
});
// Cost: ~$0.10
// Output: Natural, URL-aware queries via Claude
```

**This is the current behavior** - no changes needed for existing users.

---

### Mode 3: **Rich** (Phase 2: Quality Validated)

**What it is:**
- All Default mode features
- **+ Automatic quality validation**
- Filters out keyword searches
- Enforces complexity, conversationality, intent diversity
- Uses Phase 1 grounded search for citation prediction

**When to use:**
- Need guaranteed high quality
- Consultant-facing dashboards
- Zero tolerance for keyword searches
- Willing to pay 20% more

**Example:**
```typescript
await generateQueries({
  industry: 'Healthcare',
  url: 'https://example.com',
  mode: 'rich', // Quality validated
  count: 20,
});

// REJECTS:
// ❌ "best healthcare software 2025" (keyword search)

// ACCEPTS:
// ✅ "What should a 200-bed hospital consider when choosing an EHR system?"
//    Score: 87/100 (complex, conversational, problem-focused)

// Cost: ~$0.12
```

---

### Mode 4: **Premium** (Phase 3: Multi-Perspective)

**What it is:**
- All Rich mode features
- **+ Multi-perspective testing** (5 AI personas)
- Segmented insights (commercial vs technical vs educational)
- Per-perspective citation predictions

**When to use:**
- Strategic client analysis
- High-value engagements ($100k+ clients)
- Need to identify specific audience gaps

**Example:**
```typescript
await generateQueries({
  industry: 'Healthcare',
  url: 'https://example.com',
  mode: 'premium',
  count: 20,
});

// Returns segmented insights:
// {
//   queries: [...],
//   perspectiveInsights: {
//     commercial: { visibilityRate: 40% }, // ← Weak
//     technical: { visibilityRate: 85% },  // ← Strong
//     educational: { visibilityRate: 70% },
//   },
//   recommendations: [
//     "Add pricing/ROI content to improve commercial visibility"
//   ]
// }

// Cost: ~$0.25
```

---

## Implementation Status

### ✅ Phase 1: COMPLETE
- Grounded search infrastructure
- Gemini/Perplexity/Claude/GPT-4 support
- Citation prediction service

### 🚧 Phase 2: IN PROGRESS (Weeks 3-4)
- Query quality framework
- Rich mode implementation
- Mode selection in API

### 🔮 Phase 3: PLANNED (Weeks 5-6)
- Multi-perspective testing
- Premium mode
- Segmented insights

---

## Backward Compatibility

**Existing code continues to work unchanged:**

```typescript
// This still works exactly as before
await generateQueries({
  industry: 'Healthcare',
  count: 20,
});
// → Uses 'default' mode automatically (Claude generation)
```

**Opt-in to new modes:**

```typescript
// Explicitly choose mode
await generateQueries({
  industry: 'Healthcare',
  count: 20,
  mode: 'rich', // Opt-in to quality validation
});
```

---

## User Experience

### Proposed Mode Selector UI

```
┌────────────────────────────────────────────────┐
│ Query Generation Mode                           │
├────────────────────────────────────────────────┤
│                                                 │
│ ○ Simple (Templates)                           │
│   $0 • Instant • Good for quick testing        │
│                                                 │
│ ● Default (AI-Powered) ← RECOMMENDED           │
│   $0.10 / 20 queries • Natural language        │
│                                                 │
│ ○ Rich (Quality Validated)                     │
│   $0.12 / 20 queries • Guaranteed quality      │
│                                                 │
│ ○ Premium (Multi-Perspective) 👑               │
│   $0.25 / 20 queries • Full insights           │
│   [Enterprise Only]                             │
│                                                 │
└────────────────────────────────────────────────┘
```

### Organization Tier Defaults

```typescript
Free Tier     → Default: 'simple'  (budget-conscious)
Starter Tier  → Default: 'default' (standard quality)
Growth Tier   → Default: 'rich'    (quality validated)
Enterprise    → Default: 'premium' (full insights)
```

---

## Cost Comparison

| Mode | 20 Queries | 100 Queries | Method | Quality |
|------|-----------|-------------|--------|---------|
| Simple | **$0** | **$0** | Templates | 60/100 |
| Default | $0.10 | $0.50 | Claude AI | 85/100 |
| Rich | $0.12 | $0.60 | Default + Validation | 95/100 |
| Premium | $0.25 | $1.25 | Rich + 5 Perspectives | 100/100 |

---

## Key Takeaways

1. **Claude is NOT being replaced** - it's still the default for query generation
2. **Gemini is used for a NEW feature** - citation prediction (much cheaper for validation)
3. **Users can choose** between 4 modes based on needs (speed/cost vs quality/insights)
4. **Backward compatible** - existing code works unchanged (uses 'default' mode)
5. **Gradual rollout** - Simple mode available now, Rich (Phase 2), Premium (Phase 3)

---

## Files Reference

**Query Generation (Claude):**
- `app/actions/query-generation.ts` (line 101: uses Claude)
- `lib/data/query-templates.ts` (100+ templates for simple mode)

**Citation Prediction (Gemini):**
- `lib/services/citation-prediction-service.ts` (uses Gemini)
- `lib/api/grounded-search/gemini-grounded-client.ts`

**Mode Definitions:**
- `types/query-generation-modes.ts` (NEW)
- `docs/features/QUERY_GENERATION_MODES.md` (NEW)

---

## Questions?

**Q: Why not use Gemini for query generation too?**
**A:** Claude is better at creative, natural language tasks. Gemini excels at structured tasks like grounded search. Use the right tool for each job.

**Q: Can orgs choose their preferred provider for generation?**
**A:** Currently fixed to Claude for consistency. Could add as enterprise customization in future.

**Q: Will simple mode get deprecated?**
**A:** No - it serves a purpose for budget-conscious users and quick testing. All modes will coexist.

---

**Last Updated:** 2025-01-14
**Status:** Clarification Document
