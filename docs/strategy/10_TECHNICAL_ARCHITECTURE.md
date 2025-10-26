# AIQ Technical Architecture
**Platform Capabilities and Technology Stack**

**Version:** 1.0
**Date:** 2025-10-25
**Classification:** Internal - Technical Reference
**Purpose:** Document AIQ's technical architecture and capabilities

---

## Executive Summary

AIQ is built on a **proven, production-ready stack** that is 80-85% complete.

**Stack:** Next.js 15 + TypeScript + Supabase + Multi-LLM APIs

**Architecture:** Serverless monolith with multi-tenant SaaS infrastructure

**Status:** Production-ready foundation, needs 15-20% enhancement for consultant features

**Key Strengths:**
- Multi-LLM execution (4 providers, concurrent)
- Real-time updates (SSE, WebSocket)
- Cost tracking and budget enforcement
- Multi-tenant data isolation (RLS)
- Citation parsing (4 formats)

---

## Technology Stack

### Frontend

**Next.js 15** (App Router)
- React Server Components (default)
- Client Components (only when interactive)
- Server Actions (mutations)
- Streaming & Suspense

**React 19**
- Latest features and optimizations
- Concurrent rendering
- Automatic batching

**TypeScript** (Strict Mode)
- Type safety throughout
- No `any` types
- Explicit return types

**Tailwind CSS** + shadcn/ui
- Design system consistency
- Responsive by default
- Dark mode support

---

### Backend

**Next.js API Routes**
- Serverless functions (Vercel)
- Edge runtime (when needed)
- Server Actions (preferred for mutations)

**Supabase**
- PostgreSQL database
- Row Level Security (multi-tenancy)
- Realtime subscriptions
- Auth and user management
- Edge functions (when needed)

---

### Database

**PostgreSQL via Supabase**
- 40+ migrations (production-ready schemas)
- 25+ tables with relationships
- Row Level Security on all tables
- Materialized views (cost tracking)
- Full-text search (tsvector)
- Vector search capability (pgvector)

**Key Tables:**
- `organizations` - Multi-tenant isolation
- `llm_queries` - Query execution tracking
- `llm_responses` - AI-generated answers
- `citations` - Parsed citation data
- `cost_tracking` - Budget and forecasting
- `content_assets` - Content library
- `domain_citations` - Competitive analysis
- `user_profiles` - User roles and permissions

---

### External APIs

**LLM Providers:**
- **Anthropic Claude** (primary for query generation)
- **OpenAI GPT-4** (multi-LLM tracking)
- **Google Gemini** (multi-LLM tracking)
- **Perplexity** (AI search tracking)

**SEO/Authority APIs:**
- **Moz API** (Domain Authority, Page Authority)
- **Ahrefs API** (Domain Rating, Referring Domains)

**Analytics:**
- **Google Analytics 4** (traffic attribution)

---

## Core Capabilities

### 1. Multi-LLM Execution

**Implementation:** `lib/api/llm-client-factory.ts`

```typescript
interface LLMProvider {
  name: 'anthropic' | 'openai' | 'gemini' | 'perplexity'
  execute(query: string): Promise<LLMResponse>
  estimateCost(query: string): number
}

// Concurrent execution across all providers
const results = await Promise.all([
  anthropic.execute(query),
  openai.execute(query),
  gemini.execute(query),
  perplexity.execute(query)
])
```

**Features:**
- Concurrent execution (4 LLMs in parallel)
- Streaming support (real-time responses)
- Cost tracking per provider
- Error handling and retries
- Rate limiting

**Status:** ✅ Production-ready

---

### 2. Citation Tracking

**Implementation:** `lib/parsers/citation-parser.ts` (264 lines)

**Supported Formats:**
1. Markdown links: `[text](url)`
2. Plain URLs: `https://example.com`
3. Footnotes: `[1]` with references
4. Numbered citations: `(1)` with list

**Features:**
- Domain extraction and normalization
- Position tracking (citation order)
- Deduplication (same domain cited multiple times)
- Source categorization (primary vs. supporting)

**Output:**
```typescript
interface Citation {
  url: string
  domain: string
  position: number
  format: 'markdown' | 'plain' | 'footnote' | 'numbered'
  title?: string
  snippet?: string
}
```

**Status:** ✅ Production-ready

---

### 3. Cost Management

**Implementation:** `lib/utils/cost-tracker.ts`

**Database:**
- `cost_tracking` table (per-query costs)
- Materialized views (aggregated by org, provider)
- Budget enforcement triggers

**Features:**
- Per-query cost calculation
- Per-provider cost breakdown
- Budget alerts (80%, 90%, 100% thresholds)
- Forecasting (projected monthly costs)
- Cost optimization recommendations

**Cost Models:**
- Claude Haiku: $0.25/1M input, $1.25/1M output
- Claude Sonnet: $3/1M input, $15/1M output
- GPT-4: $10/1M input, $30/1M output
- Gemini: $0.35/1M input, $1.05/1M output

**Status:** ✅ Production-ready

---

### 4. Multi-Tenant SaaS Infrastructure

**Implementation:** Supabase Row Level Security (RLS)

**40+ RLS Policies:**
```sql
-- Example: Organizations isolation
CREATE POLICY "Users see only their org data"
ON llm_queries
FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id
    FROM user_profiles
    WHERE id = auth.uid()
  )
);
```

**Features:**
- Complete data isolation (org-level)
- User roles (Admin, Editor, Analyst, Viewer)
- Team management
- API key encryption (AES-256-GCM)
- Audit logging

**Status:** ✅ Production-ready

---

### 5. Real-Time Updates

**Implementation:** `/api/stream/query-status/[queryId]/route.ts`

**Server-Sent Events (SSE):**
```typescript
// Client-side
const eventSource = new EventSource(`/api/stream/query-status/${queryId}`)
eventSource.onmessage = (event) => {
  const update = JSON.parse(event.data)
  // Update UI in real-time
}

// Server-side
export async function GET(request: Request) {
  const stream = new TransformStream()
  const writer = stream.writable.getWriter()

  // Send updates as query executes
  writer.write(`data: ${JSON.stringify(update)}\n\n`)

  return new Response(stream.readable, {
    headers: { 'Content-Type': 'text/event-stream' }
  })
}
```

**Features:**
- Batch progress tracking (X of Y queries complete)
- Per-query status updates (queued, running, completed, failed)
- Cost accumulation updates
- Error notifications

**Status:** ✅ Production-ready

---

## Enhancement Areas (15-20% Remaining)

### To Build: AEO Readiness Score Engine

**New Service:** `lib/services/aeo-score-service.ts`

**Calculations:**
1. Overall score (weighted average of 4 sub-scores)
2. Visibility score (citation rate, competitive position)
3. Content readiness (structured data, gaps)
4. Data quality (source authority, diversity)
5. AI optimization (semantic markup, FAQs)

**Status:** 🆕 New development (Phase 1)

---

### To Build: Competitive Benchmarking

**New Service:** `lib/services/competitive-analysis-service.ts`

**Features:**
- Multi-competitor tracking (5-10 brands)
- Share of voice calculation
- Market position (#X of N)
- Gap analysis (to average, to leader)

**Database Tables:**
- `domain_citations` (schema exists ✅)
- `competitor_relationships` (schema exists ✅)
- `market_share_snapshots` (schema exists ✅)

**Status:** 🔄 Database ready, need service layer + UI

---

### To Build: Enhanced Query Generation

**Enhance:** `lib/services/llm-generator.ts`

**Current:** Basic prompts (6/10 quality)
**Target:** SemanticIQ-level prompts (9/10 quality)

**Improvements:**
- Rich taxonomy context (funnel stage + intent)
- Multiple variations per query (2-3)
- Natural language transformation
- Cross-stage variation (80/20 split)

**Status:** 🔄 Needs refactoring (Phase 1)

---

### To Build: Content Library

**New Service:** `lib/services/content-library-service.ts`

**Features:**
- CRUD operations (create, read, update, delete)
- Text extraction from URLs (Readability.js)
- Content classification (LLM-based taxonomy)
- Bulk import from sitemap

**Database:**
- `content_assets` table (schema exists ✅)

**Status:** 🔄 Database ready, need service layer + UI

---

### To Build: White-Label Reporting

**New Service:** `lib/services/report-generator.ts`

**Features:**
- PDF generation (React-PDF or Puppeteer)
- Accenture Song branding
- 11-page template (executive summary → recommendations)
- Charts and visualizations

**Status:** 🆕 New development (Phase 1)

---

## Infrastructure

### Deployment

**Vercel** (Next.js hosting)
- Automatic deployments (git push)
- Edge network (global CDN)
- Serverless functions
- Environment variables

**Cost:** $20/month (Pro plan)

---

### Database

**Supabase** (Managed PostgreSQL)
- Auto-scaling
- Point-in-time recovery
- Daily backups
- Connection pooling

**Cost:** $25/month (Pro plan)

---

### Monitoring

**Vercel Analytics**
- Performance monitoring
- Error tracking
- Web vitals

**Supabase Logs**
- Database query logs
- API logs
- Real-time monitoring

---

## Security

### Data Protection

**Encryption:**
- At rest: AES-256 (Supabase default)
- In transit: TLS 1.3
- API keys: AES-256-GCM (application-level)

**Access Control:**
- Row Level Security (all tables)
- API key per organization
- User roles and permissions
- Audit logging

---

### Compliance

**SOC 2 Type II** (via Supabase)
- Data isolation
- Access controls
- Audit logs
- Encryption

**GDPR Ready:**
- Data export API
- Right to deletion
- Consent management

---

## Performance

### Target Metrics

**Page Load:**
- Time to First Byte: <200ms
- First Contentful Paint: <1s
- Time to Interactive: <2s

**API Response:**
- Simple queries: <100ms
- LLM execution: 2-10s (depends on provider)
- Report generation: <30s

**Database:**
- Query performance: <50ms (P95)
- Connection pooling: 100 concurrent

---

### Optimization Strategies

**Caching:**
- Next.js automatic caching (React Server Components)
- SWR for client-side data
- CDN caching (static assets)

**Database:**
- Materialized views (aggregations)
- Indexes on foreign keys
- Query optimization (explain analyze)

**LLM Costs:**
- Response caching (24 hours)
- Batch processing (bulk queries)
- Cheaper models for non-critical tasks (Haiku vs. Sonnet)

---

## Development Workflow

### Local Development

```bash
# Prerequisites
node 18+
npm

# Setup
git clone <repo>
cd aiq
npm install
cp .env.example .env.local
# Add Supabase + LLM API keys

# Run locally
npm run dev
# http://localhost:3300
```

---

### Testing

**Unit Tests** (Jest)
- Services and utilities
- Business logic
- Target: 90%+ coverage

**Integration Tests**
- API routes
- Database operations
- End-to-end flows

**E2E Tests** (Playwright)
- Critical user journeys
- Multi-browser testing
- Visual regression

---

### CI/CD

**GitHub Actions:**
- Lint on PR
- Type-check on PR
- Tests on PR
- Deploy to staging (on merge to main)
- Deploy to production (on tag)

---

## Scalability

### Current Capacity

**Concurrent Users:** 100+ (Vercel Pro)
**Database Connections:** 100 (Supabase pooling)
**LLM Queries:** 1,000+ per day (rate limits)

**Cost at Scale:**
- 10 organizations × 100 queries/day = $150-300/month (LLM costs)
- Infrastructure: $45/month (fixed)
- **Total: $195-345/month**

---

### Growth Path

**100 Organizations:**
- LLM costs: $1,500-3,000/month
- Infrastructure: $45-100/month (may need Supabase Team plan)
- **Total: $1,545-3,100/month**

**Scaling Strategies:**
- Response caching (reduce LLM calls)
- Batch processing (reduce API overhead)
- Read replicas (database performance)
- Edge functions (reduce latency)

---

## Technology Decisions

### Why Next.js + TypeScript?

**Pros:**
- Full-stack framework (frontend + backend)
- Excellent async I/O (Node.js event loop)
- TypeScript for type safety
- Large ecosystem (npm packages)
- AI agent friendly (extensive training data)
- Fast development velocity

**Cons:**
- Not ideal for CPU-intensive tasks (use Edge or separate service)
- Memory usage higher than Go/Rust (acceptable for I/O workload)

**Verdict:** Excellent choice for AIQ's I/O-bound LLM orchestration

---

### Why Supabase?

**Pros:**
- Managed PostgreSQL (no ops overhead)
- Built-in auth and RLS (multi-tenancy)
- Realtime subscriptions (WebSocket)
- Edge functions (when needed)
- Generous free tier, affordable pricing

**Cons:**
- Vendor lock-in (but PostgreSQL is portable)
- Less control than self-hosted

**Verdict:** Optimal for rapid development and multi-tenant SaaS

---

### Why Multi-LLM vs. Single Provider?

**Rationale:**
- Clients need visibility across all LLMs (not just one)
- Competitive analysis requires multi-provider data
- Hedge against single-provider risk (API changes, outages)

**Trade-offs:**
- Higher complexity (multiple API integrations)
- Higher costs (4x API calls per query)
- Worth it for comprehensive AEO assessment

---

## Conclusion

AIQ's technical architecture is **production-ready** with a proven stack:
- ✅ Multi-LLM execution
- ✅ Citation tracking
- ✅ Cost management
- ✅ Multi-tenant SaaS
- ✅ Real-time updates

**Remaining work:** 15-20% enhancement for consultant features
- AEO Readiness Score engine
- Competitive benchmarking
- Enhanced query generation
- White-label reporting

**Timeline:** 16 weeks to full feature set

**Investment:** $72k development + $45/month infrastructure

**Scalability:** Proven to 100+ concurrent users, 1,000+ queries/day

---

**Document Status:** ✅ Technical architecture complete
**Owner:** Engineering Team
**Related Documents:**
- [07_PLATFORM_ROADMAP.md](./07_PLATFORM_ROADMAP.md) - 16-week implementation plan
- [09_FEATURE_PRIORITIES.md](./09_FEATURE_PRIORITIES.md) - Feature build sequence
