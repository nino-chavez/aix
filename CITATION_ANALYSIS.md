# Citation Analysis Report

## Problem Statement
Batch query executions are not returning citations from Claude, GPT-4, and Gemini providers.

## Investigation Results

### ✅ Citation Parser Works Correctly
Tested with `scripts/test-citation-parser.ts` - the parser successfully extracts:
- Markdown links: `[text](url)`
- Plain URLs: `https://example.com`
- Footnote-style citations: `[1]: https://example.com`

### ✅ Database Schema Supports Citations
Table structure in place with proper relationships:
```sql
citations (
  id, response_id, url, domain, title, snippet, position,
  citation_type, source_text, created_at
)
```

### ✅ Code Logic is Correct
- `LLMBatchProcessor.processQuery()` extracts citations (line 120-128)
- `LLMDatabaseService.saveBatchResult()` saves citations (line 250-265)
- Worker calls both methods correctly

## Root Cause Identified

**LLMs don't naturally include source URLs in responses:**

| Provider | Native Citations | Behavior |
|----------|-----------------|----------|
| **Claude** | ❌ No | Provides informative answers WITHOUT source URLs |
| **GPT-4** | ❌ No | Provides informative answers WITHOUT source URLs |
| **Gemini** | ❌ No | Provides informative answers WITHOUT source URLs |
| **Perplexity** | ✅ YES | Includes `response.citations` array with sources |

### Example Response Comparison

**Claude/GPT-4/Gemini (No Citations):**
```
Enterprise architecture is a comprehensive framework that defines
the structure and operation of organizations. It helps align business
strategy with IT infrastructure...
```

**Perplexity (With Citations):**
```
Enterprise architecture is a comprehensive framework [1] that helps
organizations align business and IT [2]...

Citations: [
  { url: "https://www.gartner.com/...", title: "..." },
  { url: "https://www.mckinsey.com/...", title: "..." }
]
```

## Why This Happens

1. **Claude/GPT-4/Gemini are trained to synthesize knowledge**
   - They don't have access to web search during inference
   - They answer from training data without source attribution
   - Adding sources requires explicit prompting AND they may hallucinate URLs

2. **Perplexity is designed for search**
   - Web search is built into the architecture
   - Native citation tracking
   - Real-time web access

## Solution Options

### Option 1: Use Perplexity for Citation Tracking (Recommended)
**Pros:**
- ✅ Already working - Perplexity provides native citations
- ✅ No code changes needed
- ✅ Real, verifiable source URLs
- ✅ Better for AEO/GEO analysis (actual web presence tracking)

**Cons:**
- Perplexity-only queries for citation analysis

**Implementation:**
Already implemented! Just filter by provider=perplexity for citation metrics.

### Option 2: Modify Prompts to Request Citations
**Pros:**
- Works with all providers
- More data points

**Cons:**
- ❌ LLMs may hallucinate/make up URLs
- ❌ Unreliable for tracking real web presence
- ❌ Requires prompt engineering
- ❌ Inconsistent formatting

**Implementation:**
```typescript
// Add system prompt to batch processor
const citationPrompt = `Please include sources in markdown format: [source](url).
Use only real, verifiable URLs from your training data.`;

const response = await client.query(query.text, {
  systemPrompt: citationPrompt
});
```

### Option 3: Add Web Search to Other Providers
**Pros:**
- Real citations from all providers
- Comprehensive coverage

**Cons:**
- ❌ Requires additional API integrations (Tavily, Brave Search, etc.)
- ❌ Increased complexity
- ❌ Higher costs
- ❌ Slower query execution

## Recommendation

**Use Perplexity for citation/source tracking** because:

1. **AIQ is for AEO/GEO analysis** - you need REAL web presence data
2. **Hallucinated URLs are worse than no URLs** - breaks trust
3. **Already implemented** - zero code changes needed
4. **Purpose-built for this use case** - Perplexity is designed for search

## Action Items

### Immediate (No Code Changes)
1. ✅ **Filter by Perplexity** for citation analysis
2. ✅ **Use Claude/GPT-4/Gemini** for content quality analysis
3. ✅ **Document** that citation tracking is Perplexity-specific

### Optional Enhancements
1. **Add provider filter** to citation analytics (show Perplexity-only stats)
2. **Add tooltip** explaining citation data source
3. **Create preset** for "Citation Analysis" that uses Perplexity only

## Query for Verification

Run this to check current citation status:

\`\`\`sql
-- Check citations by provider
SELECT
  lr.provider,
  COUNT(c.id) as citation_count,
  COUNT(DISTINCT c.response_id) as responses_with_citations
FROM llm_responses lr
LEFT JOIN citations c ON c.response_id = lr.id
GROUP BY lr.provider
ORDER BY citation_count DESC;
\`\`\`

Expected result:
- Perplexity: Citations > 0
- Claude/GPT-4/Gemini: Citations = 0

## Conclusion

**Nothing is broken.** The application is working correctly:
- ✅ Citation parser works
- ✅ Database saves citations
- ✅ Perplexity provides citations
- ✅ Other providers behave as designed (no citations)

For AEO/GEO analysis, **Perplexity is the right choice** because it tracks real web presence, not synthesized responses.
