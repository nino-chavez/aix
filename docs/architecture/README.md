# AIQ Architecture Documentation

**Complete technical architecture documentation for the AIQ platform.**

---

## Overview

AIQ (Answer Intelligence Quotient) is built on a modern, production-ready stack with a focus on real-time performance, type safety, and scalability.

**Tech Stack:**
- **Frontend:** Next.js 15 (React 19) with App Router
- **Backend:** Next.js API Routes (serverless functions)
- **Database:** PostgreSQL (Supabase) with Row Level Security
- **Real-time:** Supabase Realtime (WebSocket-based)
- **Styling:** Tailwind CSS with custom design system
- **Type Safety:** TypeScript (strict mode)

---

## Architecture Documents

### Core Architecture
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Complete system architecture guide
  - System overview and design principles
  - Technology stack details
  - Architecture layers (Presentation, Service, Data)
  - Data models and relationships
  - Real-time architecture
  - API design patterns
  - Frontend architecture
  - Security & performance considerations
  - Deployment architecture

### Architecture Enhancements
- **[ARCHITECTURE_ENHANCEMENT.md](./ARCHITECTURE_ENHANCEMENT.md)** - Enhancement plans and improvements
- **[ARCHITECTURE_FIX.md](./ARCHITECTURE_FIX.md)** - Architecture fixes and corrections

### Related Documentation
- **[Technical Architecture (Strategy)](../strategy/10_TECHNICAL_ARCHITECTURE.md)** - Business-facing technical overview
- **[Developer Guide](../development/DEVELOPER_GUIDE.md)** - Development workflows and practices
- **[Deployment Guide](../deployment/DEPLOYMENT_GUIDE.md)** - Deployment and infrastructure

---

## Key Architectural Patterns

### Serverless Monolith
- Next.js App Router with Server Components (default)
- Client Components only when interactive
- Server Actions for mutations
- API Routes for client-side requests

### Multi-Tenant Architecture
- Row Level Security (RLS) on all tables
- Organization-based data isolation
- Role-based access control (Admin, Editor, Analyst, Viewer)

### Real-time Updates
- Supabase Realtime subscriptions
- <100ms latency for status updates
- WebSocket-based push notifications

### Type Safety
- Strict TypeScript throughout
- Comprehensive type definitions in `types/`
- Type-safe API routes and actions

---

## System Components

### Presentation Layer
- **Location:** `app/`, `components/`
- **Server Components:** Default for pages, handle data fetching
- **Client Components:** For interactivity, real-time updates, user input
- **API Routes:** Serverless functions for client-side requests

### Service Layer
- **Location:** `lib/services/`
- **Key Services:**
  - `llm-service.ts` - LLM provider integrations
  - `query-service.ts` - Query execution and batch processing
  - `citation-service.ts` - Citation tracking and analysis
  - `cost-service.ts` - Cost tracking and budget management
  - `export-service.ts` - Data export (CSV, JSON, Excel, PDF)
  - `dashboard-service.ts` - Custom dashboard management

### Data Layer
- **Location:** `supabase/migrations/`
- **Database:** PostgreSQL 15+ via Supabase
- **Key Tables:**
  - `llm_queries` - Query execution tracking
  - `llm_responses` - AI-generated answers
  - `citations` - Parsed citation data
  - `organizations` - Multi-tenant isolation
  - `cost_events` - Cost tracking
  - `budgets` - Budget management

---

## Related Documentation

- [API Documentation](../api/README.md) - All API endpoints
- [Development Guide](../development/DEVELOPER_GUIDE.md) - Development workflows
- [Deployment Guide](../deployment/DEPLOYMENT_GUIDE.md) - Deployment instructions
- [Architecture Decision Records](../decisions/) - ADRs for key decisions

---

**Last Updated:** 2025-01-09  
**Status:** Production-ready

