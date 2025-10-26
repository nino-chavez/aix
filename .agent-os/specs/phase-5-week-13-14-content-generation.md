# Gate 1 Specification: Phase 5, Week 13-14 - Content Generation Integration

**Version:** 1.0.0
**Status:** PENDING_APPROVAL
**Created:** 2025-10-26
**Workflow Mode:** Selective (2x faster, 40-50k token budget)

---

## Executive Summary

**Goal:** Enable end-to-end service delivery by integrating AI-powered content generation that transforms gap analysis into actionable content briefs and high-quality content drafts.

**Strategic Alignment:**
- **Internal Platform:** Consultant uses content briefs to deliver $100k-$300k content production services
- **Service Generation:** Closes the loop: Assess → Benchmark → Identify Gaps → Generate Content Strategy → Deliver Content
- **AEO Framework:** Content generation targets specific query gaps identified in visibility and content readiness dimensions

**Business Impact:**
- Enables Phase 3 service offering ($100k-$300k content production engagements)
- Consultant generates actionable content strategy in minutes (vs. days manually)
- Accelerates client time-to-value (gap analysis → content delivery)

---

## Feature Overview

### Feature 1: Content Brief Generator Service
**Purpose:** Auto-generate content briefs from competitive gap analysis to guide content production.

**Inputs:**
- Competitive benchmark data (GapAnalysis, MarketPosition, CompetitorScores)
- Organization domain and AEO score breakdown
- Query execution results (which queries client is losing on)

**Outputs:**
- Structured content briefs with:
  - Target query/topic
  - Funnel stage (awareness/consideration/decision)
  - Key topics and competitive insights
  - Word count recommendation
  - Content format (article, guide, FAQ, etc.)
  - Priority score (based on gap magnitude)

### Feature 2: AI Content Generation Workflow (Native Claude/GPT-4)
**Purpose:** Generate high-quality content drafts from briefs using Claude/GPT-4.

**Approach:** Native implementation (not Writesonic partnership initially)
- **Reasoning:** Full control over AEO optimization, custom prompt engineering, cost efficiency
- **Future:** Can add Writesonic integration later if volume demands it

**Workflow:**
1. Consultant selects content brief
2. System sends brief + context to Claude/GPT-4
3. LLM generates draft optimized for AEO (target query, structured data, citations)
4. Consultant reviews and refines
5. Content exported for publication

---

## Gherkin Scenarios

### Scenario 1: Generate Content Briefs from Gap Analysis

```gherkin
Feature: Content Brief Generation from Gap Analysis

  As a consultant
  I want to automatically generate content briefs from competitive gap analysis
  So that I can quickly identify high-value content opportunities for my client

  Background:
    Given a completed competitive benchmark for organization "acme.com"
    And the benchmark shows gaps in visibility (gapToLeader: 25 points)
    And the organization ranks #5 of 6 competitors
    And there are 50 completed query executions

  Scenario: Generate content briefs for visibility gaps
    Given I am viewing the competitive benchmark for "acme.com"
    When I click "Generate Content Briefs"
    Then the system analyzes queries where competitors outrank the organization
    And generates 5-10 prioritized content briefs
    And each brief includes:
      | Field               | Example Value                                      |
      | Target Query        | "best project management software for startups"    |
      | Funnel Stage        | "consideration"                                    |
      | Key Topics          | ["features", "pricing", "integrations"]            |
      | Word Count          | 2000-2500                                          |
      | Format              | "comparison guide"                                 |
      | Priority Score      | 85/100                                             |
      | Competitive Insight | "Leader cited 8 times, client 0 times"             |
    And briefs are sorted by priority (highest gap first)

  Scenario: Content brief includes AEO optimization guidance
    Given a content brief has been generated for query "how to use AI for content marketing"
    When I view the brief details
    Then I see AEO optimization recommendations:
      | Recommendation Type       | Details                                          |
      | Structured Data           | Include FAQ schema, HowTo schema                 |
      | Entity Recognition        | Mention "Claude", "GPT-4", "content marketing"   |
      | Citation Opportunities    | Link to authoritative sources (studies, tools)   |
      | Answer Quality            | Direct answer in first paragraph, then details   |
    And the brief shows which competitors are currently ranking for this query
    And the brief shows their content strategies (word count, format, topics)

  Scenario: Bulk export content briefs for team collaboration
    Given I have generated 10 content briefs
    When I click "Export Content Briefs"
    Then I can download briefs as:
      | Format | Use Case                                |
      | JSON   | Import into content production tools    |
      | CSV    | Share with content writers              |
      | PDF    | Include in client presentation          |
```

### Scenario 2: AI Content Generation from Brief

```gherkin
Feature: AI-Powered Content Generation

  As a consultant
  I want to generate high-quality content drafts from briefs using AI
  So that I can accelerate content delivery for my clients

  Background:
    Given a content brief exists for query "best CRM for small business"
    And the brief recommends a 2000-word comparison guide
    And the client domain is "acme-crm.com"
    And the AEO score shows visibility gaps in CRM-related queries

  Scenario: Generate content draft using Claude
    Given I am viewing the content brief for "best CRM for small business"
    When I click "Generate Content Draft"
    And I select "Claude (Sonnet 4.5)" as the content generation model
    Then the system sends a structured prompt to Claude including:
      | Prompt Component      | Content                                           |
      | Target Query          | "best CRM for small business"                     |
      | Word Count            | 2000-2500 words                                   |
      | Format                | Comparison guide with pros/cons                   |
      | Key Topics            | ["features", "pricing", "ease of use"]            |
      | AEO Optimization      | Include FAQ, structured data, direct answers      |
      | Client Context        | Mention "acme-crm.com" as a recommended option    |
      | Competitive Intel     | Reference competitors "salesforce", "hubspot"     |
    And Claude generates a draft in 30-60 seconds
    And the draft is displayed in an editable text editor
    And the draft quality is >85% (manual review metric)

  Scenario: Consultant refines AI-generated draft
    Given an AI-generated content draft exists
    When I review the draft
    Then I can:
      | Action                | Outcome                                          |
      | Edit inline           | Modify sections, add examples, adjust tone       |
      | Regenerate section    | Ask AI to rewrite specific paragraph             |
      | Add structured data   | Insert FAQ schema, HowTo schema                  |
      | Preview AEO score     | See estimated visibility/content readiness boost |
    And all changes are auto-saved
    And I can export the final draft as HTML, Markdown, or PDF

  Scenario: Content generation with GPT-4 fallback
    Given Claude API is unavailable or rate-limited
    When I click "Generate Content Draft"
    Then the system automatically falls back to GPT-4
    And uses equivalent prompt structure
    And notifies me which model was used
    And content quality remains >80% (manual review metric)

  Scenario: Bulk content generation for multiple briefs
    Given I have selected 5 content briefs
    When I click "Generate All Drafts"
    Then the system queues content generation jobs
    And processes them sequentially (to avoid rate limits)
    And shows progress: "3 of 5 drafts generated"
    And I receive a notification when all drafts are complete
    And can review all drafts in a batch interface
```

---

## EARS Requirements (Ubiquitous)

### Content Brief Generator Service

**REQ-1:** The system SHALL analyze competitive benchmark data to identify queries where the organization underperforms (gap > 10 points OR rank > 3).

**REQ-2:** The system SHALL generate content briefs that include target query, funnel stage, key topics, word count, format, priority score, and competitive insights.

**REQ-3:** The system SHALL prioritize content briefs by:
- Gap magnitude (weight: 40%)
- Citation frequency of competitors (weight: 30%)
- Funnel stage value (decision > consideration > awareness, weight: 20%)
- Content format feasibility (weight: 10%)

**REQ-4:** The system SHALL recommend funnel stage based on query intent:
- Informational queries → "awareness" stage
- Comparison queries → "consideration" stage
- Product/purchase queries → "decision" stage

**REQ-5:** The system SHALL recommend word count based on:
- Competitor content length (median of top 3)
- Query complexity (simple: 800-1200, moderate: 1500-2000, complex: 2500-3500)

**REQ-6:** The system SHALL include AEO optimization recommendations:
- Structured data schemas (FAQ, HowTo, Article)
- Entity mentions (competitor names, tools, concepts)
- Citation opportunities (authoritative sources)
- Answer quality guidelines (direct answer first, then details)

**REQ-7:** The system SHALL export content briefs in JSON, CSV, and PDF formats.

### AI Content Generation Workflow

**REQ-8:** The system SHALL support content generation using Claude (Sonnet 4.5) and GPT-4 as fallback.

**REQ-9:** The system SHALL construct structured prompts including:
- Target query, word count, format, key topics
- AEO optimization instructions (FAQ, structured data, citations)
- Client context (domain, product/service)
- Competitive intelligence (competitor names, strategies)

**REQ-10:** The system SHALL generate content drafts in 30-90 seconds (depending on length).

**REQ-11:** The system SHALL provide inline editing capabilities for consultants to refine AI-generated drafts.

**REQ-12:** The system SHALL support selective regeneration (regenerate specific section/paragraph).

**REQ-13:** The system SHALL auto-save draft changes every 30 seconds.

**REQ-14:** The system SHALL export final content drafts in HTML, Markdown, and PDF formats.

**REQ-15:** The system SHALL fall back to GPT-4 if Claude API fails or is rate-limited.

**REQ-16:** The system SHALL support bulk content generation (process multiple briefs sequentially).

**REQ-17:** The system SHALL track content generation costs (tokens used, API provider, timestamp).

### Performance & Quality

**REQ-18:** The system SHALL generate content briefs in < 5 seconds (for 50 query executions).

**REQ-19:** The system SHALL achieve >85% content quality on manual review (AEO optimization, accuracy, tone).

**REQ-20:** The system SHALL respect API rate limits:
- Claude: 50 requests/minute
- GPT-4: 60 requests/minute

**REQ-21:** The system SHALL retry failed content generation with exponential backoff (1s, 2s, 4s, max 3 retries).

---

## Technical Implementation

### Database Schema

**Table: `content_briefs`**
```sql
CREATE TABLE IF NOT EXISTS public.content_briefs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  competitive_benchmark_id UUID REFERENCES public.competitive_benchmarks(id),

  -- Brief Details
  target_query TEXT NOT NULL,
  funnel_stage TEXT NOT NULL CHECK (funnel_stage IN ('awareness', 'consideration', 'decision')),
  key_topics TEXT[] NOT NULL,
  word_count_min INT NOT NULL,
  word_count_max INT NOT NULL,
  content_format TEXT NOT NULL, -- 'article', 'guide', 'faq', 'comparison', 'howto'
  priority_score INT NOT NULL CHECK (priority_score >= 0 AND priority_score <= 100),

  -- Competitive Context
  competitive_insight JSONB, -- { leaderDomain, leaderCitations, clientCitations, gap }
  aeo_recommendations JSONB, -- { structuredData, entities, citations, answerQuality }

  -- Status
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'content_generated', 'reviewed', 'published')),

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- RLS Policies
ALTER TABLE public.content_briefs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view content briefs in their organization"
  ON public.content_briefs FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id FROM public.organization_users WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create content briefs in their organization"
  ON public.content_briefs FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM public.organization_users WHERE user_id = auth.uid()
    )
  );

-- Indexes
CREATE INDEX idx_content_briefs_organization ON public.content_briefs(organization_id);
CREATE INDEX idx_content_briefs_priority ON public.content_briefs(priority_score DESC);
CREATE INDEX idx_content_briefs_status ON public.content_briefs(status);
```

**Table: `content_generations`**
```sql
CREATE TABLE IF NOT EXISTS public.content_generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_brief_id UUID NOT NULL REFERENCES public.content_briefs(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  -- Generation Details
  model TEXT NOT NULL, -- 'claude-sonnet-4-5', 'gpt-4'
  prompt JSONB NOT NULL, -- Structured prompt sent to LLM
  content_draft TEXT NOT NULL, -- Generated content (Markdown)
  word_count INT NOT NULL,

  -- Quality Metrics
  quality_score INT, -- Manual review score (0-100)
  aeo_readiness_estimate JSONB, -- { visibility, contentReadiness, dataQuality, aiOptimization }

  -- Cost Tracking
  tokens_used INT NOT NULL,
  cost_usd DECIMAL(10, 4) NOT NULL,
  generation_time_ms INT NOT NULL,

  -- Status
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'reviewed', 'approved', 'published')),

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- RLS Policies
ALTER TABLE public.content_generations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view content generations in their organization"
  ON public.content_generations FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id FROM public.organization_users WHERE user_id = auth.uid()
    )
  );

-- Indexes
CREATE INDEX idx_content_generations_brief ON public.content_generations(content_brief_id);
CREATE INDEX idx_content_generations_organization ON public.content_generations(organization_id);
```

### Services

**`lib/services/content-brief-service.ts`**
- `generateContentBriefs(competitiveBenchmarkId: string): Promise<ContentBrief[]>`
- `analyzeQueryGaps(competitiveBenchmark: CompetitiveBenchmark): QueryGap[]`
- `prioritizeBriefs(briefs: ContentBrief[]): ContentBrief[]`
- `exportBriefs(briefs: ContentBrief[], format: 'json' | 'csv' | 'pdf'): Promise<Buffer>`

**`lib/services/content-generation-service.ts`**
- `generateContent(briefId: string, model: 'claude' | 'gpt4'): Promise<ContentGeneration>`
- `constructContentPrompt(brief: ContentBrief): StructuredPrompt`
- `estimateAEOReadiness(content: string, brief: ContentBrief): AEOEstimate`
- `regenerateSection(generationId: string, section: string): Promise<string>`

**`lib/api/claude-content-client.ts`**
- `generateContentDraft(prompt: StructuredPrompt): Promise<string>`
- `estimateTokens(prompt: StructuredPrompt): number`
- `trackCost(tokensUsed: number, model: string): number`

**`lib/api/gpt4-content-client.ts`**
- `generateContentDraft(prompt: StructuredPrompt): Promise<string>`
- (Same interface as Claude client for fallback)

### API Routes

**`POST /api/content/briefs/generate`**
- Input: `{ competitiveBenchmarkId: string }`
- Output: `{ briefs: ContentBrief[] }`
- Generates content briefs from competitive benchmark

**`POST /api/content/generate`**
- Input: `{ briefId: string, model?: 'claude' | 'gpt4' }`
- Output: `{ generation: ContentGeneration }`
- Generates content draft from brief

**`POST /api/content/regenerate`**
- Input: `{ generationId: string, section: string }`
- Output: `{ updatedSection: string }`
- Regenerates specific section

**`GET /api/content/briefs/export?format=json|csv|pdf&ids=uuid,uuid`**
- Exports content briefs in specified format

### UI Components

**`components/content-briefs/content-brief-list.tsx`**
- Display prioritized list of content briefs
- Filter by funnel stage, priority, status
- Bulk actions (generate all, export)

**`components/content-briefs/content-brief-card.tsx`**
- Single content brief display
- Shows target query, priority, competitive insight
- "Generate Content" button

**`components/content-generation/content-editor.tsx`**
- Rich text editor for reviewing/editing AI-generated content
- Inline regeneration controls
- AEO readiness preview

**`components/content-generation/bulk-generation-modal.tsx`**
- Bulk content generation interface
- Progress tracking
- Cost estimation

---

## Agent Assignments

### Implementers

**Agent 1: `database-engineer`**
- **Tasks:**
  - Create migration: `supabase/migrations/20251026010000_create_content_briefs.sql`
  - Create migration: `supabase/migrations/20251026020000_create_content_generations.sql`
  - Implement RLS policies for multi-tenancy
  - Create indexes for performance
- **Deliverables:** 2 migration files, RLS policies, indexes
- **Estimated Tokens:** 8k

**Agent 2: `api-engineer`**
- **Tasks:**
  - Create `lib/services/content-brief-service.ts` (brief generation, prioritization, export)
  - Create `lib/services/content-generation-service.ts` (content generation, prompt construction)
  - Create API routes: `/api/content/briefs/generate`, `/api/content/generate`, `/api/content/regenerate`
  - Implement fallback logic (Claude → GPT-4)
  - Cost tracking and rate limiting
- **Deliverables:** 2 service files, 3 API routes
- **Estimated Tokens:** 15k

**Agent 3: `llm-integration-specialist`**
- **Tasks:**
  - Create `lib/api/claude-content-client.ts` (Claude content generation client)
  - Create `lib/api/gpt4-content-client.ts` (GPT-4 fallback client)
  - Design structured prompt templates for AEO-optimized content
  - Implement token estimation and cost tracking
  - Retry logic with exponential backoff
- **Deliverables:** 2 LLM client files, prompt templates
- **Estimated Tokens:** 12k

**Agent 4: `ui-designer`**
- **Tasks:**
  - Create `components/content-briefs/content-brief-list.tsx`
  - Create `components/content-briefs/content-brief-card.tsx`
  - Create `components/content-generation/content-editor.tsx`
  - Create `components/content-generation/bulk-generation-modal.tsx`
  - Create page: `app/(auth)/content-briefs/page.tsx`
  - Implement shadcn/ui components (Card, Button, Dialog, Textarea)
- **Deliverables:** 4 components, 1 page, responsive design
- **Estimated Tokens:** 10k

**Agent 5: `testing-engineer`**
- **Tasks:**
  - Unit tests: `__tests__/unit/content-brief-service.test.ts`
  - Unit tests: `__tests__/unit/content-generation-service.test.ts`
  - Integration tests: `__tests__/integration/content-generation-api.test.ts`
  - E2E test: `__tests__/e2e/content-generation-workflow.spec.ts`
  - Mock Claude/GPT-4 API responses
  - Test fallback logic, rate limiting, cost tracking
- **Deliverables:** 4 test files, >80% coverage
- **Estimated Tokens:** 8k

### Verifiers

**Agent 6: `backend-verifier`**
- **Tasks:**
  - Verify database migrations apply cleanly
  - Verify RLS policies enforce multi-tenancy
  - Verify API routes handle errors gracefully
  - Verify cost tracking is accurate
  - Performance test: < 5s brief generation, < 90s content generation
- **Estimated Tokens:** 3k

**Agent 7: `frontend-verifier`**
- **Tasks:**
  - Verify UI matches design system (shadcn/ui, Tailwind)
  - Verify responsive design (mobile, tablet, desktop)
  - Verify accessibility (WCAG AA, keyboard navigation)
  - Verify loading states, error messages
- **Estimated Tokens:** 3k

**Agent 8: `security-verifier`**
- **Tasks:**
  - Verify RLS policies prevent cross-organization access
  - Verify API keys are not logged or exposed
  - Verify input validation (SQL injection, XSS)
  - Verify rate limiting prevents abuse
- **Estimated Tokens:** 2k

---

## Token Budget & Timeline

### Token Budget: 45,000 tokens (Selective Mode)

| Role                         | Agent Count | Tokens/Agent | Total Tokens |
|------------------------------|-------------|--------------|--------------|
| Implementers                 | 5           | 8-15k        | 53k          |
| Verifiers                    | 3           | 2-3k         | 8k           |
| **Total Estimated**          | **8**       | -            | **61k**      |
| **Buffer (15%)**             | -           | -            | **9k**       |
| **Grand Total**              | -           | -            | **70k**      |

**⚠️ Budget Adjustment Required:**
- Estimated 70k tokens exceeds Selective Mode target (40-50k)
- **Recommendation:** Use **Thorough Mode** for Week 13-14 (90k token budget)
- **Justification:** Content generation is mission-critical (enables $100k-$300k services)

### Timeline: 4-6 hours (autonomous execution)

| Phase                  | Duration   | Activities                                    |
|------------------------|------------|-----------------------------------------------|
| Gate 1 (Planning)      | 15-30 min  | Review this spec, user approval               |
| Gate 2 (Execution)     | 4-6 hours  | Autonomous agent implementation               |
| Gate 3 (Validation)    | 30-45 min  | Validation report review, user approval       |
| **Total**              | **5-7 hours** | End-to-end (with human approval gates)      |

---

## Success Criteria

### Functional Requirements
- ✅ Generate 5-10 content briefs from competitive benchmark
- ✅ Briefs prioritized by gap magnitude, citation frequency, funnel stage
- ✅ Generate content draft from brief using Claude (30-90s)
- ✅ Fallback to GPT-4 if Claude unavailable
- ✅ Consultant can edit draft inline
- ✅ Export briefs (JSON, CSV, PDF)
- ✅ Export content drafts (HTML, Markdown, PDF)

### Quality Requirements
- ✅ Content quality >85% on manual review
- ✅ Brief generation < 5 seconds
- ✅ Content generation < 90 seconds
- ✅ Test coverage >80%
- ✅ Type-check passes (0 errors)
- ✅ All tests pass

### Strategic Requirements
- ✅ Consultant-mediated workflow (NOT client self-service)
- ✅ Service generation enabled ($100k-$300k content production)
- ✅ AEO framework alignment (briefs target visibility/content readiness gaps)
- ✅ Multi-tenant isolation (RLS enforced)

---

## Risks & Mitigations

### Risk 1: Content Quality Below 85%
**Mitigation:** Iterative prompt engineering, use Sonnet 4.5 (highest quality), manual review checklist

### Risk 2: API Rate Limits
**Mitigation:** Sequential processing, exponential backoff, cost budget alerts

### Risk 3: Token Budget Overrun
**Mitigation:** Switch to Thorough Mode (90k budget), prioritize core features over nice-to-haves

### Risk 4: LLM API Downtime
**Mitigation:** Fallback to GPT-4, queue jobs for retry, notify consultant of failures

---

## Approval Checklist

**Before Gate 1 Approval, verify:**

- [ ] Strategic alignment confirmed (internal platform, service generation, AEO framework)
- [ ] Gherkin scenarios cover all user workflows
- [ ] EARS requirements are clear and testable
- [ ] Agent assignments defined with deliverables
- [ ] Token budget realistic (recommend Thorough Mode for 70k)
- [ ] Timeline acceptable (4-6 hours autonomous execution)
- [ ] Success criteria measurable
- [ ] Risks identified with mitigations

**Approval Options:**

1. **APPROVE** - Proceed to Gate 2 (autonomous execution)
2. **REQUEST CHANGES** - Specify modifications needed
3. **REJECT** - Reconsider approach

---

**End of Gate 1 Specification**
