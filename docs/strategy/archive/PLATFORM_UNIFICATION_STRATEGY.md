# Platform Unification Strategy: AIQ + SemanticIQ

**Status:** Strategic Decision Document
**Date:** 2025-10-20
**Authors:** Architecture Team
**Context:** Pre-production evaluation of two complementary prototypes

---

## Executive Summary

We have two production-quality prototypes with complementary feature sets and zero users. This document provides a framework-agnostic analysis to determine the optimal path forward: merge, migrate, or greenfield rebuild.

### The Two Applications

**AIQ (Answer Intelligence Quotient)**
- **Focus:** Measure brand visibility in AI-generated answers across multiple LLMs
- **Stack:** Next.js 15, TypeScript, Supabase (PostgreSQL), Tailwind CSS
- **Strengths:** Multi-LLM testing, cost tracking, multi-tenant SaaS, real-time updates
- **Deployment:** Vercel + Supabase (serverless, managed)

**SemanticIQ**
- **Focus:** Privacy-first semantic content intelligence with local embeddings
- **Stack:** Python 3.11, FastAPI, Streamlit, Weaviate, PyTorch
- **Strengths:** Local ML/NLP, vector search, web crawler, content taxonomy
- **Deployment:** Docker Compose (self-hosted)

### Key Finding

**These are not competing products—they solve complementary problems.** The optimal unified platform requires features from both, but current implementations reflect different architectural philosophies.

---

## Part 1: Feature Intent Analysis

### Domain 1: Content Intelligence

**Intent:** Understand what content says and means

**Capabilities Required:**
- Extract text from web (sitemap crawling, single URLs, batch processing)
- Compute semantic representations (vector embeddings, 1024-dimensional)
- Classify by taxonomy (funnel stage, user intent, content type)
- Find similar content (vector similarity search, clustering)
- Cluster and visualize relationships (UMAP, network graphs)
- Extract key topics/phrases (ML-based keyphrase extraction)

**Current Implementation:**
- **AIQ:** ❌ None (manual content paste only)
- **SemanticIQ:** ✅ Complete (BGE-Large embeddings, Weaviate, taxonomy classifier)

**Technical Requirements:**
- Large model loading (1.34GB BGE embeddings)
- GPU/MPS acceleration for inference
- Batch matrix operations (NumPy, PyTorch)
- Scientific computing (scikit-learn, UMAP)

---

### Domain 2: Query Generation & Testing

**Intent:** Generate and execute test queries at scale

**Capabilities Required:**
- Generate search queries from topics/keyphrases (80-100 per article)
- Create natural conversational prompts (not template spam)
- Execute against multiple LLMs concurrently (4+ providers)
- Stream responses in real-time (SSE or WebSocket)
- Parse structured responses (citations, references)
- Cross-stage variation (test content across funnel stages)

**Current Implementation:**
- **AIQ:** ✅ Multi-LLM execution, ⚠️ Basic query generation
- **SemanticIQ:** ✅ Hybrid query generation (semantic + template), ✅ Natural prompts

**Technical Requirements:**
- Concurrent API calls (4+ LLMs simultaneously)
- Streaming response handling
- Timeout management, automatic retries
- Rate limiting per provider

---

### Domain 3: Citation Intelligence

**Intent:** Track what LLMs cite and why

**Capabilities Required:**
- Extract citations/references from LLM responses
- Match citations to content corpus (semantic similarity)
- Compute citation-content similarity scores
- Track citation patterns over time (volatility, trends)
- Competitive domain analysis (market share, displacement)
- Citation position tracking (1st citation = highest authority)

**Current Implementation:**
- **AIQ:** ✅ Multi-provider citation tracking, domain analysis, trends
- **SemanticIQ:** ⚠️ OpenAI only, basic citation extraction

**Technical Requirements:**
- Response parsing (multiple LLM citation formats)
- Domain extraction and normalization
- Time-series analysis
- Competitive benchmarking

---

### Domain 4: Analytics & Monitoring

**Intent:** Measure performance and cost

**Capabilities Required:**
- Cost tracking per query/provider/time period
- Citation rate metrics and trends
- Budget management and threshold alerts
- Forecasting (cost, citation trends)
- Query performance analytics
- Content gap analysis

**Current Implementation:**
- **AIQ:** ✅ Complete (cost tracking, budgets, alerts, forecasting)
- **SemanticIQ:** ❌ None

**Technical Requirements:**
- Time-series data storage
- Aggregation queries (daily/weekly/monthly rollups)
- Alert scheduling
- Report generation

---

### Domain 5: Collaboration & Automation

**Intent:** Enable team workflows and scheduled operations

**Capabilities Required:**
- Multi-user access with role-based permissions (Admin, Editor, Analyst, Viewer)
- Scheduled query execution (cron-like, daily/weekly/monthly)
- Alert notifications (email, in-app)
- Report generation and sharing (PDF, CSV, public links)
- API access for integrations
- Multi-tenant data isolation

**Current Implementation:**
- **AIQ:** ✅ Complete (multi-tenant, RBAC, scheduled queries, reports)
- **SemanticIQ:** ❌ Single-user only

**Technical Requirements:**
- Authentication and authorization
- Background job processing
- Row-level security (multi-tenancy)
- Notification delivery

---

## Part 2: Technology Selection by Domain

### Framework-Agnostic Evaluation

This analysis ignores current implementations and selects optimal technologies based on problem domain requirements.

---

### Domain 1: Content Intelligence (ML/NLP)

**Requirements:**
- Load large models (1.34GB BGE embeddings)
- GPU/MPS acceleration
- Batch matrix operations
- Scientific computing (clustering, dimensionality reduction)

**Technology Options:**

| Language | Ecosystem | Performance | Production Maturity | Score |
|----------|-----------|-------------|---------------------|-------|
| **Python** | NumPy, PyTorch, scikit-learn, CUDA native, entire ML ecosystem | Excellent for ML | Industry standard (99% of production ML) | ⭐⭐⭐⭐⭐ |
| TypeScript | @xenova/transformers (WASM), limited | Poor (no GPU, slower, limited models) | Experimental | ⭐⭐ |
| Rust | candle, burn (immature) | Excellent | Early stage | ⭐⭐⭐ |
| Go | None | N/A | No ecosystem | ⭐ |

**Winner: Python** - Not debatable. 99% of production ML is Python.

---

### Domain 2: Query Execution (Async I/O)

**Requirements:**
- Concurrent API calls (4+ LLMs simultaneously)
- Streaming responses (SSE/WebSocket)
- Timeout management, retries
- Rate limiting

**Technology Options:**

| Language | Concurrency Model | Ecosystem | Developer Experience | Score |
|----------|-------------------|-----------|----------------------|-------|
| **Go** | Goroutines (native, lightweight) | Excellent HTTP clients | Verbose error handling | ⭐⭐⭐⭐⭐ |
| **Elixir** | GenServer/OTP (fault-tolerant) | Phoenix, excellent | Smaller talent pool | ⭐⭐⭐⭐⭐ |
| TypeScript | async/await, Promises | Excellent (Node.js ecosystem) | Great DX | ⭐⭐⭐⭐ |
| Python | asyncio, aiohttp | Good (improving) | GIL limits true parallelism | ⭐⭐⭐ |

**Winner: Go or Elixir** (ideal), **TypeScript** (acceptable), **Python** (workable)

**Verdict:** Python's asyncio is "good enough" for this use case. GIL doesn't matter for I/O-bound operations (LLM API calls).

---

### Domain 3: Vector Database

**Requirements:**
- Store 1024-dimensional embeddings
- Fast similarity search (HNSW indexing)
- Metadata filtering (by funnel stage, intent, etc.)
- Self-hosted option (privacy requirement)

**Technology Options:**

| Option | Performance | Operational Complexity | Features | Score |
|--------|-------------|------------------------|----------|-------|
| **pgvector** | Good (<10M vectors) | Low (PostgreSQL extension) | Familiar SQL, simple | ⭐⭐⭐⭐⭐ |
| Weaviate | Excellent | Medium (separate service) | Full-featured, GraphQL | ⭐⭐⭐⭐ |
| Qdrant | Excellent (Rust) | Medium (separate service) | Fast, gRPC, open-source | ⭐⭐⭐⭐⭐ |
| Pinecone | Excellent | Low (managed) | Vendor lock-in, expensive | ⭐⭐⭐ |

**Winner: pgvector** (if <10M vectors) or **Qdrant** (if scaling to >10M)

**Verdict:** Use pgvector. Simpler operations (no separate service), leverages existing PostgreSQL, HNSW indexing is sufficient for this scale.

---

### Domain 4: Relational Database

**Requirements:**
- Multi-tenant with row-level security
- Time-series analytics (cost tracking, citation trends)
- JSONB for flexible schemas
- Real-time subscriptions (bonus)

**Technology Options:**

| Option | Features | Ecosystem | Operational Complexity | Score |
|--------|----------|-----------|------------------------|-------|
| **PostgreSQL** | Industry standard, mature, extensions (pgvector) | Massive | Medium (manual setup) | ⭐⭐⭐⭐⭐ |
| Supabase | Managed Postgres + realtime + auth | Good | Low (fully managed) | ⭐⭐⭐⭐⭐ |
| MySQL | Mature | Large | Medium | ⭐⭐⭐ |

**Winner: PostgreSQL** (self-hosted) or **Supabase** (managed)

**Verdict:** PostgreSQL is the standard. Supabase adds realtime/auth out-of-box but introduces vendor dependency.

---

### Domain 5: Frontend

**Requirements:**
- Real-time dashboard updates
- Complex charts and visualizations (Recharts, Plotly)
- Responsive mobile experience
- Fast interactions, optimistic UI updates

**Technology Options:**

| Framework | Ecosystem | Developer Experience | SSR/Streaming | Score |
|-----------|-----------|----------------------|---------------|-------|
| **Next.js** | Massive (React ecosystem) | Excellent | Yes (App Router, RSC) | ⭐⭐⭐⭐⭐ |
| SvelteKit | Growing | Excellent (less boilerplate) | Yes | ⭐⭐⭐⭐ |
| Phoenix LiveView | Good (Elixir) | Good (server-rendered) | Native real-time | ⭐⭐⭐⭐ |
| Streamlit | Limited (Python dashboards) | Rapid prototyping | No (page reloads) | ⭐⭐ |

**Winner: Next.js** - Best ecosystem, proven at scale, excellent DX.

**Alternative:** Phoenix LiveView (if using Elixir backend).

---

## Part 3: Architecture Patterns

### Pattern A: Python Monolith + React Frontend

```
┌─────────────────────────────────────┐
│     Next.js Frontend (Static)       │ ← Build-time SSG, client-side routing
│     - No server, just static files  │
│     - API calls via fetch()         │
└─────────────────┬───────────────────┘
                  │ HTTP/JSON
                  ▼
┌─────────────────────────────────────┐
│        FastAPI Backend (Python)      │
│  ┌──────────────────────────────┐   │
│  │ Routes (API endpoints)        │   │
│  │  /api/queries                 │   │
│  │  /api/embeddings              │   │
│  │  /api/crawl                   │   │
│  └──────────────────────────────┘   │
│  ┌──────────────────────────────┐   │
│  │ Services                      │   │
│  │  - LLM execution (asyncio)    │   │
│  │  - Embedding generation       │   │
│  │  - Content extraction         │   │
│  │  - Taxonomy classification    │   │
│  └──────────────────────────────┘   │
│  ┌──────────────────────────────┐   │
│  │ Background Jobs               │   │
│  │  - pg-boss (Python client)    │   │
│  │  - Scheduled queries          │   │
│  │  - Report generation          │   │
│  └──────────────────────────────┘   │
└─────────────────┬───────────────────┘
                  │
                  ▼
┌─────────────────────────────────────┐
│    PostgreSQL + pgvector            │
│     - Relational data               │
│     - Vector embeddings             │
│     - Multi-tenant RLS              │
└─────────────────────────────────────┘
```

**Pros:**
- ✅ Single backend runtime (Python only)
- ✅ ML is first-class citizen (not afterthought)
- ✅ Simpler deployment (2 services: frontend + backend)
- ✅ Shared dependencies and type definitions
- ✅ No network latency for embeddings (all local)
- ✅ Easier debugging (single codebase for backend)

**Cons:**
- ⚠️ Python async I/O less elegant than Go/Elixir
- ⚠️ GIL limits true parallelism (doesn't matter for I/O-bound)
- ⚠️ FastAPI lacks Next.js SSR/streaming capabilities
- ⚠️ Real-time updates require WebSocket or SSE setup

**Best For:** ML-heavy workflows, smaller teams, rapid prototyping, privacy-first deployments

**Deployment:**
- Frontend: Vercel, Cloudflare Pages, Netlify (static hosting)
- Backend: Railway, Render, Fly.io, Modal (Python hosting)
- Database: Supabase, Railway Postgres, self-hosted

---

### Pattern B: TypeScript Monolith + Python Sidecar

```
┌─────────────────────────────────────────────────┐
│       Next.js (Frontend + API Routes)           │
│  ┌──────────────────────────────────┐           │
│  │ Server Components (SSR)          │           │
│  │  - Streaming                     │           │
│  │  - Real-time (Supabase)          │           │
│  └──────────────────────────────────┘           │
│  ┌──────────────────────────────────┐           │
│  │ API Routes (TypeScript)          │           │
│  │  - LLM execution (native async)  │           │
│  │  - Cost tracking                 │           │
│  │  - Query management              │           │
│  │  - Calls Python for ML only ─────┼───────┐   │
│  └──────────────────────────────────┘           │
└──────────────────────┬──────────────────────────┘
                       │                          │
                       │                          │ HTTP
                       │                          ▼
                       │              ┌──────────────────────┐
                       │              │  Python ML Service   │
                       │              │  ┌─────────────────┐ │
                       │              │  │ FastAPI Routes  │ │
                       │              │  │ /embed          │ │
                       │              │  │ /classify       │ │
                       │              │  │ /crawl          │ │
                       │              │  └─────────────────┘ │
                       │              │  ┌─────────────────┐ │
                       │              │  │ ML Models       │ │
                       │              │  │ BGE-Large       │ │
                       │              │  │ Taxonomy        │ │
                       │              │  └─────────────────┘ │
                       │              └──────────────────────┘
                       ▼                          │
┌──────────────────────────────────────────────────┐
│          PostgreSQL + pgvector                   │
│           ▲                                      │
│           └──────────────────────────────────────┘
```

**Pros:**
- ✅ Next.js strengths (SSR, streaming, real-time)
- ✅ TypeScript for 85% of codebase (familiar to many teams)
- ✅ Node.js async I/O is excellent
- ✅ Python only for ML (small surface area)
- ✅ Leverage existing AIQ codebase

**Cons:**
- ⚠️ Two runtimes to deploy and maintain
- ⚠️ Network latency for embeddings (100-200ms HTTP overhead)
- ⚠️ Python sidecar still needed (operational complexity)
- ⚠️ Integration complexity (error handling across services)
- ❌ ML is "second-class" (external service, not core)

**Best For:** TypeScript-heavy teams, fast timeline (leverage AIQ), SaaS products where Next.js ecosystem matters

**Deployment:**
- Next.js: Vercel (serverless functions)
- Python: Railway, Modal, Render (containerized)
- Database: Supabase (managed)

---

### Pattern C: Polyglot Microservices

```
┌──────────────────────────────────┐
│   Next.js Frontend               │
└─────────────┬────────────────────┘
              │
              ▼
┌──────────────────────────────────┐
│   API Gateway (Next.js or Kong)  │
└─────┬────────┬──────────┬────────┘
      │        │          │
      ▼        ▼          ▼
┌─────────┐ ┌────────┐ ┌──────────┐
│ Python  │ │  Go    │ │TypeScript│
│ ML/NLP  │ │ Query  │ │Analytics │
│ Service │ │ Engine │ │ Service  │
│         │ │        │ │          │
│ BGE     │ │ LLM    │ │ Cost     │
│ Weaviate│ │ Stream │ │ Tracking │
│ Crawler │ │ Rate   │ │ Reports  │
└─────────┘ └────────┘ └──────────┘
      │        │          │
      └────────┴──────────┘
              ▼
┌──────────────────────────────────┐
│   PostgreSQL + pgvector          │
└──────────────────────────────────┘
```

**Pros:**
- ✅ Each domain uses optimal language
- ✅ Independent scaling (scale ML service separately)
- ✅ Best technical fit per service
- ✅ Team specialization (Python team, Go team, etc.)

**Cons:**
- ❌ Three+ runtimes (Python, Go, TypeScript)
- ❌ Operational complexity (Kubernetes, service mesh, distributed tracing)
- ❌ Network latency between services
- ❌ Distributed debugging challenges
- ❌ Overkill for zero users

**Best For:** Large teams (10+ engineers), massive scale (millions of queries/day), when operational complexity is acceptable

**Deployment:**
- Kubernetes, Docker Swarm, or Nomad
- Service mesh (Istio, Linkerd) for observability
- Not recommended for current stage

---

### Pattern D: Elixir Monolith (Wild Card)

```
┌─────────────────────────────────────┐
│   Phoenix LiveView (Frontend)       │ ← Server-rendered, real-time native
│    - WebSocket-based updates        │
│    - No separate frontend build     │
├─────────────────────────────────────┤
│   Phoenix Backend (Elixir)          │
│  ┌──────────────────────────────┐   │
│  │ Controllers & LiveViews      │   │
│  └──────────────────────────────┘   │
│  ┌──────────────────────────────┐   │
│  │ GenServer (LLM streaming)    │   │
│  │  - Concurrent process per LLM│   │
│  │  - Supervisor fault-tolerance│   │
│  └──────────────────────────────┘   │
│  ┌──────────────────────────────┐   │
│  │ Oban (background jobs)       │   │
│  │  - Scheduled queries         │   │
│  │  - Report generation         │   │
│  └──────────────────────────────┘   │
│  ┌──────────────────────────────┐   │
│  │ Phoenix PubSub (real-time)   │   │
│  └──────────────────────────────┘   │
│  ┌──────────────────────────────┐   │
│  │ Port to Python (ML)          │───┼──┐
│  └──────────────────────────────┘   │  │
└─────────────────┬───────────────────┘  │
                  │                      │
                  ▼                      ▼
┌─────────────────────────┐  ┌──────────────────┐
│  PostgreSQL + pgvector  │  │ Python ML Worker │
│   - Ecto models         │  │  - BGE embeddings│
│   - Multi-tenant        │  │  - Taxonomy      │
└─────────────────────────┘  └──────────────────┘
```

**Pros:**
- ✅ Real-time is native (Phoenix PubSub, no separate WebSocket setup)
- ✅ Best-in-class concurrency (BEAM VM, millions of processes)
- ✅ OTP fault tolerance (self-healing supervision trees)
- ✅ Elegant streaming (LiveView updates)
- ✅ Single codebase (except ML worker)

**Cons:**
- ⚠️ Smaller talent pool (Elixir developers)
- ⚠️ Still needs Python for ML (Nx/Bumblebee immature)
- ⚠️ Less familiar to most teams
- ⚠️ Smaller ecosystem vs JavaScript/Python

**Best For:** Real-time critical applications, small expert team, long-term maintainability, when concurrency is paramount

**Deployment:**
- Fly.io (Elixir-native), Gigalixir, self-hosted
- Python worker: Railway, Modal

---

## Part 4: Honest Cost-Benefit Analysis

### Scenario 1: Merge AIQ ← SemanticIQ Features

**Strategy:** Keep AIQ's Next.js frontend, add Python microservice for ML

**Timeline:** 3-4 months

**What Survives:**
- ✅ AIQ's Next.js UI (80% complete, proven UX)
- ✅ Multi-tenant architecture (Supabase RLS working)
- ✅ Multi-LLM execution (Claude, GPT-4, Gemini, Perplexity)
- ✅ Cost tracking, budgets, teams (production-ready)
- ✅ Real-time updates (Supabase Realtime <100ms latency)
- ✅ Scheduled queries, reports (pg-boss working)

**What Gets Added:**
- 🔧 Python service: FastAPI exposing `/embed`, `/classify`, `/crawl`
- 🔧 pgvector extension for PostgreSQL (simpler than Weaviate)
- 🔧 Next.js API routes → Python service (HTTP calls)
- 🔧 SemanticIQ's ML modules (port to microservice)
- 🔧 Crawler integration (Crawlee via Python)

**Architectural Result:** Pattern B (TypeScript + Python Sidecar)

**Deployment:**
- Vercel: Next.js frontend + API routes
- Railway/Modal: Python ML service
- Supabase: PostgreSQL + pgvector

**Effort Breakdown:**
- Week 1-2: Set up Python service, package SemanticIQ modules
- Week 3-4: Add API routes in Next.js, integrate embeddings
- Week 5-6: Web crawler integration, batch processing
- Week 7-8: Semantic search UI, vector similarity views
- Week 9-10: Taxonomy classification, content gap analysis
- Week 11-12: Testing, polish, documentation

**Honest Assessment:**
- ✅ Fastest to production (3-4 months)
- ✅ Leverage 80% of existing AIQ work
- ✅ TypeScript for 85% of codebase (familiar)
- ✅ Minimal risk (proven components)
- ⚠️ Two runtimes in production (operational complexity)
- ⚠️ Network latency for embeddings (100-200ms HTTP overhead)
- ❌ Not the "purest" architecture (ML as sidecar feels awkward)
- ❌ Technical debt: Forever maintaining Python sidecar

**Recommendation Score: 7/10** - Pragmatic but not optimal

---

### Scenario 2: Migrate AIQ → SemanticIQ Backend

**Strategy:** Keep SemanticIQ's Python backend, rebuild frontend with Next.js

**Timeline:** 4-6 months

**What Survives:**
- ✅ SemanticIQ's ML pipeline (proven, production-quality)
- ✅ Weaviate setup (or migrate to pgvector)
- ✅ Crawler infrastructure (Crawlee working)
- ✅ Taxonomy classifier (ML-based, accurate)

**What Gets Rebuilt:**
- 🔨 Entire frontend: Streamlit → Next.js (4-6 weeks)
- 🔨 Multi-tenant logic: Add Supabase Auth + RLS (2-3 weeks)
- 🔨 Multi-LLM execution: Port TypeScript → Python asyncio (2 weeks)
- 🔨 Cost tracking, budgets: Implement in Python (2 weeks)
- 🔨 Real-time updates: Supabase Realtime → WebSocket/SSE (1-2 weeks)
- 🔨 Scheduled queries: Add pg-boss Python client (1 week)
- 🔨 Reports: Port to Python (1 week)

**Architectural Result:** Pattern A (Python Monolith)

**Deployment:**
- Vercel/Cloudflare Pages: Next.js (static build)
- Railway/Render: Python FastAPI backend
- Supabase or self-hosted: PostgreSQL + pgvector

**Effort Breakdown:**
- Week 1-2: Set up FastAPI project, port SemanticIQ modules
- Week 3-4: Multi-tenant authentication, RLS policies
- Week 5-6: Port multi-LLM execution to Python asyncio
- Week 7-8: Cost tracking, budget management
- Week 9-10: Background jobs (pg-boss), scheduled queries
- Week 11-14: Rebuild Next.js frontend (dashboard, settings, library)
- Week 15-16: Real-time updates (SSE or WebSocket)
- Week 17-20: Reports, advanced features, polish

**Honest Assessment:**
- ✅ Single backend runtime (simpler operations)
- ✅ ML is first-class citizen (not afterthought)
- ✅ No network calls for embeddings (faster)
- ✅ Clean architecture (Python for everything backend)
- ⚠️ 4-6 months of frontend rebuild (known scope)
- ⚠️ Lose Supabase benefits (auth, realtime out-of-box)
- ⚠️ Python async I/O less elegant than Go/Elixir
- ⚠️ More work upfront

**Recommendation Score: 6/10** - Cleaner architecture but longer timeline

---

### Scenario 3: Greenfield Rebuild (Optimal Stack)

**Strategy:** Start from specs, choose optimal tech per domain, cherry-pick best modules

**Timeline:** 6-9 months (but with optimal architecture)

**The Ideal Stack:**
```
Frontend:   Next.js (best ecosystem, SSR, streaming)
API Layer:  Python FastAPI (ML dominates, asyncio acceptable)
Database:   PostgreSQL + pgvector (standard, simpler than Weaviate)
Queue:      pg-boss Python client (Postgres-backed, no Redis)
Crawler:    Crawlee (Python bindings exist)
Auth:       Supabase Auth or Auth.js (managed)
Deploy:     Railway (Python) + Vercel (Next.js static)
```

**What We Build:**
- 🏗️ Unified data models from scratch (no legacy constraints)
- 🏗️ FastAPI with optimized async patterns
- 🏗️ Next.js consuming API (static build or SSR)
- 🏗️ Reuse: SemanticIQ's ML modules (~70% reusable)
- 🏗️ Reuse: AIQ's LLM clients (port to Python)
- 🏗️ Reuse: AIQ's UI components (adapt API calls)

**Architectural Result:** Pattern A (Python Monolith) - executed correctly from day one

**Effort Breakdown:**
- Week 1-2: Architecture design, database schema, project setup
- Week 3-4: Core data models, authentication, multi-tenancy
- Week 5-6: Port SemanticIQ ML modules (embeddings, taxonomy, crawler)
- Week 7-8: Multi-LLM execution (port from AIQ, optimize asyncio)
- Week 9-10: Query library, batch execution, background jobs
- Week 11-12: Cost tracking, budget management
- Week 13-16: Next.js frontend (dashboard, settings, library)
- Week 17-20: Advanced features (semantic search, clustering, gap analysis)
- Week 21-24: Citations, reports, scheduled queries
- Week 25-28: Real-time updates, optimizations, polish
- Week 29-32: Testing, documentation, deployment setup

**Honest Assessment:**
- ✅ Optimal architecture (Pattern A executed correctly)
- ✅ No technical debt
- ✅ Clean abstractions, single runtime
- ✅ Best long-term maintainability
- ✅ No compromises
- ⚠️ 6-9 month timeline (longest)
- ⚠️ Highest risk (starting from zero)
- ⚠️ Duplicate effort (both prototypes working)
- ❌ No users means long runway before validation

**Recommendation Score: 9/10** - Optimal but requires patience

---

## Part 5: Decision Framework

### Critical Questions

#### Q1: Is semantic intelligence CORE or ENHANCEMENT?

**If CORE** (product is semantic content intelligence platform):
- → **Pattern A** (Python Monolith)
- → ML must be first-class, not afterthought
- → Migrate AIQ → SemanticIQ or Greenfield
- **Reasoning:** If embeddings, taxonomy, clustering are the product, Python backend is non-negotiable

**If ENHANCEMENT** (product is multi-LLM testing + citation tracking):
- → **Pattern B** (TypeScript + Python sidecar)
- → Keep AIQ foundation, add Python for ML only
- → Merge SemanticIQ → AIQ
- **Reasoning:** If LLM testing is the product and semantic is "nice-to-have", minimize disruption

---

#### Q2: What's the team's primary strength?

**TypeScript-heavy team:**
- → **Merge AIQ ← SemanticIQ** (3-4 months)
- → Add Python sidecar grudgingly
- → 85% TypeScript, 15% Python
- **Deployment:** Vercel + Railway

**Python-heavy team:**
- → **Migrate AIQ → SemanticIQ** (4-6 months)
- → Rebuild Next.js frontend (known effort)
- → 90% Python, 10% TypeScript
- **Deployment:** Railway + Vercel

**Polyglot or solo developer:**
- → **Greenfield with Pattern A** (6-9 months)
- → Python backend, Next.js frontend
- → Optimal architecture
- **Deployment:** Railway + Vercel

---

#### Q3: What's the timeline to production?

**Need users in 3-4 months:**
- → **Merge AIQ ← SemanticIQ** (Pattern B)
- → Fastest path, proven components
- → Accept hybrid architecture as pragmatic

**Can wait 6+ months:**
- → **Greenfield rebuild** (Pattern A)
- → Optimal architecture, clean slate
- → No technical debt

---

#### Q4: How important is operational simplicity?

**Very important** (small team, limited DevOps):
- → **Python Monolith** (Pattern A)
- → Single backend to deploy
- → Use Railway/Render (Heroku-like)

**Less important** (have DevOps expertise):
- → **Pattern B or C** acceptable
- → Multiple services manageable

---

#### Q5: Privacy requirements?

**Privacy-first mandatory:**
- → Must support self-hosted deployment
- → Local embeddings required
- → **Pattern A** (Python Monolith) with Docker Compose
- → Deploy: VPS or on-premises

**Cloud-native acceptable:**
- → Managed services preferred
- → **Pattern B** (Vercel + Railway)
- → Optional: Add self-hosted mode later

---

## Part 6: Architect's Recommendation

### Primary Recommendation: Greenfield with Pattern A

**Build greenfield with Python + Next.js (Pattern A)**

**Rationale:**

1. **No users = no technical debt constraints**
   - Maximum flexibility to choose optimal architecture
   - No backward compatibility requirements
   - No migration complexity for existing data

2. **ML dominates the architecture**
   - Embeddings, taxonomy, clustering are CORE features, not nice-to-have
   - These are differentiating capabilities
   - Cannot be afterthoughts or bolt-ons

3. **Python is non-negotiable for serious ML/NLP**
   - 99% of production ML is Python
   - BGE-Large, PyTorch, scikit-learn, UMAP, spaCy
   - No viable alternative

4. **TypeScript + Python sidecar = permanent awkwardness**
   - Network latency for every embedding call
   - Two runtimes in production forever
   - Integration complexity (error handling, retries, timeouts)
   - Operational complexity

5. **4-month greenfield < multi-year technical debt**
   - Pattern B locks in hybrid architecture
   - Will eventually need to consolidate
   - Pay now (4 months) or pay forever (maintenance burden)

**Exception:** If timeline is absolutely critical (must ship in <3 months), do **Pattern B** (merge AIQ ← Python sidecar), but **plan migration to Pattern A within 12 months**.

---

### The Optimal Stack

| Component | Choice | Rationale |
|-----------|--------|-----------|
| **Backend** | Python (FastAPI) | ML ecosystem non-negotiable, asyncio acceptable for I/O |
| **Frontend** | Next.js (static SSG) | Best DX, proven ecosystem, consumes API via HTTP |
| **Database** | PostgreSQL + pgvector | Standard choice, simpler than Weaviate, RLS built-in |
| **Vectors** | pgvector extension | <10M vectors = no need for Weaviate/Qdrant |
| **Queue** | pg-boss (Python client) | Postgres-backed, no Redis dependency |
| **Web Crawler** | Crawlee (Python) | Proven in SemanticIQ |
| **Auth** | Supabase Auth or Auth.js | Managed, multi-tenant ready |
| **Deploy** | Railway (backend) + Vercel (frontend) | Simplest managed options |
| **Monitoring** | Sentry (errors) + Posthog (analytics) | Standard SaaS tools |

---

### What to Reuse from Each Repository

**From SemanticIQ (~80% reusable):**
- ✅ `adapters/models.py` → Embeddings (BGE-Large), taxonomy, keyphrases
- ✅ `adapters/vectors.py` → Vector operations (adapt Weaviate → pgvector)
- ✅ `utils/url_extractor.py` → Web crawler (Crawlee)
- ✅ `utils/text.py` → Text chunking, cleaning
- ✅ `adapters/query_expansion.py` → Hybrid query generation
- ✅ `adapters/prompt_generator.py` → Natural prompt generation
- ✅ Design system CSS → Depth-based layering

**From AIQ (~40% reusable):**
- ✅ LLM client abstractions → Port to Python (`anthropic`, `openai`, `google-generativeai`)
- ✅ Cost tracking logic → Port to Python (same formulas)
- ✅ Next.js UI components → Adapt API calls to Python backend
- ✅ Database schema → Adapt to Python SQLAlchemy/Pydantic models
- ✅ Multi-tenant patterns → Replicate RLS in Python
- ❌ Supabase Realtime → Replace with SSE or WebSocket

---

## Part 7: Implementation Roadmap

### Greenfield Build: 28-Week Timeline

#### Phase 1: Foundation (Weeks 1-4)

**Week 1-2: Architecture & Setup**
- [ ] Define unified data models (ERD)
- [ ] Set up monorepo structure
- [ ] Configure PostgreSQL + pgvector (local & Supabase)
- [ ] FastAPI project scaffolding
- [ ] Authentication strategy (Supabase Auth vs Auth.js)

**Week 3-4: Core Data Layer**
- [ ] SQLAlchemy models with multi-tenancy
- [ ] Row-level security policies
- [ ] Database migrations (Alembic)
- [ ] Port SemanticIQ ML modules:
  - `adapters/models.py` (embeddings, taxonomy)
  - `adapters/vectors.py` (pgvector operations)
  - `utils/text.py` (chunking)

**Deliverable:** Working API with `/embed`, `/classify`, `/chunk` endpoints

---

#### Phase 2: Core Features (Weeks 5-12)

**Week 5-6: Multi-LLM Execution**
- [ ] Port AIQ's LLM clients to Python
- [ ] Async execution engine (asyncio, concurrent calls)
- [ ] Streaming responses (SSE)
- [ ] Error handling, retries, rate limiting
- [ ] Cost calculation per provider

**Week 7-8: Query Management**
- [ ] Query library CRUD (create, read, update, delete)
- [ ] Hybrid query generation (semantic + template)
- [ ] Natural prompt generation
- [ ] Cross-stage variation
- [ ] Batch execution

**Week 9-10: Background Jobs**
- [ ] pg-boss integration (Python client)
- [ ] Scheduled query execution (cron-like)
- [ ] Alert system (email notifications)
- [ ] Report generation (PDF, CSV)

**Week 11-12: Cost & Budget Management**
- [ ] Cost tracking per query/provider/time
- [ ] Budget thresholds and alerts
- [ ] Forecasting logic
- [ ] Analytics aggregations (daily/weekly/monthly)

**Deliverable:** Full backend API with all core features

---

#### Phase 3: Frontend (Weeks 13-20)

**Week 13-14: Project Setup & Dashboard**
- [ ] Next.js project (App Router, TypeScript)
- [ ] Authentication flow (login, signup, session)
- [ ] Dashboard layout (sidebar, header, navigation)
- [ ] Home/overview page (metrics, charts)

**Week 15-16: Query Library**
- [ ] Query list view (table, filters, search)
- [ ] Query detail view (single query execution)
- [ ] Batch execution UI
- [ ] Real-time status updates (SSE or polling)

**Week 17-18: Settings & Organization**
- [ ] Organization settings (name, branding)
- [ ] API key management (per-provider)
- [ ] Team management (invite users, roles)
- [ ] Budget configuration

**Week 19-20: Analytics & Reports**
- [ ] Cost analytics dashboard (charts, trends)
- [ ] Citation analytics (domain tracking, trends)
- [ ] Report builder UI
- [ ] Scheduled reports configuration

**Deliverable:** Full Next.js frontend consuming API

---

#### Phase 4: Advanced Features (Weeks 21-24)

**Week 21-22: Semantic Features**
- [ ] Content corpus management (upload, crawl)
- [ ] Semantic search UI (vector similarity)
- [ ] Clustering visualization (UMAP, network graphs)
- [ ] Content gap analysis

**Week 23-24: Citations & Competitive Intelligence**
- [ ] Citation extraction from LLM responses
- [ ] Citation-content matching (semantic similarity)
- [ ] Competitive domain tracking
- [ ] Citation volatility analysis

**Deliverable:** Unified platform with all features from both prototypes

---

#### Phase 5: Polish & Launch (Weeks 25-28)

**Week 25-26: Testing & QA**
- [ ] Unit tests (backend: pytest)
- [ ] Integration tests (API endpoints)
- [ ] E2E tests (frontend: Playwright)
- [ ] Performance testing (load testing)
- [ ] Security audit (SQL injection, XSS, CSRF)

**Week 27: Documentation**
- [ ] API documentation (OpenAPI/Swagger)
- [ ] User guide (end-user docs)
- [ ] Developer documentation (setup, architecture)
- [ ] Deployment guide (Railway, Vercel, self-hosted)

**Week 28: Deployment & Launch**
- [ ] Production deployment (Railway + Vercel)
- [ ] Monitoring setup (Sentry, logs)
- [ ] Analytics (Posthog or similar)
- [ ] Beta launch (invite initial users)

**Deliverable:** Production-ready platform

---

### Alternative: Fast Track Merge (12-Week Timeline)

If greenfield timeline is unacceptable, execute **Pattern B** (merge AIQ ← SemanticIQ):

#### Phase 1: Python Service (Weeks 1-4)
- [ ] Package SemanticIQ ML modules as FastAPI service
- [ ] Deploy to Railway/Modal
- [ ] Add `/embed`, `/classify`, `/crawl` endpoints

#### Phase 2: Integration (Weeks 5-8)
- [ ] Add Next.js API routes calling Python service
- [ ] Integrate embeddings into query workflow
- [ ] Add semantic search UI
- [ ] Implement content crawler

#### Phase 3: Advanced Features (Weeks 9-12)
- [ ] Taxonomy classification
- [ ] Clustering visualization
- [ ] Content gap analysis
- [ ] Testing, polish, launch

**Trade-off:** Faster (12 weeks vs 28 weeks) but technical debt (hybrid architecture forever)

---

## Part 8: Open Questions for Decision Makers

### Strategic Questions

1. **Product Vision: What is the core value proposition?**
   - [ ] A. Multi-LLM citation testing (enterprise SaaS)
   - [ ] B. Semantic content intelligence (privacy-first)
   - [ ] C. Unified AEO platform (both equally important)

2. **Timeline Constraint: What's the deadline?**
   - [ ] A. Must ship to users in <3 months (urgent)
   - [ ] B. Can invest 6-9 months for optimal architecture
   - [ ] C. No specific deadline, prioritize quality

3. **Team Composition: What's the primary engineering strength?**
   - [ ] A. TypeScript-heavy team (prefer JavaScript/Node.js)
   - [ ] B. Python-heavy team (prefer ML/data science stack)
   - [ ] C. Polyglot or solo developer (can work in both)

4. **Operational Philosophy: What's the deployment preference?**
   - [ ] A. Cloud-native managed services (Vercel, Supabase, Railway)
   - [ ] B. Self-hosted on VPS (Docker Compose, full control)
   - [ ] C. Hybrid (offer both deployment modes)

5. **Privacy Requirements: How critical is local-first architecture?**
   - [ ] A. Not critical (cloud APIs acceptable)
   - [ ] B. Very critical (must support 100% local embeddings)
   - [ ] C. Optional (provide privacy mode for sensitive customers)

---

### Technical Questions

6. **Vector Database: Scale expectations?**
   - [ ] A. <1M vectors (pgvector sufficient)
   - [ ] B. 1M-10M vectors (pgvector with tuning)
   - [ ] C. >10M vectors (consider Qdrant or Weaviate)

7. **Real-time Updates: How critical?**
   - [ ] A. Very critical (real-time status updates required)
   - [ ] B. Nice-to-have (polling acceptable)
   - [ ] C. Not important (batch processing sufficient)

8. **Multi-Tenancy: What's the tenant model?**
   - [ ] A. Single organization (B2C or internal tool)
   - [ ] B. Multi-organization B2B SaaS
   - [ ] C. White-label (customer-branded instances)

9. **Deployment Budget: What's acceptable infrastructure cost?**
   - [ ] A. <$100/month (use free tiers, optimize)
   - [ ] B. $100-$500/month (standard startup budget)
   - [ ] C. >$500/month (enterprise, prioritize performance)

10. **Maintenance Capacity: How many services can the team operate?**
    - [ ] A. 1-2 services (minimize operational burden)
    - [ ] B. 3-5 services (comfortable with microservices)
    - [ ] C. 5+ services (have DevOps expertise)

---

### Implementation Questions

11. **Which architecture pattern feels most aligned?**
    - [ ] A. Pattern A (Python Monolith + Next.js)
    - [ ] B. Pattern B (TypeScript + Python Sidecar)
    - [ ] C. Pattern C (Polyglot Microservices)
    - [ ] D. Pattern D (Elixir Monolith)

12. **Which approach feels most acceptable?**
    - [ ] A. Greenfield rebuild (6-9 months, optimal architecture)
    - [ ] B. Merge AIQ ← SemanticIQ (3-4 months, hybrid architecture)
    - [ ] C. Migrate AIQ → SemanticIQ (4-6 months, Python monolith)

13. **Reuse Strategy: What's the priority?**
    - [ ] A. Maximize code reuse (minimize rebuild)
    - [ ] B. Optimize architecture (greenfield acceptable)
    - [ ] C. Balance both (reuse where sensible, rebuild where needed)

14. **Testing Strategy: What's acceptable coverage?**
    - [ ] A. Comprehensive (unit, integration, E2E, >80% coverage)
    - [ ] B. Critical paths only (core features, ~50% coverage)
    - [ ] C. Minimal (smoke tests, manual QA)

15. **Documentation Priority: What level is needed?**
    - [ ] A. Comprehensive (API docs, user guide, developer docs)
    - [ ] B. Practical (README, key workflows, deployment guide)
    - [ ] C. Minimal (code comments, basic setup)

---

## Part 9: Decision Matrix

### Scoring Criteria

| Criterion | Weight | Pattern A (Greenfield) | Pattern B (Merge) | Pattern C (Migrate) |
|-----------|--------|------------------------|-------------------|---------------------|
| **Architecture Quality** | 20% | ⭐⭐⭐⭐⭐ (9/10) | ⭐⭐⭐ (6/10) | ⭐⭐⭐⭐ (7/10) |
| **Time to Production** | 25% | ⭐⭐⭐ (6/10) | ⭐⭐⭐⭐⭐ (9/10) | ⭐⭐⭐⭐ (7/10) |
| **Operational Simplicity** | 15% | ⭐⭐⭐⭐⭐ (9/10) | ⭐⭐⭐ (6/10) | ⭐⭐⭐⭐⭐ (9/10) |
| **Code Reuse** | 10% | ⭐⭐⭐ (6/10) | ⭐⭐⭐⭐⭐ (9/10) | ⭐⭐⭐⭐ (7/10) |
| **Long-term Maintainability** | 20% | ⭐⭐⭐⭐⭐ (9/10) | ⭐⭐⭐ (6/10) | ⭐⭐⭐⭐ (8/10) |
| **Team Familiarity** | 10% | ⭐⭐⭐⭐ (7/10) | ⭐⭐⭐⭐⭐ (9/10) | ⭐⭐⭐ (6/10) |

### Weighted Scores

**Pattern A (Greenfield Python Monolith):**
- Architecture: 9/10 × 0.20 = 1.80
- Time to Prod: 6/10 × 0.25 = 1.50
- Ops Simplicity: 9/10 × 0.15 = 1.35
- Code Reuse: 6/10 × 0.10 = 0.60
- Maintainability: 9/10 × 0.20 = 1.80
- Team Familiarity: 7/10 × 0.10 = 0.70
- **Total: 7.75/10**

**Pattern B (Merge with Sidecar):**
- Architecture: 6/10 × 0.20 = 1.20
- Time to Prod: 9/10 × 0.25 = 2.25
- Ops Simplicity: 6/10 × 0.15 = 0.90
- Code Reuse: 9/10 × 0.10 = 0.90
- Maintainability: 6/10 × 0.20 = 1.20
- Team Familiarity: 9/10 × 0.10 = 0.90
- **Total: 7.35/10**

**Pattern C (Migrate to Python):**
- Architecture: 7/10 × 0.20 = 1.40
- Time to Prod: 7/10 × 0.25 = 1.75
- Ops Simplicity: 9/10 × 0.15 = 1.35
- Code Reuse: 7/10 × 0.10 = 0.70
- Maintainability: 8/10 × 0.20 = 1.60
- Team Familiarity: 6/10 × 0.10 = 0.60
- **Total: 7.40/10**

### Verdict by Priorities

**If time-to-market is critical:** → Pattern B (7.35, fastest)
**If architecture quality matters most:** → Pattern A (7.75, best long-term)
**If balanced approach preferred:** → Pattern C (7.40, middle ground)

---

## Part 10: Next Steps

### Immediate Actions (This Week)

1. **Answer Open Questions** (Part 8)
   - Schedule 1-hour strategy session
   - Answer 15 decision questions
   - Document constraints and priorities

2. **Validate Assumptions**
   - Test pgvector performance with sample data
   - Prototype Python asyncio for multi-LLM calls
   - Benchmark embedding generation speed

3. **Prototype Integration** (if choosing Pattern B)
   - Deploy minimal FastAPI service to Railway
   - Create one Next.js API route calling Python
   - Test end-to-end latency

4. **Set Timeline**
   - Define hard deadline (if any)
   - Map team capacity
   - Commit to pattern choice

---

### Decision Tree

```
┌─────────────────────────────────────┐
│ Do you have 6+ months for greenfield?│
└───────────┬─────────────────────────┘
            │
       Yes  │  No
            │
   ┌────────┴────────┐
   │                 │
   ▼                 ▼
Pattern A      Is Python or TypeScript
(Greenfield)   team strength?
               │
               ├─ Python → Pattern C (Migrate)
               └─ TypeScript → Pattern B (Merge)
```

---

## Appendix A: Technology Deep Dives

### Python vs TypeScript for Backend

**Python Strengths:**
- ML/NLP ecosystem (NumPy, PyTorch, scikit-learn)
- Scientific computing (matrix operations, clustering)
- Simple syntax (rapid development)
- asyncio (improving, acceptable for I/O)

**TypeScript Strengths:**
- Async I/O (Node.js event loop is excellent)
- Type safety (compile-time errors)
- Next.js integration (same codebase)
- Larger web development ecosystem

**Verdict:** Python for this use case (ML dominates)

---

### pgvector vs Weaviate

**pgvector:**
- ✅ PostgreSQL extension (no separate service)
- ✅ Familiar SQL interface
- ✅ Simpler operations (backup, restore, RLS)
- ⚠️ Slower at >10M vectors
- ⚠️ Less mature than dedicated solutions

**Weaviate:**
- ✅ Purpose-built for vectors
- ✅ GraphQL API (powerful querying)
- ✅ Better performance at scale
- ⚠️ Separate service (operational complexity)
- ⚠️ Different backup strategy

**Verdict:** pgvector for <10M vectors, Weaviate for >10M

---

### SSE vs WebSocket for Real-time

**Server-Sent Events (SSE):**
- ✅ Simple (HTTP-based, one-way)
- ✅ Auto-reconnect built-in
- ✅ Works with HTTP/2 multiplexing
- ⚠️ Server → Client only

**WebSocket:**
- ✅ Bi-directional
- ✅ Lower latency
- ⚠️ More complex (handshake, heartbeat)
- ⚠️ Load balancer challenges

**Verdict:** SSE for status updates, WebSocket for chat-like features

---

## Appendix B: Cost Analysis

### Pattern A (Python Monolith)

**Infrastructure:**
- Railway (Python backend): $20-50/month
- Vercel (Next.js frontend): $0-20/month
- Supabase (PostgreSQL): $25/month
- **Total: $45-95/month**

**Development:**
- 28 weeks × $100/hr × 40hrs = $112,000 (solo dev)
- Or: 6 months × $150k/yr / 12 = $75,000 (full-time)

---

### Pattern B (Hybrid)

**Infrastructure:**
- Vercel (Next.js + API routes): $20/month
- Railway (Python sidecar): $15/month
- Supabase: $25/month
- **Total: $60/month**

**Development:**
- 12 weeks × $100/hr × 40hrs = $48,000 (solo dev)
- Or: 3 months × $150k/yr / 12 = $37,500 (full-time)

---

## Appendix C: Risk Analysis

### Pattern A (Greenfield) Risks

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Timeline overrun | High | High | Buffer 4 weeks, phase delivery |
| Python async complexity | Medium | Medium | Prototype early, use battle-tested patterns |
| Feature scope creep | High | High | Lock MVP features, defer enhancements |

---

### Pattern B (Merge) Risks

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Integration complexity | Medium | Medium | Prototype integration early |
| Network latency (Python calls) | Medium | Low | Cache embeddings, batch operations |
| Permanent technical debt | High | High | Plan migration to Pattern A in 12 months |

---

## Document Control

**Version:** 1.0
**Last Updated:** 2025-10-20
**Next Review:** After decision questions answered
**Owner:** Architecture Team
**Status:** Awaiting Decision

---

## Summary Recommendation

**Primary:** Greenfield rebuild with Pattern A (Python Monolith)
**Alternative:** Merge with Pattern B if timeline <3 months
**Not Recommended:** Pattern C (migrate to SemanticIQ backend)

**Next Action:** Answer the 15 open questions in Part 8 to finalize the decision.
