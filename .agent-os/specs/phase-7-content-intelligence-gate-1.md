# Phase 7: Content Intelligence - Gate 1 Specification

**Date:** 2025-10-26
**Status:** 🟡 IMPLEMENTATION READY
**Phase:** 7 of 11
**Timeline:** 4-5 weeks
**Criticality:** 🔴 HIGH - Brings SemanticIQ-quality query generation to AIQ

---

## Executive Summary

**Problem:** AIQ's current query generation is basic (keyword-based). SemanticIQ has superior query generation with rich taxonomy context, natural prompt transformation, and cross-stage variation. Without these capabilities, AIQ's assessments are less accurate and less comprehensive than SemanticIQ.

**Solution:** Build 7 content intelligence features that bring SemanticIQ's query generation quality to AIQ:
1. Content Library CRUD (foundation)
2. Content Taxonomy Classification (funnel stage + intent + content type)
3. Natural Prompt Transformation (search query → conversational)
4. Cross-Stage Query Variation (80% primary, 20% adjacent stages)
5. Keyphrase Extraction (NLP-based query derivation)
6. Content-Based Query Generation (derive queries from existing content)
7. Funnel Coverage Analysis (identify gaps)

**Impact:**
- ✅ Query quality matches SemanticIQ (best-in-class)
- ✅ Comprehensive funnel coverage (all 3 stages: awareness, consideration, decision)
- ✅ Natural language queries (not keyword-stuffed)
- ✅ Content-driven approach (leverage existing content)
- ✅ Gap analysis (identify missing content by funnel stage)

---

## Strategic Alignment

### SemanticIQ Feature Parity ✅

**From Product Unification Plan (.agent-os/PRODUCT_UNIFICATION_PLAN.md):**
- ✅ Rich Taxonomy Context (funnel stage + intent + content type)
- ✅ Natural Prompt Transformation (search → conversational)
- ✅ Cross-Stage Query Variation (80/20 allocation)
- ✅ Content Library foundation (content management)
- ✅ Keyphrase Extraction (NLP-based)

**Adopted Patterns:**
- Intent-driven (not line-by-line port)
- LLM-native (defer embeddings until scale)
- Value slices (deliver features incrementally)

### Business Model Compliance ✅

**Internal Consulting Platform:**
- Consultant manages content library (not client self-service)
- Consultant reviews and approves generated queries
- Consultant interprets funnel coverage gaps

**Service Generation Engine:**
- Content gaps = $100k-$300k content production opportunities
- Funnel coverage analysis = strategic roadmap
- Natural queries = better assessments = higher-value engagements

**AEO Readiness Score Framework:**
- Better queries → more accurate visibility scores
- Funnel coverage → comprehensive content readiness assessment
- Taxonomy → structured data quality insights

---

## Feature Specifications

### Feature 1: Content Library CRUD

**Purpose:** Foundation for all content intelligence features. Store and manage organization's existing content.

**Database Schema:**
```sql
CREATE TABLE content_library (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  content_type TEXT NOT NULL, -- 'blog_post' | 'product_page' | 'landing_page' | 'faq' | 'guide' | 'whitepaper'
  funnel_stage TEXT NOT NULL, -- 'awareness' | 'consideration' | 'decision'
  primary_intent TEXT NOT NULL, -- 'informational' | 'navigational' | 'transactional' | 'commercial'
  body_text TEXT, -- Full content body (for analysis)
  excerpt TEXT, -- First 500 chars (for preview)
  word_count INTEGER,
  keyphrases JSONB, -- Extracted keyphrases with scores
  generated_queries JSONB, -- Queries derived from this content
  metadata JSONB, -- Custom metadata (author, date, tags, etc.)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT unique_content_url UNIQUE(organization_id, url)
);

CREATE INDEX idx_content_library_org ON content_library(organization_id);
CREATE INDEX idx_content_library_funnel ON content_library(organization_id, funnel_stage);
CREATE INDEX idx_content_library_type ON content_library(organization_id, content_type);
CREATE INDEX idx_content_library_intent ON content_library(organization_id, primary_intent);

-- RLS policies
ALTER TABLE content_library ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own organization content" ON content_library
  FOR SELECT USING (organization_id = auth.uid());

CREATE POLICY "Users can insert own organization content" ON content_library
  FOR INSERT WITH CHECK (organization_id = auth.uid());

CREATE POLICY "Users can update own organization content" ON content_library
  FOR UPDATE USING (organization_id = auth.uid());

CREATE POLICY "Users can delete own organization content" ON content_library
  FOR DELETE USING (organization_id = auth.uid());
```

**Service Functions:**
```typescript
// lib/services/content-library-service.ts

export interface ContentItem {
  id: string;
  organizationId: string;
  title: string;
  url: string;
  contentType: 'blog_post' | 'product_page' | 'landing_page' | 'faq' | 'guide' | 'whitepaper';
  funnelStage: 'awareness' | 'consideration' | 'decision';
  primaryIntent: 'informational' | 'navigational' | 'transactional' | 'commercial';
  bodyText?: string;
  excerpt?: string;
  wordCount?: number;
  keyphrases?: Array<{ phrase: string; score: number }>;
  generatedQueries?: string[];
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

// Create content item
export async function createContentItem(input: Omit<ContentItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<ContentItem>;

// Get content item by ID
export async function getContentItem(id: string, organizationId: string): Promise<ContentItem>;

// List content items
export async function listContentItems(organizationId: string, filters?: {
  funnelStage?: ContentItem['funnelStage'];
  contentType?: ContentItem['contentType'];
  primaryIntent?: ContentItem['primaryIntent'];
}): Promise<ContentItem[]>;

// Update content item
export async function updateContentItem(id: string, organizationId: string, updates: Partial<ContentItem>): Promise<ContentItem>;

// Delete content item
export async function deleteContentItem(id: string, organizationId: string): Promise<void>;
```

**API Routes:**
```
POST   /api/content-library          # Create content item
GET    /api/content-library           # List content items (with filters)
GET    /api/content-library/[id]     # Get specific content item
PATCH  /api/content-library/[id]     # Update content item
DELETE /api/content-library/[id]     # Delete content item
```

---

### Feature 2: Content Taxonomy Classification

**Purpose:** Automatically classify content into funnel stage, intent, and content type using LLM.

**Classification Logic:**
```typescript
// lib/services/content-taxonomy-service.ts

export interface TaxonomyClassification {
  funnelStage: 'awareness' | 'consideration' | 'decision';
  primaryIntent: 'informational' | 'navigational' | 'transactional' | 'commercial';
  contentType: 'blog_post' | 'product_page' | 'landing_page' | 'faq' | 'guide' | 'whitepaper';
  confidence: number; // 0-100
  reasoning: string; // LLM's explanation
}

export async function classifyContent(title: string, bodyText: string): Promise<TaxonomyClassification> {
  const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY!,
  });

  const prompt = `Analyze this content and classify it into:
1. Funnel Stage (awareness, consideration, or decision)
2. Primary Intent (informational, navigational, transactional, or commercial)
3. Content Type (blog_post, product_page, landing_page, faq, guide, or whitepaper)

Title: ${title}
Content: ${bodyText.slice(0, 2000)}...

Provide your classification in this JSON format:
{
  "funnelStage": "awareness | consideration | decision",
  "primaryIntent": "informational | navigational | transactional | commercial",
  "contentType": "blog_post | product_page | landing_page | faq | guide | whitepaper",
  "confidence": 0-100,
  "reasoning": "Brief explanation of your classification"
}`;

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 500,
    messages: [{ role: 'user', content: prompt }],
  });

  const classification = JSON.parse(response.content[0].text);
  return classification;
}
```

**Taxonomy Definitions:**

**Funnel Stages:**
- **Awareness:** User is identifying a problem or need (educational content)
- **Consideration:** User is evaluating solutions (comparison content)
- **Decision:** User is ready to purchase (product/pricing content)

**Intent Types:**
- **Informational:** Seeking knowledge ("how to", "what is", "guide")
- **Navigational:** Looking for specific brand/site ("brand name", "login")
- **Transactional:** Ready to act ("buy", "pricing", "demo")
- **Commercial:** Researching before purchase ("best", "vs", "review")

**Content Types:**
- **blog_post:** Article, tutorial, how-to guide
- **product_page:** Product/service description
- **landing_page:** Marketing landing page (campaign)
- **faq:** Frequently asked questions
- **guide:** Comprehensive guide or ebook
- **whitepaper:** Research report or technical document

---

### Feature 3: Natural Prompt Transformation

**Purpose:** Transform keyword-based search queries into natural, conversational prompts that LLMs prefer.

**Transformation Rules:**
```typescript
// lib/services/natural-prompt-service.ts

export interface PromptTransformation {
  original: string; // "best project management software"
  natural: string; // "What is the best project management software for teams?"
  transformation: 'question' | 'statement' | 'scenario';
  confidence: number;
}

export async function transformToNaturalPrompt(searchQuery: string, context?: {
  funnelStage?: string;
  contentType?: string;
}): Promise<PromptTransformation> {
  const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY!,
  });

  const prompt = `Transform this search-style query into a natural, conversational question that a person would ask an AI assistant:

Search Query: "${searchQuery}"
${context?.funnelStage ? `Funnel Stage: ${context.funnelStage}` : ''}
${context?.contentType ? `Content Type: ${context.contentType}` : ''}

Rules:
1. Make it sound like a natural question a person would ask
2. Add context if needed (e.g., "for my business", "for teams")
3. Prefer questions over statements
4. Keep it concise (under 20 words)
5. Don't add unnecessary elaboration

Respond in JSON:
{
  "natural": "the transformed question",
  "transformation": "question | statement | scenario",
  "confidence": 0-100
}`;

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 200,
    messages: [{ role: 'user', content: prompt }],
  });

  const result = JSON.parse(response.content[0].text);

  return {
    original: searchQuery,
    natural: result.natural,
    transformation: result.transformation,
    confidence: result.confidence,
  };
}
```

**Transformation Examples:**
| Search Query | Natural Prompt | Transformation |
|--------------|----------------|----------------|
| "best project management software" | "What is the best project management software for teams?" | question |
| "how to implement agile" | "How do I implement agile methodology in my organization?" | question |
| "slack vs teams" | "What are the differences between Slack and Microsoft Teams?" | question |
| "crm pricing" | "How much does a CRM system typically cost?" | question |

---

### Feature 4: Cross-Stage Query Variation

**Purpose:** Generate query variations across adjacent funnel stages (80% primary, 20% adjacent).

**Variation Logic:**
```typescript
// lib/services/cross-stage-variation-service.ts

export interface QueryVariation {
  primary: string[]; // 80% of queries (same funnel stage)
  adjacent: string[]; // 20% of queries (adjacent funnel stages)
  distribution: {
    awareness: number; // count
    consideration: number; // count
    decision: number; // count
  };
}

export async function generateCrossStageVariations(
  baseQuery: string,
  primaryStage: 'awareness' | 'consideration' | 'decision',
  totalQueries: number = 10
): Promise<QueryVariation> {
  const primaryCount = Math.ceil(totalQueries * 0.8); // 80%
  const adjacentCount = totalQueries - primaryCount; // 20%

  // Determine adjacent stages
  const adjacentStages = getAdjacentStages(primaryStage);

  // Generate primary stage variations
  const primaryVariations = await generateStageSpecificVariations(
    baseQuery,
    primaryStage,
    primaryCount
  );

  // Generate adjacent stage variations
  const adjacentVariations: string[] = [];
  for (const stage of adjacentStages) {
    const count = Math.ceil(adjacentCount / adjacentStages.length);
    const variations = await generateStageSpecificVariations(baseQuery, stage, count);
    adjacentVariations.push(...variations);
  }

  return {
    primary: primaryVariations,
    adjacent: adjacentVariations,
    distribution: {
      awareness: primaryStage === 'awareness' ? primaryCount : (adjacentStages.includes('awareness') ? adjacentCount / 2 : 0),
      consideration: primaryStage === 'consideration' ? primaryCount : (adjacentStages.includes('consideration') ? adjacentCount / 2 : 0),
      decision: primaryStage === 'decision' ? primaryCount : (adjacentStages.includes('decision') ? adjacentCount / 2 : 0),
    },
  };
}

function getAdjacentStages(stage: 'awareness' | 'consideration' | 'decision'): string[] {
  switch (stage) {
    case 'awareness':
      return ['consideration'];
    case 'consideration':
      return ['awareness', 'decision'];
    case 'decision':
      return ['consideration'];
  }
}

async function generateStageSpecificVariations(
  baseQuery: string,
  stage: string,
  count: number
): Promise<string[]> {
  const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY!,
  });

  const stageContext = {
    awareness: 'User is learning about the topic/problem',
    consideration: 'User is evaluating different solutions',
    decision: 'User is ready to make a purchase decision',
  }[stage];

  const prompt = `Generate ${count} natural question variations for this query, adapted to the ${stage} stage of the buyer journey:

Base Query: "${baseQuery}"
Stage Context: ${stageContext}

Generate ${count} variations that are appropriate for someone in the ${stage} stage. Make them sound natural and conversational.

Respond as JSON array of strings: ["variation 1", "variation 2", ...]`;

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 500,
    messages: [{ role: 'user', content: prompt }],
  });

  const variations = JSON.parse(response.content[0].text);
  return variations.slice(0, count);
}
```

**Example Output:**
```typescript
// Base query: "project management software"
// Primary stage: consideration
// Total queries: 10

{
  primary: [ // 8 queries (80%)
    "What are the best project management software options for teams?",
    "How do different project management tools compare?",
    "What features should I look for in project management software?",
    "Which project management platform is best for agile teams?",
    "What's the difference between Asana and Monday.com?",
    "How much does enterprise project management software cost?",
    "What are the pros and cons of cloud-based project management tools?",
    "Which project management software integrates with Slack?"
  ],
  adjacent: [ // 2 queries (20%)
    "What is project management software?", // awareness
    "How do I get started with project management software for my team?" // decision
  ],
  distribution: {
    awareness: 1,
    consideration: 8,
    decision: 1
  }
}
```

---

### Feature 5: Keyphrase Extraction

**Purpose:** Extract high-value keyphrases from content to derive natural queries.

**Extraction Logic:**
```typescript
// lib/services/keyphrase-extraction-service.ts

export interface Keyphrase {
  phrase: string; // "project management software"
  score: number; // relevance score 0-100
  frequency: number; // occurrence count
  context: string[]; // surrounding sentences
}

export async function extractKeyphrases(
  title: string,
  bodyText: string,
  maxPhrases: number = 10
): Promise<Keyphrase[]> {
  const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY!,
  });

  const prompt = `Extract the top ${maxPhrases} most important keyphrases from this content.

Title: ${title}
Content: ${bodyText.slice(0, 3000)}...

For each keyphrase, provide:
1. The phrase itself (2-5 words)
2. A relevance score (0-100, higher = more important)
3. Why it's important (brief context)

Focus on:
- Product/service names
- Technical terms
- Problem statements
- Solution descriptions
- Competitor mentions

Respond as JSON array:
[
  {
    "phrase": "keyphrase text",
    "score": 0-100,
    "context": "brief explanation of why it's important"
  }
]`;

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 1000,
    messages: [{ role: 'user', content: prompt }],
  });

  const keyphrases = JSON.parse(response.content[0].text);

  // Count frequency in body text
  const phrasesWithFrequency = keyphrases.map((kp: any) => {
    const regex = new RegExp(kp.phrase, 'gi');
    const matches = bodyText.match(regex);
    return {
      phrase: kp.phrase,
      score: kp.score,
      frequency: matches ? matches.length : 0,
      context: [kp.context],
    };
  });

  return phrasesWithFrequency.slice(0, maxPhrases);
}
```

**Example Output:**
```typescript
// Title: "10 Best Project Management Software for Remote Teams in 2025"
// Body: [article about project management tools]

[
  {
    phrase: "project management software",
    score: 95,
    frequency: 12,
    context: ["Main topic, appears in title and throughout content"]
  },
  {
    phrase: "remote teams",
    score: 88,
    frequency: 8,
    context: ["Target audience, key differentiator"]
  },
  {
    phrase: "Asana",
    score: 75,
    frequency: 6,
    context: ["Specific tool mentioned, competitor"]
  },
  {
    phrase: "task management",
    score: 70,
    frequency: 5,
    context: ["Core feature discussion"]
  },
  {
    phrase: "collaboration features",
    score: 65,
    frequency: 4,
    context: ["Important capability for remote work"]
  }
]
```

---

### Feature 6: Content-Based Query Generation

**Purpose:** Derive natural queries FROM existing content (reverse engineer content → queries).

**Generation Logic:**
```typescript
// lib/services/content-query-generation-service.ts

export interface GeneratedQuery {
  query: string;
  queryType: 'keyphrase-based' | 'topic-based' | 'problem-based';
  funnelStage: 'awareness' | 'consideration' | 'decision';
  confidence: number;
}

export async function generateQueriesFromContent(
  contentItem: ContentItem,
  maxQueries: number = 5
): Promise<GeneratedQuery[]> {
  const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY!,
  });

  const prompt = `Generate ${maxQueries} natural questions that someone would ask to discover this content.

Title: ${contentItem.title}
Content Type: ${contentItem.contentType}
Funnel Stage: ${contentItem.funnelStage}
Content Preview: ${contentItem.bodyText?.slice(0, 1500)}...

Generate questions that:
1. A person would naturally ask an AI
2. Would lead them to this content
3. Match the funnel stage (${contentItem.funnelStage})
4. Sound conversational (not keyword-stuffed)

Respond as JSON array:
[
  {
    "query": "the natural question",
    "queryType": "keyphrase-based | topic-based | problem-based",
    "confidence": 0-100
  }
]`;

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 800,
    messages: [{ role: 'user', content: prompt }],
  });

  const queries = JSON.parse(response.content[0].text);

  return queries.map((q: any) => ({
    ...q,
    funnelStage: contentItem.funnelStage,
  })).slice(0, maxQueries);
}
```

**Example Workflow:**
```
1. Content: "10 Best Project Management Software for Remote Teams"
   Funnel Stage: consideration
   ↓
2. Generate Queries:
   - "What's the best project management software for remote teams?" (topic-based)
   - "How do I choose project management software for distributed teams?" (problem-based)
   - "Which project management tools work best for remote work?" (keyphrase-based)
   - "What features should I look for in remote team management software?" (problem-based)
   - "How do Asana and Monday.com compare for remote teams?" (keyphrase-based)
   ↓
3. Use these queries in AEO assessment
   ↓
4. See if LLMs cite this content for these queries
```

---

### Feature 7: Funnel Coverage Analysis

**Purpose:** Analyze content library to identify gaps by funnel stage.

**Analysis Logic:**
```typescript
// lib/services/funnel-coverage-analysis-service.ts

export interface FunnelCoverage {
  awareness: {
    contentCount: number;
    percentage: number;
    topContentTypes: Array<{ type: string; count: number }>;
    gaps: string[]; // Missing topics/intents
  };
  consideration: {
    contentCount: number;
    percentage: number;
    topContentTypes: Array<{ type: string; count: number }>;
    gaps: string[];
  };
  decision: {
    contentCount: number;
    percentage: number;
    topContentTypes: Array<{ type: string; count: number }>;
    gaps: string[];
  };
  recommendations: string[]; // What to create next
}

export async function analyzeFunnelCoverage(organizationId: string): Promise<FunnelCoverage> {
  // 1. Get all content from library
  const allContent = await listContentItems(organizationId);

  // 2. Count by funnel stage
  const awarenessContent = allContent.filter(c => c.funnelStage === 'awareness');
  const considerationContent = allContent.filter(c => c.funnelStage === 'consideration');
  const decisionContent = allContent.filter(c => c.funnelStage === 'decision');

  const total = allContent.length;

  // 3. Analyze content types
  const analyzeContentTypes = (content: ContentItem[]) => {
    const typeCounts = content.reduce((acc, item) => {
      acc[item.contentType] = (acc[item.contentType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(typeCounts)
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);
  };

  // 4. Identify gaps using LLM
  const identifyGaps = async (content: ContentItem[], stage: string): Promise<string[]> => {
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!,
    });

    const contentTitles = content.map(c => c.title).join('\n- ');

    const prompt = `Analyze this list of ${stage} stage content and identify gaps:

Content:
- ${contentTitles}

What important ${stage} topics are missing? List 3-5 specific content gaps.

Respond as JSON array of strings: ["gap 1", "gap 2", ...]`;

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 300,
      messages: [{ role: 'user', content: prompt }],
    });

    return JSON.parse(response.content[0].text);
  };

  const awarenessGaps = await identifyGaps(awarenessContent, 'awareness');
  const considerationGaps = await identifyGaps(considerationContent, 'consideration');
  const decisionGaps = await identifyGaps(decisionContent, 'decision');

  // 5. Generate recommendations
  const generateRecommendations = (coverage: any): string[] => {
    const recommendations = [];

    if (coverage.awareness.percentage < 30) {
      recommendations.push(`Create more awareness content (currently ${coverage.awareness.percentage}%, target: 30-40%)`);
    }
    if (coverage.consideration.percentage < 40) {
      recommendations.push(`Create more consideration content (currently ${coverage.consideration.percentage}%, target: 40-50%)`);
    }
    if (coverage.decision.percentage < 20) {
      recommendations.push(`Create more decision content (currently ${coverage.decision.percentage}%, target: 20-30%)`);
    }

    // Add specific gap recommendations
    if (awarenessGaps.length > 0) {
      recommendations.push(`Address awareness gaps: ${awarenessGaps.slice(0, 2).join(', ')}`);
    }
    if (considerationGaps.length > 0) {
      recommendations.push(`Address consideration gaps: ${considerationGaps.slice(0, 2).join(', ')}`);
    }
    if (decisionGaps.length > 0) {
      recommendations.push(`Address decision gaps: ${decisionGaps.slice(0, 2).join(', ')}`);
    }

    return recommendations;
  };

  const coverage = {
    awareness: {
      contentCount: awarenessContent.length,
      percentage: Math.round((awarenessContent.length / total) * 100),
      topContentTypes: analyzeContentTypes(awarenessContent),
      gaps: awarenessGaps,
    },
    consideration: {
      contentCount: considerationContent.length,
      percentage: Math.round((considerationContent.length / total) * 100),
      topContentTypes: analyzeContentTypes(considerationContent),
      gaps: considerationGaps,
    },
    decision: {
      contentCount: decisionContent.length,
      percentage: Math.round((decisionContent.length / total) * 100),
      topContentTypes: analyzeContentTypes(decisionContent),
      gaps: decisionGaps,
    },
    recommendations: [],
  };

  coverage.recommendations = generateRecommendations(coverage);

  return coverage;
}
```

**Example Output:**
```typescript
{
  awareness: {
    contentCount: 12,
    percentage: 30, // 12/40 = 30%
    topContentTypes: [
      { type: 'blog_post', count: 8 },
      { type: 'guide', count: 4 }
    ],
    gaps: [
      "Beginner's guide to [topic]",
      "Common [problem] mistakes to avoid",
      "What is [core concept]?"
    ]
  },
  consideration: {
    contentCount: 18,
    percentage: 45, // 18/40 = 45%
    topContentTypes: [
      { type: 'blog_post', count: 10 },
      { type: 'product_page', count: 5 },
      { type: 'guide', count: 3 }
    ],
    gaps: [
      "Comparison: [product] vs competitors",
      "Detailed feature breakdown",
      "Use case examples for [industry]"
    ]
  },
  decision: {
    contentCount: 10,
    percentage: 25, // 10/40 = 25%
    topContentTypes: [
      { type: 'product_page', count: 5 },
      { type: 'landing_page', count: 3 },
      { type: 'faq', count: 2 }
    ],
    gaps: [
      "Pricing page optimization",
      "ROI calculator",
      "Customer success stories"
    ]
  },
  recommendations: [
    "Create more consideration content (currently 45%, target: 40-50%) ✅ ON TARGET",
    "Address awareness gaps: Beginner's guide to [topic], Common [problem] mistakes",
    "Address decision gaps: Pricing page optimization, ROI calculator"
  ]
}
```

---

## Implementation Plan

### Week 1: Foundation (Content Library)
- Database schema creation
- Content Library CRUD service
- Content Library API routes
- Basic UI (list, create, edit, delete)

### Week 2: Taxonomy & Classification
- Content Taxonomy Classification service
- Integrate classification into content creation
- Auto-classify on content upload
- UI: Show funnel stage + intent + type

### Week 3: Query Generation (Part 1)
- Natural Prompt Transformation service
- Keyphrase Extraction service
- Content-Based Query Generation service
- API routes for query generation

### Week 4: Query Generation (Part 2)
- Cross-Stage Query Variation service
- Integrate all query generation into assessment workflow
- Funnel Coverage Analysis service
- UI: Coverage dashboard

### Week 5: Polish & Testing
- E2E testing (content upload → classification → query generation)
- Performance optimization (batch LLM calls)
- Error handling & edge cases
- Documentation

---

## Dependencies

### NPM Packages
```bash
# Already installed:
# - @anthropic-ai/sdk (for Claude API)

# No new dependencies required
```

### Environment Variables
```bash
# Already configured:
# - ANTHROPIC_API_KEY (for Claude)
```

### Database Migration
```bash
# Create migration file
npx supabase migration new content_intelligence

# Apply migration
npx supabase db push
```

---

## Success Criteria

### Functional Requirements ✅
- [ ] Content Library CRUD works (create, read, update, delete)
- [ ] Content auto-classifies into funnel stage + intent + type
- [ ] Natural prompts generated from search queries
- [ ] Cross-stage variations generated (80/20 split)
- [ ] Keyphrases extracted from content
- [ ] Queries derived from content
- [ ] Funnel coverage analysis identifies gaps

### Non-Functional Requirements ✅
- [ ] Type-safe (0 TypeScript errors)
- [ ] All services have unit tests
- [ ] Build succeeds
- [ ] LLM calls are rate-limited and cached
- [ ] Multi-tenant secure (RLS enforced)

### Business Requirements ✅
- [ ] Query quality matches SemanticIQ
- [ ] Funnel coverage identifies $100k-$300k content opportunities
- [ ] Natural queries improve AEO assessment accuracy

---

## Timeline Estimate

**Total Time:** 4-5 weeks (160-200 hours)

### Week 1: Foundation (40 hours)
- Day 1-2: Database schema + migration (10 hours)
- Day 3-5: Content Library service + API + UI (30 hours)

### Week 2: Taxonomy (40 hours)
- Day 1-2: Classification service (15 hours)
- Day 3-4: Integration with content creation (15 hours)
- Day 5: UI improvements (10 hours)

### Week 3: Query Generation Part 1 (40 hours)
- Day 1-2: Natural Prompt Transformation (15 hours)
- Day 3: Keyphrase Extraction (10 hours)
- Day 4-5: Content-Based Query Generation (15 hours)

### Week 4: Query Generation Part 2 (40 hours)
- Day 1-2: Cross-Stage Variation (15 hours)
- Day 3: Integration with assessment workflow (10 hours)
- Day 4-5: Funnel Coverage Analysis (15 hours)

### Week 5: Polish (40 hours)
- Day 1-2: E2E testing (15 hours)
- Day 3: Performance optimization (10 hours)
- Day 4: Error handling (10 hours)
- Day 5: Documentation (5 hours)

---

## Cost Estimate

### Development Cost
- **160-200 hours** × **$150-200/hour** = **$24k-40k**

### Infrastructure Cost (Monthly)
- **Vercel:** $20/month (existing)
- **Supabase:** $25/month (existing)
- **Anthropic API:** ~$50-100/month (LLM calls for classification, query generation)
- **Total:** ~$95-145/month

---

## Next Steps After Approval

1. Create database migration for `content_library` table
2. Implement Content Library CRUD service
3. Create API routes
4. Build basic UI for content management
5. Implement taxonomy classification
6. Implement query generation services
7. Integrate with assessment workflow
8. Test E2E
9. Deploy to production

---

**Status:** 🟡 IMPLEMENTATION READY
**Phase:** 7 of 11
**Timeline:** 4-5 weeks
**Next Phase:** Phase 8 (Source Intelligence, 3-4 weeks)

---

**Gate 1 Specification Complete**
**Date:** 2025-10-26
**Ready For:** Implementation
