# Architecture Guide

**Clear Cite - Citation Analysis and Query Discovery Platform**

This document provides a comprehensive overview of the system architecture, data models, service layer design, and technical decisions.

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Technology Stack](#technology-stack)
3. [Architecture Layers](#architecture-layers)
4. [Data Models](#data-models)
5. [Service Layer](#service-layer)
6. [Real-time Architecture](#real-time-architecture)
7. [API Design](#api-design)
8. [Frontend Architecture](#frontend-architecture)
9. [Security & Performance](#security--performance)
10. [Deployment Architecture](#deployment-architecture)

---

## System Overview

### Purpose

The Clear Cite platform provides a systematic approach to **Answer Engine Optimization (AEO)** and **Generative Engine Optimization (GEO)** by:

1. Generating unbranded, problem-focused queries
2. Executing queries across multiple LLM providers
3. Tracking citations and competitive intelligence
4. Analyzing content gaps and opportunities
5. Providing actionable recommendations

### Core Design Principles

- **Real-time First**: <100ms latency for status updates via Supabase Realtime
- **Type Safety**: Strict TypeScript throughout the stack
- **Scalability**: Serverless architecture with horizontal scaling
- **Cost Efficiency**: Intelligent provider selection and query caching
- **Developer Experience**: Clear service boundaries, comprehensive types

---

## Technology Stack

### Frontend

- **Framework**: Next.js 15 (React 19)
- **Rendering**: App Router with Server Components (default) + Client Components (interactivity)
- **Language**: TypeScript 5.x (strict mode)
- **Styling**: Tailwind CSS 3.x with custom design system
- **UI Components**: shadcn/ui (Radix UI primitives)
- **State Management**: React hooks + Supabase Realtime subscriptions

### Backend

- **API Layer**: Next.js API Routes (serverless functions)
- **Database**: PostgreSQL 15+ (Supabase)
- **Real-time**: Supabase Realtime (WebSocket-based)
- **Authentication**: Supabase Auth (planned for multi-tenant phase)
- **File Storage**: Supabase Storage (planned for exports)

### External Services

- **LLM Providers**:
  - Anthropic (Claude 3.5 Sonnet)
  - OpenAI (GPT-4, GPT-4 Turbo)
  - Google (Gemini 1.5 Pro)
  - Perplexity (pplx-70b-online)
- **Embeddings**: OpenAI text-embedding-3-small
- **Hosting**: Vercel (frontend), Supabase (database)

### Development Tools

- **Testing**: Jest (unit), Playwright (E2E)
- **Linting**: ESLint with TypeScript rules
- **Type Checking**: TypeScript compiler
- **Database Migrations**: Supabase CLI
- **Version Control**: Git

---

## Architecture Layers

```
┌─────────────────────────────────────────────────────────────┐
│                     Presentation Layer                       │
│  (Next.js App Router, Server/Client Components)             │
│  - Pages (app/dashboard, app/analytics)                     │
│  - Components (components/ui, components/dashboard)         │
│  - Real-time hooks (useQueryStatus, useRealtime)            │
└───────────────────┬─────────────────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────────────────┐
│                       API Layer                              │
│  (Next.js API Routes - Serverless Functions)                │
│  - Query execution (/api/execute)                           │
│  - Server-Sent Events (/api/stream)                         │
│  - Data export (/api/export)                                │
│  - Dashboard management (/api/dashboards)                   │
└───────────────────┬─────────────────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────────────────┐
│                     Service Layer                            │
│  (Business Logic - lib/services/)                           │
│  - LLMService: Provider integrations                        │
│  - QueryService: Query execution, batch processing          │
│  - CitationService: Citation tracking, analysis             │
│  - CostService: Cost tracking, budgets, forecasting         │
│  - ExportService: Data export to CSV, JSON, Excel, PDF      │
│  - DashboardService: Custom dashboards, widgets             │
└───────────────────┬─────────────────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────────────────┐
│                      Data Layer                              │
│  (PostgreSQL via Supabase)                                  │
│  - Core: llm_queries, llm_responses, citations              │
│  - Cost: cost_events, budgets, budget_alerts               │
│  - Intelligence: citation_snapshots, competitive_domains    │
│  - Content: citation_gaps, content_assets, query_topics     │
│  - Dashboards: custom_dashboards, dashboard_widgets         │
└───────────────────┬─────────────────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────────────────┐
│                   Real-time Layer                            │
│  (Supabase Realtime - WebSocket subscriptions)              │
│  - Query status updates (<100ms latency)                    │
│  - Batch execution progress                                 │
│  - Budget alert notifications                               │
│  - Citation change events                                   │
└─────────────────────────────────────────────────────────────┘
```

---

## Data Models

### Core Domain Models

#### 1. Query Execution

**`llm_queries`** - Stores all queries executed across LLMs
```sql
CREATE TABLE llm_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_text TEXT NOT NULL,
  persona_id TEXT,
  journey_stage TEXT CHECK (journey_stage IN ('awareness', 'consideration', 'decision')),
  problem_focused BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**`llm_responses`** - Stores responses from each LLM provider
```sql
CREATE TABLE llm_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_id UUID NOT NULL REFERENCES llm_queries(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity')),
  model TEXT NOT NULL,
  response_text TEXT NOT NULL,
  tokens_input INTEGER NOT NULL DEFAULT 0,
  tokens_output INTEGER NOT NULL DEFAULT 0,
  tokens_total INTEGER GENERATED ALWAYS AS (tokens_input + tokens_output) STORED,
  cost DECIMAL(10, 6) NOT NULL DEFAULT 0,
  latency_ms INTEGER NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(query_id, provider)
);
```

**`citations`** - Citations extracted from LLM responses
```sql
CREATE TABLE citations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  response_id UUID NOT NULL REFERENCES llm_responses(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  domain TEXT NOT NULL,
  title TEXT,
  snippet TEXT,
  position INTEGER NOT NULL,
  citation_type TEXT CHECK (citation_type IN ('markdown', 'numbered', 'plain_url', 'inline', 'native')),
  source_text TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 2. Batch Execution

**`batch_executions`** - Tracks batch execution runs
```sql
CREATE TABLE batch_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT,
  description TEXT,
  total_queries INTEGER NOT NULL DEFAULT 0,
  completed_queries INTEGER NOT NULL DEFAULT 0,
  failed_queries INTEGER NOT NULL DEFAULT 0,
  total_cost DECIMAL(10, 6) NOT NULL DEFAULT 0,
  status TEXT CHECK (status IN ('pending', 'running', 'completed', 'failed')) DEFAULT 'pending',
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**`batch_execution_queries`** - Many-to-many mapping
```sql
CREATE TABLE batch_execution_queries (
  batch_id UUID NOT NULL REFERENCES batch_executions(id) ON DELETE CASCADE,
  query_id UUID NOT NULL REFERENCES llm_queries(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (batch_id, query_id)
);
```

#### 3. Cost Tracking (Phase 13)

**`cost_events`** - All cost-generating events
```sql
CREATE TABLE cost_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  event_type TEXT CHECK (event_type IN ('query_execution', 'embedding_generation', 'export')) NOT NULL,
  resource_id UUID NOT NULL, -- Reference to llm_response, query_embedding, etc.
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  tokens_input INTEGER DEFAULT 0,
  tokens_output INTEGER DEFAULT 0,
  cost DECIMAL(10, 6) NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**`budgets`** - Budget configuration and tracking
```sql
CREATE TABLE budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  name TEXT NOT NULL,
  period TEXT CHECK (period IN ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  spent DECIMAL(10, 2) DEFAULT 0,
  status TEXT CHECK (status IN ('active', 'exceeded', 'archived')) DEFAULT 'active',
  alert_threshold DECIMAL(5, 2) DEFAULT 80.0,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 4. Citation Intelligence (Phase 14)

**`citation_snapshots`** - Point-in-time citation tracking
```sql
CREATE TABLE citation_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  domain TEXT NOT NULL,
  position INTEGER NOT NULL,
  snapshot_date DATE NOT NULL,
  snapshot_type TEXT CHECK (snapshot_type IN ('daily', 'weekly', 'monthly')) NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**`citation_events`** - Track citation changes over time
```sql
CREATE TABLE citation_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  query_id UUID REFERENCES llm_queries(id),
  domain TEXT NOT NULL,
  event_type TEXT CHECK (event_type IN ('new', 'lost', 'position_up', 'position_down')) NOT NULL,
  old_position INTEGER,
  new_position INTEGER,
  provider TEXT NOT NULL,
  detected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**`competitive_domains`** - Competitor tracking
```sql
CREATE TABLE competitive_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  domain TEXT NOT NULL,
  is_competitor BOOLEAN DEFAULT false,
  is_your_domain BOOLEAN DEFAULT false,
  category TEXT,
  metadata JSONB DEFAULT '{}',
  CONSTRAINT unique_org_domain UNIQUE (org_id, domain)
);
```

#### 5. Content Strategy (Phase 16)

**`citation_gaps`** - Content opportunities
```sql
CREATE TABLE citation_gaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  query_text TEXT NOT NULL,
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  your_citations INTEGER DEFAULT 0,
  competitor_citations INTEGER DEFAULT 0,
  opportunity_score DECIMAL(8, 2) NOT NULL,
  difficulty TEXT CHECK (difficulty IN ('low', 'medium', 'high')) NOT NULL,
  suggested_content_type TEXT,
  suggested_topics JSONB DEFAULT '[]'::jsonb,
  analyzed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**`content_assets`** - Track content performance
```sql
CREATE TABLE content_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  content_type TEXT CHECK (content_type IN ('blog_post', 'guide', 'product_page', 'faq', 'comparison', 'tutorial', 'case_study', 'whitepaper')) NOT NULL,
  published_at TIMESTAMP WITH TIME ZONE,
  last_updated_at TIMESTAMP WITH TIME ZONE,
  target_queries TEXT[] DEFAULT '{}',
  primary_topic TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**`query_topics`** - Semantic clustering
```sql
CREATE TABLE query_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  emoji TEXT,
  color TEXT,
  is_auto_generated BOOLEAN DEFAULT true,
  cluster_method TEXT CHECK (cluster_method IN ('kmeans', 'hierarchical', 'manual', 'ai_suggested')),
  query_count INTEGER DEFAULT 0,
  total_citations INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**`query_embeddings`** - Vector embeddings for similarity
```sql
CREATE TABLE query_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL,
  embedding_model TEXT NOT NULL,
  embedding_dimensions INTEGER NOT NULL,
  embedding_vector JSONB NOT NULL, -- Will migrate to VECTOR type when pgvector available
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 6. Dashboards & Reports (Phase 18)

**`custom_dashboards`** - User-created dashboards
```sql
CREATE TABLE custom_dashboards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  layout JSONB NOT NULL, -- Grid layout configuration
  is_default BOOLEAN DEFAULT false,
  is_public BOOLEAN DEFAULT false,
  share_token TEXT UNIQUE,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**`dashboard_widgets`** - Individual dashboard widgets
```sql
CREATE TABLE dashboard_widgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dashboard_id UUID REFERENCES custom_dashboards(id) ON DELETE CASCADE,
  widget_type TEXT NOT NULL,
  title TEXT NOT NULL,
  config JSONB NOT NULL,
  position JSONB NOT NULL, -- {x, y, w, h} grid position
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

---

## Service Layer

### Design Principles

1. **Single Responsibility**: Each service handles one domain
2. **Dependency Injection**: Pass dependencies via constructor
3. **Type Safety**: Explicit input/output types
4. **Error Handling**: Throw typed errors with context
5. **Testability**: Easy to mock dependencies

### Core Services

#### LLMService

**Responsibilities**:
- Execute queries across LLM providers
- Handle rate limiting and retries
- Parse citations from responses
- Calculate costs

**Key Methods**:
```typescript
class LLMService {
  async executeQuery(provider: string, query: string): Promise<LLMResponse>
  async parseCitations(response: string, provider: string): Promise<Citation[]>
  async calculateCost(provider: string, tokens: TokenUsage): Promise<number>
}
```

**Providers**:
- **Claude**: Anthropic SDK, supports citations in markdown
- **GPT-4**: OpenAI SDK, manual citation parsing
- **Gemini**: Google AI SDK, grounding citations
- **Perplexity**: REST API, native citation support

#### QueryService

**Responsibilities**:
- Query execution orchestration
- Batch processing
- Query library management
- Status tracking

**Key Methods**:
```typescript
class QueryService {
  async executeQuery(queryId: string, providers: string[]): Promise<void>
  async executeBatch(batchId: string): Promise<void>
  async getQueryStatus(queryId: string): Promise<QueryStatus>
  async createQuerySet(name: string, queries: string[]): Promise<QuerySet>
}
```

#### CitationService

**Responsibilities**:
- Citation extraction and normalization
- Citation tracking over time
- Volatility analysis
- Competitive intelligence

**Key Methods**:
```typescript
class CitationService {
  async trackCitations(queryId: string): Promise<void>
  async analyzeVolatility(domain: string, period: string): Promise<VolatilityReport>
  async getCompetitiveIntel(orgId: string): Promise<CompetitiveReport>
  async detectCitationEvents(queryId: string): Promise<CitationEvent[]>
}
```

#### CostService

**Responsibilities**:
- Cost event tracking
- Budget management
- Forecasting
- Alert generation

**Key Methods**:
```typescript
class CostService {
  async trackCost(event: CostEvent): Promise<void>
  async getBudgetStatus(budgetId: string): Promise<BudgetStatus>
  async forecastSpending(orgId: string, period: string): Promise<Forecast>
  async checkBudgetAlerts(budgetId: string): Promise<BudgetAlert[]>
}
```

#### ExportService

**Responsibilities**:
- Data export to various formats
- Template management
- Scheduled exports

**Key Methods**:
```typescript
class ExportService {
  async exportToCSV(data: any[], options: ExportOptions): Promise<string>
  async exportToJSON(data: any[], options: ExportOptions): Promise<string>
  async exportToExcel(data: any[], options: ExportOptions): Promise<Blob> // Planned
  async exportToPDF(data: any[], options: ExportOptions): Promise<Blob> // Planned
}
```

#### DashboardService

**Responsibilities**:
- Dashboard CRUD operations
- Widget management
- Layout persistence
- Public sharing

**Key Methods**:
```typescript
class DashboardService {
  async createDashboard(dashboard: Dashboard): Promise<Dashboard>
  async updateLayout(dashboardId: string, layout: Layout): Promise<void>
  async addWidget(dashboardId: string, widget: Widget): Promise<Widget>
  async generateShareToken(dashboardId: string): Promise<string>
}
```

---

## Real-time Architecture

### Supabase Realtime

**Migration from Polling to Realtime** (ADR-001):
- **Before**: Polling every 1-5 seconds (high latency, wasted requests)
- **After**: WebSocket subscriptions with <100ms latency

**Implementation**:

```typescript
// Server-side: Update query status
await supabase
  .from('llm_queries')
  .update({ status: 'completed' })
  .eq('id', queryId);
// Triggers Realtime notification automatically

// Client-side: Subscribe to changes
const channel = supabase
  .channel('query-status')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'llm_queries',
    filter: `id=eq.${queryId}`
  }, (payload) => {
    setStatus(payload.new.status);
  })
  .subscribe();
```

**Enabled Tables**:
- `llm_queries` - Query status updates
- `llm_responses` - Response completion
- `batch_executions` - Batch progress
- `budget_alerts` - Alert notifications
- `citation_events` - Citation changes

---

## API Design

### REST API Endpoints

#### Query Execution
- `POST /api/execute/query` - Execute single query
- `POST /api/execute/batch` - Execute batch of queries
- `GET /api/execute/status/:queryId` - Get query status

#### Server-Sent Events (SSE)
- `GET /api/stream/query-status/:queryId` - Stream query status
- `GET /api/stream/batch-status/:batchId` - Stream batch progress

#### Data Export
- `POST /api/export/csv` - Export to CSV
- `POST /api/export/json` - Export to JSON
- `POST /api/export/excel` - Export to Excel (planned)
- `POST /api/export/pdf` - Export to PDF (planned)

#### Dashboards
- `GET /api/dashboards` - List dashboards
- `POST /api/dashboards` - Create dashboard
- `PUT /api/dashboards/:id` - Update dashboard
- `DELETE /api/dashboards/:id` - Delete dashboard
- `POST /api/dashboards/:id/widgets` - Add widget

### API Response Format

```typescript
// Success response
{
  success: true,
  data: T,
  meta?: {
    total?: number,
    page?: number,
    limit?: number
  }
}

// Error response
{
  success: false,
  error: {
    code: string,
    message: string,
    details?: any
  }
}
```

---

## Frontend Architecture

### Server Components (Default)

Used for:
- Initial page loads
- Data fetching
- SEO-optimized content
- Static layouts

```typescript
// app/dashboard/page.tsx
export default async function DashboardPage() {
  const data = await fetchDashboardData();
  return <Dashboard data={data} />;
}
```

### Client Components

Used for:
- User interactions
- Real-time updates
- Form inputs
- Animations

```typescript
// components/dashboard/QueryExecutor.tsx
"use client";

export function QueryExecutor({ queryId }: { queryId: string }) {
  const { status } = useQueryStatus(queryId);
  // ...
}
```

### Custom Hooks

**`useQueryStatus`** - Real-time query status
```typescript
export function useQueryStatus(queryId: string) {
  const [status, setStatus] = useState<QueryStatus>('pending');

  useEffect(() => {
    const channel = supabase
      .channel(`query-${queryId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'llm_queries',
        filter: `id=eq.${queryId}`
      }, (payload) => setStatus(payload.new.status))
      .subscribe();

    return () => channel.unsubscribe();
  }, [queryId]);

  return { status };
}
```

**`useRealtime`** - Generic Realtime hook
```typescript
export function useRealtime<T>(
  table: string,
  filter: string,
  callback: (payload: T) => void
) {
  // Implementation
}
```

---

## Security & Performance

### Security

- **API Keys**: Stored in environment variables, never exposed to client
- **Input Validation**: Zod schemas for all API inputs
- **SQL Injection**: Parameterized queries via Supabase client
- **Rate Limiting**: Per-provider rate limits enforced
- **Row Level Security**: Planned for multi-tenant phase

### Performance

- **Server Components**: Reduce client-side JavaScript
- **Database Indexes**: Optimized for common queries
- **Real-time**: Sub-100ms latency for status updates
- **Caching**: Query result caching (planned)
- **CDN**: Static assets served from Vercel Edge Network

### Cost Optimization

- **Provider Selection**: Route to cheapest provider for query type
- **Token Limits**: Enforce max tokens per query
- **Budget Enforcement**: Hard stops when budget exceeded
- **Query Deduplication**: Cache identical queries (planned)

---

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Vercel Edge                          │
│  - Global CDN                                               │
│  - Static asset delivery                                    │
│  - Edge functions (planned)                                 │
└───────────────────┬─────────────────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────────────────┐
│                    Vercel (Frontend)                         │
│  - Next.js App (US East)                                    │
│  - Serverless API Routes                                    │
│  - Automatic scaling                                        │
└───────────────────┬─────────────────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────────────────┐
│                 Supabase (Database + Realtime)               │
│  - PostgreSQL 15+ (US East)                                 │
│  - Realtime WebSocket server                                │
│  - Connection pooling (Supavisor)                           │
│  - Automatic backups                                        │
└───────────────────┬─────────────────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────────────────┐
│                   External LLM APIs                          │
│  - Anthropic (Claude)                                       │
│  - OpenAI (GPT-4)                                           │
│  - Google (Gemini)                                          │
│  - Perplexity (pplx)                                        │
└─────────────────────────────────────────────────────────────┘
```

### Environment Configuration

**Development**:
- Local Next.js server (`npm run dev`)
- Remote Supabase database (linked)
- Local migrations with `supabase db reset`

**Production**:
- Vercel deployment (automatic on `git push`)
- Supabase production database
- Environment variables via Vercel dashboard

---

## Additional Resources

- **[Developer Guide](./DEVELOPER_GUIDE.md)** - Setup, conventions, workflows
- **[ADR-001](./docs/decisions/ADR-001-realtime-query-status-updates.md)** - Real-time migration
- **[Phase Documentation](./docs/phases/)** - Implementation details for each phase

---

**Questions?** Refer to the [Developer Guide](./DEVELOPER_GUIDE.md) for troubleshooting and common workflows.
