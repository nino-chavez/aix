# Query Generation Modes
**Feature:** Flexible query generation strategies
**Status:** Planning (Phase 2 Enhancement)

---

## Overview

AIQ provides **four query generation modes** allowing users to choose between speed/cost and quality/insights based on their needs.

### Mode Comparison

| Mode | Method | Cost | Quality | Speed | Use Case |
|------|--------|------|---------|-------|----------|
| **Simple** | Templates | $0 | 60/100 | Instant | Quick testing, budget-conscious |
| **Default** ✅ | Claude AI | $0.10 (20 queries) | 85/100 | 5-10s | Production use, most users |
| **Rich** | Default + Validation | $0.12 (20 queries) | 95/100 | 10-15s | Maximum quality, consultant-facing |
| **Premium** | Rich + Multi-Perspective | $0.25 (20 queries) | 100/100 | 20-30s | Strategic analysis, enterprise |

---

## Mode Details

### 1. Simple Mode (Template-Based) - **LEGACY**

**How it works:**
- Uses 100+ pre-built query templates
- Simple variable substitution (`{industry}`, `{problem}`, `{context}`)
- No LLM calls = zero cost
- Categorized by journey stage (awareness, consideration, decision)

**Example:**
```typescript
// Template
"How to solve {problem} in {context}"

// Generated
"How to solve customer churn in SaaS companies"
```

**When to use:**
- Quick testing without budget
- Need predictable, consistent results
- Don't need creative/contextual queries

**Limitations:**
- Generic queries (not brand-specific)
- Limited creativity
- No URL content analysis
- Lower quality (60/100)

---

### 2. Default Mode (AI-Powered) - **CURRENT PRODUCTION** ✅

**How it works:**
- Uses **Claude Sonnet 4.5** for natural language generation
- Analyzes URL content (if provided) via web crawling
- Persona distribution (consumer, professional, beginner, expert)
- Journey stage distribution (awareness, consideration, decision)
- Problem-focused mode option

**Features:**
```typescript
✅ Claude Sonnet 4.5 (high-quality LLM)
✅ URL content analysis (web crawling)
✅ Natural, conversational queries
✅ Industry-specific terminology
✅ Persona & journey stage targeting
✅ Problem-focused mode
```

**Example:**
```typescript
await generateQueries({
  industry: 'Healthcare IT',
  url: 'https://example.com',
  count: 20,
  mode: 'default', // Current behavior
});

// Generated queries:
// - "What are the biggest challenges in healthcare digital transformation?"
// - "How do hospitals implement electronic health records securely?"
// - "Which HIPAA-compliant cloud platforms should healthcare providers use?"
```

**When to use:**
- Production query generation
- Need high-quality, natural queries
- Have URL content to analyze
- Standard budget ($0.10 per 20 queries)

**Cost:** ~$0.005 per query (Claude generation + optional URL crawl)

---

### 3. Rich Mode (Quality Validated) - **PHASE 2** 🚧

**How it works:**
- **All Default mode features** +
- **Automatic quality validation** using Phase 2 Query Quality Framework
- Filters out low-quality queries (keyword searches, too generic)
- Enforces complexity, conversationality, intent diversity
- Pre-execution citation prediction (will query get citations?)

**Features:**
```typescript
✅ All Default mode features
✅ Complexity scoring (word count, specificity, natural language)
✅ Conversationality scoring (question structure, tone)
✅ Intent classification (6 patterns: problem/solution, comparative, etc.)
✅ Citation prediction via grounded search
✅ Filters queries scoring < 65/100
✅ Intent diversity enforcement (60%+ across batch)
```

**Quality Validation Process:**
```
1. Generate queries (Claude)
2. Score each query:
   - Complexity: 30% weight
   - Conversationality: 30% weight
   - Intent: 20% weight
   - Answerability: 20% weight
3. Filter: Keep only queries ≥ 65/100
4. Re-generate if batch fails diversity check
5. Return validated queries
```

**Example:**
```typescript
await generateQueries({
  industry: 'Healthcare IT',
  count: 20,
  mode: 'rich', // Quality validated
});

// REJECTED (keyword search):
// ❌ "best healthcare software 2025"

// ACCEPTED (conversational, complex):
// ✅ "What should a 200-bed hospital consider when choosing an EHR system?"
// ✅ "How do healthcare organizations ensure HIPAA compliance with cloud vendors?"
```

**When to use:**
- Need guaranteed high-quality queries
- Consultant-facing dashboards
- Willing to pay 20% more for validation
- Zero tolerance for keyword searches

**Cost:** ~$0.006 per query (generation + validation)

---

### 4. Premium Mode (Multi-Perspective) - **PHASE 3** 🔮

**How it works:**
- **All Rich mode features** +
- **Multi-perspective testing:** Tests queries from 5 different AI personas
- **Segmented insights:** Commercial vs Technical vs Educational visibility
- **Per-perspective citation prediction**

**5 Testing Perspectives:**
1. **Standard** - Balanced, general search behavior
2. **Commercial** - Buying intent, product research (e.g., vendor sites, reviews)
3. **Technical** - Developer focus (e.g., Stack Overflow, docs, GitHub)
4. **Educational** - Learning intent (e.g., tutorials, courses, how-tos)
5. **Competitive** - Market research (e.g., competitor sites, analyst reports)

**Features:**
```typescript
✅ All Rich mode features
✅ Multi-perspective testing (5 AI personas)
✅ Segmented visibility predictions
✅ Per-perspective citation analysis
✅ Actionable recommendations by segment
```

**Example Insights:**
```typescript
Query: "How do I implement SSO for a SaaS application?"

Visibility Prediction:
  ✅ Technical: Will cite brand (Stack Overflow, docs visible)
  ✅ Educational: Will cite brand (Tutorial content visible)
  ❌ Commercial: Won't cite brand (Vendor pages missing)
  ❌ Standard: Won't cite brand (General SEO weak)

Recommendation:
  "Strong technical presence but weak commercial visibility.
   Add pricing/ROI content to capture buying-intent searches."
```

**When to use:**
- Strategic client analysis
- Need segmented insights (which audiences see us?)
- High-value engagements ($100k+ clients)
- Want to identify specific content gaps

**Cost:** ~$0.0125 per query (generation + validation + 5 perspectives)

---

## Implementation Plan

### Phase 1: ✅ COMPLETE
- Grounded search infrastructure (citation prediction)
- Provider-agnostic abstraction layer
- Cost-optimized validation

### Phase 2: Quality Framework (Weeks 3-4)
- [ ] Implement `QueryQualityService`
  - ComplexityScorer
  - ConversationalityScorer
  - IntentClassifier
  - AnswerabilityPredictor
- [ ] Add `mode` parameter to `generateQueries()`
- [ ] Implement Rich mode validation pipeline
- [ ] Add mode selection UI
- [ ] Update cost estimation

### Phase 3: Multi-Perspective (Weeks 5-6)
- [ ] Implement `MultiPerspectiveTestingService`
- [ ] 5 perspective configurations
- [ ] Segment analysis engine
- [ ] Implement Premium mode
- [ ] Add perspective insights UI

---

## API Usage

### Simple Mode (Templates)

```typescript
import { generateQueries } from '@/app/actions/query-generation';

const result = await generateQueries({
  industry: 'Healthcare IT',
  focus: 'EHR implementation',
  count: 20,
  mode: 'simple', // Template-based
});

// Cost: $0
// Speed: Instant
// Quality: 60/100
```

### Default Mode (Current Production)

```typescript
const result = await generateQueries({
  industry: 'Healthcare IT',
  url: 'https://example.com',
  count: 20,
  mode: 'default', // AI-powered (current behavior)
});

// Cost: ~$0.10 (20 queries)
// Speed: 5-10s
// Quality: 85/100
```

### Rich Mode (Phase 2)

```typescript
const result = await generateQueries({
  industry: 'Healthcare IT',
  url: 'https://example.com',
  count: 20,
  mode: 'rich', // Quality validated
  qualityThreshold: 65, // Optional: override default
});

// Returns:
// {
//   queries: [...], // Only queries ≥ 65/100
//   qualityReport: {
//     averageScore: 82,
//     passRate: 90, // 90% passed validation
//     intentDiversity: 75, // 75% diversity
//     rejectedCount: 2,
//   }
// }

// Cost: ~$0.12 (20 queries)
// Speed: 10-15s
// Quality: 95/100
```

### Premium Mode (Phase 3)

```typescript
const result = await generateQueries({
  industry: 'Healthcare IT',
  url: 'https://example.com',
  count: 20,
  mode: 'premium', // Multi-perspective
});

// Returns:
// {
//   queries: [...],
//   qualityReport: {...},
//   perspectiveInsights: {
//     standard: { visibilityRate: 60% },
//     commercial: { visibilityRate: 40% },
//     technical: { visibilityRate: 85% },
//     educational: { visibilityRate: 70% },
//     competitive: { visibilityRate: 55% },
//   },
//   recommendations: [
//     "Improve commercial visibility by adding pricing/ROI content",
//     "Strong technical presence - maintain momentum",
//   ]
// }

// Cost: ~$0.25 (20 queries)
// Speed: 20-30s
// Quality: 100/100
```

---

## User Experience

### Mode Selection UI (Proposed)

```
┌─────────────────────────────────────────────────────────────┐
│ Query Generation                                             │
├─────────────────────────────────────────────────────────────┤
│ Select Generation Mode:                                      │
│                                                               │
│ ○ Simple (Template-Based)                                    │
│   Fast, predictable • $0 • Good for quick testing            │
│                                                               │
│ ● Default (AI-Powered) ← RECOMMENDED                         │
│   Natural language, URL-aware • $0.10 / 20 queries           │
│                                                               │
│ ○ Rich (Quality Validated)                                   │
│   Guaranteed high quality • $0.12 / 20 queries • +20%        │
│                                                               │
│ ○ Premium (Multi-Perspective) 👑                             │
│   Full insights, segmented analysis • $0.25 / 20 queries     │
│                                                               │
├─────────────────────────────────────────────────────────────┤
│ [Generate 20 Queries]                                        │
└─────────────────────────────────────────────────────────────┘
```

### Organization Settings

```typescript
// Supabase: organizations.settings JSONB
{
  "queryGeneration": {
    "defaultMode": "default", // Organization default
    "allowedModes": ["simple", "default", "rich"], // Tier-based
    "autoUpgradeToRich": false, // Auto-use rich if quality too low
    "qualityThreshold": 65, // Min score for rich mode
  }
}
```

---

## Migration Plan

### Backward Compatibility

**Existing behavior (no `mode` parameter):**
```typescript
// Current code (no changes required)
await generateQueries({
  industry: 'Healthcare IT',
  count: 20,
});
// → Automatically uses 'default' mode (current behavior)
```

**Opt-in to new modes:**
```typescript
// Explicitly choose mode
await generateQueries({
  industry: 'Healthcare IT',
  count: 20,
  mode: 'rich', // Opt-in to quality validation
});
```

### Rollout Strategy

1. **Week 1-2:** Phase 1 (Grounded Search) ✅ COMPLETE
2. **Week 3-4:** Phase 2 (Quality Framework + Rich Mode)
   - Default mode remains unchanged
   - Rich mode available as opt-in
   - Simple mode added for budget users
3. **Week 5-6:** Phase 3 (Premium Mode)
   - Premium mode for enterprise tier only
   - Multi-perspective insights

---

## Cost Comparison

| Scenario | Simple | Default | Rich | Premium |
|----------|--------|---------|------|---------|
| **20 queries, no URL** | $0 | $0.10 | $0.12 | $0.25 |
| **20 queries, with URL** | $0 | $0.14 | $0.16 | $0.29 |
| **100 queries, no URL** | $0 | $0.50 | $0.60 | $1.25 |
| **100 queries, with URL** | $0 | $0.70 | $0.80 | $1.45 |

---

## References

- **Mode Definitions:** `types/query-generation-modes.ts`
- **Quality Framework:** Phase 2 implementation
- **Multi-Perspective:** Phase 3 implementation
- **Current Generation:** `app/actions/query-generation.ts`

---

**Status:** Planning (Phase 2 Enhancement)
**Next Steps:** Implement QueryQualityService in Phase 2
