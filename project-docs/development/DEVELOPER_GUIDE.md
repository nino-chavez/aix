# Developer Guide

**AEO/GEO Query Discovery & Evaluation Application**

This guide provides comprehensive instructions for developers working on the AEO/GEO application, including setup, architecture overview, coding conventions, and development workflows.

---

## Table of Contents

1. [Development Environment Setup](#development-environment-setup)
2. [Project Structure](#project-structure)
3. [Architecture Overview](#architecture-overview)
4. [Coding Conventions](#coding-conventions)
5. [Database Development](#database-development)
6. [Testing Guidelines](#testing-guidelines)
7. [Common Workflows](#common-workflows)
8. [Troubleshooting](#troubleshooting)

---

## Development Environment Setup

### Prerequisites

- **Node.js**: v18 or higher
- **npm**: v8 or higher
- **Supabase CLI**: Latest version (`npm install -g supabase`)
- **Git**: Latest version

### Initial Setup

```bash
# Clone the repository
git clone <repository-url>
cd aeo-geo-app

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your API keys
```

### Environment Variables

Required environment variables in `.env.local`:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# LLM Provider API Keys (at least one required)
ANTHROPIC_API_KEY=your_anthropic_key
OPENAI_API_KEY=your_openai_key
GOOGLE_AI_API_KEY=your_google_ai_key
PERPLEXITY_API_KEY=your_perplexity_key
```

### Database Setup

```bash
# Link to your Supabase project
supabase link --project-ref your-project-ref

# Reset database with all migrations and seed data
supabase db reset --linked --yes

# Or apply migrations manually
supabase db push
```

### Start Development Server

```bash
# Run development server (http://localhost:3000)
npm run dev

# Run with type checking
npm run type-check

# Run linter
npm run lint
```

---

## Project Structure

```
aeo-geo-app/
├── app/                      # Next.js App Router
│   ├── api/                  # API routes (serverless functions)
│   │   ├── execute/          # Query execution endpoints
│   │   ├── stream/           # SSE (Server-Sent Events) endpoints
│   │   ├── export/           # Data export endpoints
│   │   └── dashboards/       # Dashboard API endpoints
│   ├── dashboard/            # Dashboard pages
│   ├── analytics/            # Analytics pages
│   └── layout.tsx            # Root layout with providers
├── components/               # React components
│   ├── ui/                   # Base UI components (shadcn/ui)
│   ├── dashboard/            # Dashboard-specific components
│   ├── analytics/            # Analytics-specific components
│   └── shared/               # Shared components
├── lib/                      # Utility libraries
│   ├── services/             # Service layer (business logic)
│   │   ├── llm-service.ts    # LLM provider integrations
│   │   ├── query-service.ts  # Query execution logic
│   │   ├── citation-service.ts # Citation tracking
│   │   ├── cost-service.ts   # Cost tracking & budgets
│   │   ├── export-service.ts # Data export functionality
│   │   └── dashboard-service.ts # Dashboard management
│   ├── hooks/                # Custom React hooks
│   │   ├── useQueryStatus.ts # Real-time query status
│   │   └── useRealtime.ts    # Supabase Realtime hook
│   ├── utils/                # Utility functions
│   └── supabase/             # Supabase client setup
├── supabase/                 # Database migrations and seed
│   ├── migrations/           # SQL migration files
│   └── seed.sql              # Seed data
├── docs/                     # Phase documentation
│   ├── phases/               # Phase implementation plans
│   └── decisions/            # Architecture Decision Records (ADRs)
└── tests/                    # Test files
    ├── unit/                 # Unit tests (Jest)
    └── e2e/                  # E2E tests (Playwright)
```

---

## Architecture Overview

### Technology Stack

- **Frontend**: Next.js 15 (React 19) with App Router and Server Components
- **Backend**: Next.js API Routes (serverless functions)
- **Database**: PostgreSQL (Supabase)
- **Real-time**: Supabase Realtime (WebSocket-based)
- **Styling**: Tailwind CSS with custom design system
- **Type Safety**: TypeScript (strict mode)
- **Testing**: Jest (unit) + Playwright (E2E)

### Architecture Layers

#### 1. Presentation Layer (`app/`, `components/`)
- **Server Components**: Default for pages, handle data fetching
- **Client Components**: For interactivity, real-time updates, user input
- **API Routes**: Serverless functions for client-side requests

#### 2. Service Layer (`lib/services/`)
Encapsulates business logic and external integrations:

- **`llm-service.ts`**: LLM provider integrations (Claude, GPT-4, Gemini, Perplexity)
- **`query-service.ts`**: Query execution, batch processing, library management
- **`citation-service.ts`**: Citation tracking, volatility analysis, competitive intelligence
- **`cost-service.ts`**: Cost tracking, budget management, forecasting
- **`export-service.ts`**: Data export to CSV, JSON, Excel, PDF
- **`dashboard-service.ts`**: Custom dashboard management, widget configuration

#### 3. Data Layer (`supabase/migrations/`)
PostgreSQL database with:

- **Core Tables**: `llm_queries`, `llm_responses`, `citations`
- **Cost Tracking**: `cost_events`, `budgets`, `budget_alerts`
- **Citation Intelligence**: `citation_snapshots`, `citation_events`, `competitive_domains`
- **Content Strategy**: `citation_gaps`, `content_assets`, `query_topics`
- **Dashboards**: `custom_dashboards`, `dashboard_widgets`, `scheduled_reports`

#### 4. Real-time Layer (Supabase Realtime)
WebSocket-based push notifications for:

- Query execution status updates (<100ms latency)
- Batch execution progress
- Budget alert notifications
- Citation change events

---

## Coding Conventions

### TypeScript

- **Strict Mode**: Always enabled (`tsconfig.json`)
- **Explicit Types**: Prefer explicit return types for functions
- **Type-Only Imports**: Use `import type` for type-only imports
- **Avoid `any`**: Use `unknown` or proper types instead

```typescript
// Good
import { QueryStatus, type QueryStatusEvent } from '@/lib/hooks/useQueryStatus';

export async function executeQuery(queryId: string): Promise<QueryResult> {
  // ...
}

// Avoid
export async function executeQuery(queryId: any) {
  // ...
}
```

### React Components

- **Server Components**: Default unless interactivity needed
- **Client Components**: Mark with `"use client"` directive
- **Props Interface**: Define explicit interface for all props
- **Naming**: PascalCase for components, camelCase for functions

```typescript
// Server Component (default)
export default async function DashboardPage() {
  const data = await fetchDashboardData();
  return <Dashboard data={data} />;
}

// Client Component
"use client";

interface QueryExecutorProps {
  queryId: string;
  onComplete: (result: QueryResult) => void;
}

export function QueryExecutor({ queryId, onComplete }: QueryExecutorProps) {
  // ...
}
```

### Service Layer

- **Single Responsibility**: Each service handles one domain
- **Dependency Injection**: Pass dependencies via constructor
- **Error Handling**: Use typed errors with context
- **Async/Await**: Prefer over promises

```typescript
export class QueryService {
  constructor(
    private supabase: SupabaseClient,
    private llmService: LLMService
  ) {}

  async executeQuery(queryId: string): Promise<QueryResult> {
    try {
      // Implementation
    } catch (error) {
      throw new QueryExecutionError(
        `Failed to execute query ${queryId}`,
        { cause: error }
      );
    }
  }
}
```

### Database Queries

- **Type Safety**: Use Supabase TypeScript types
- **Error Handling**: Always handle database errors
- **Transactions**: Use for multi-step operations
- **Row Level Security**: Design with RLS in mind (future)

```typescript
const { data, error } = await supabase
  .from('llm_queries')
  .select('*, llm_responses(*)')
  .eq('id', queryId)
  .single();

if (error) {
  throw new DatabaseError('Failed to fetch query', { cause: error });
}
```

### Styling

- **Tailwind CSS**: Use utility classes
- **Design System**: Use `components/ui/` components
- **Responsive**: Mobile-first approach
- **Dark Mode**: Support planned for future phase

```tsx
<div className="flex flex-col gap-4 p-6 bg-white rounded-lg shadow-sm">
  <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
  {/* ... */}
</div>
```

---

## Database Development

### Migration Workflow

```bash
# Create new migration
supabase migration new migration_name

# Edit migration file in supabase/migrations/

# Apply migration locally
supabase db reset

# Apply migration to remote
supabase db push
```

### Migration Conventions

- **File Naming**: `YYYYMMDDHHMMSS_descriptive_name.sql`
- **Idempotency**: Use `IF NOT EXISTS` and `IF EXISTS`
- **Comments**: Document purpose and dependencies
- **Rollback**: Include DROP statements in comments for reference

```sql
-- ============================================================================
-- Phase 16: Content Gap Analysis
-- ============================================================================
-- Purpose: Track competitive citation gaps for content opportunities
-- Dependencies: llm_queries, citations tables

CREATE TABLE IF NOT EXISTS citation_gaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- ...
);

-- Indexes
CREATE INDEX idx_citation_gaps_org ON citation_gaps(org_id);

-- Comments
COMMENT ON TABLE citation_gaps IS 'Tracks competitive citation gaps';
```

### UUID Generation

Use `gen_random_uuid()` (built-in PostgreSQL 13+) instead of `uuid_generate_v4()`:

```sql
-- Correct
CREATE TABLE example (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid()
);

-- Incorrect (deprecated)
CREATE TABLE example (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
);
```

### Database Functions

- **Naming**: snake_case (PostgreSQL convention)
- **LANGUAGE**: Use `plpgsql` for complex logic
- **STABLE/IMMUTABLE**: Mark appropriately for query optimization
- **Comments**: Document parameters and return values

```sql
CREATE OR REPLACE FUNCTION get_content_gaps(
  p_org_id UUID,
  p_min_opportunity_score DECIMAL DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  query_text TEXT,
  opportunity_score DECIMAL
) AS $$
BEGIN
  -- Implementation
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION get_content_gaps IS 'Retrieves filtered content gaps';
```

---

## Testing Guidelines

### Unit Tests (Jest)

**Location**: `tests/unit/`

```typescript
// tests/unit/services/query-service.test.ts
import { QueryService } from '@/lib/services/query-service';

describe('QueryService', () => {
  let queryService: QueryService;

  beforeEach(() => {
    queryService = new QueryService(mockSupabase, mockLLMService);
  });

  it('should execute query successfully', async () => {
    const result = await queryService.executeQuery('test-id');
    expect(result.status).toBe('completed');
  });
});
```

**Run Tests**:
```bash
npm test                 # Run all tests
npm test -- --watch      # Watch mode
npm test -- --coverage   # Coverage report
```

### E2E Tests (Playwright)

**Location**: `tests/e2e/`

```typescript
// tests/e2e/query-execution.spec.ts
import { test, expect } from '@playwright/test';

test('should execute query and display results', async ({ page }) => {
  await page.goto('/dashboard');
  await page.click('[data-testid="execute-query-btn"]');
  await expect(page.locator('[data-testid="query-status"]')).toContainText('Completed');
});
```

**Run E2E Tests**:
```bash
npm run test:e2e              # Run E2E tests
npm run test:e2e -- --ui      # Interactive mode
npm run test:e2e -- --debug   # Debug mode
```

### Testing Best Practices

1. **Test Pyramid**: More unit tests, fewer E2E tests
2. **Test Data**: Use seed data or factories
3. **Mocking**: Mock external services (LLM APIs)
4. **Assertions**: Use specific, meaningful assertions
5. **Data Attributes**: Use `data-testid` for test selectors

---

## Common Workflows

### Adding a New Feature

1. **Create Phase Documentation** (if major feature):
   ```bash
   # Create implementation plan
   touch docs/phases/phase-XX-feature-name-implementation.md
   ```

2. **Create Database Migration** (if needed):
   ```bash
   supabase migration new feature_name_tables
   # Edit migration file
   supabase db reset
   ```

3. **Implement Service Layer**:
   ```typescript
   // lib/services/feature-service.ts
   export class FeatureService {
     // Implementation
   }
   ```

4. **Create API Routes**:
   ```typescript
   // app/api/feature/route.ts
   export async function POST(request: Request) {
     // Implementation
   }
   ```

5. **Build UI Components**:
   ```typescript
   // components/feature/FeatureComponent.tsx
   export function FeatureComponent() {
     // Implementation
   }
   ```

6. **Write Tests**:
   ```bash
   # Unit tests
   touch tests/unit/services/feature-service.test.ts

   # E2E tests
   touch tests/e2e/feature.spec.ts
   ```

7. **Run Build & Tests**:
   ```bash
   npm run build
   npm test
   npm run test:e2e
   ```

### Debugging Real-time Issues

```typescript
// Enable Supabase Realtime logging
const supabase = createClientComponentClient({
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL!,
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  options: {
    realtime: {
      log_level: 'debug' // Enable debug logging
    }
  }
});
```

### Working with LLM Providers

```typescript
// lib/services/llm-service.ts
export class LLMService {
  async executeQuery(provider: string, query: string): Promise<LLMResponse> {
    switch (provider) {
      case 'claude':
        return this.executeClaude(query);
      case 'openai':
        return this.executeOpenAI(query);
      // ...
    }
  }

  private async executeClaude(query: string): Promise<LLMResponse> {
    // Implementation with error handling, retries, rate limiting
  }
}
```

---

## Troubleshooting

### Common Issues

#### Issue: TypeScript Build Errors

**Symptoms**: `npm run build` fails with type errors

**Solutions**:
1. Check `tsconfig.json` strict mode settings
2. Ensure all imports use correct paths (`@/` alias)
3. Use explicit types for function returns
4. Run `npm run type-check` for detailed errors

#### Issue: Database Migration Failures

**Symptoms**: `supabase db reset` fails

**Solutions**:
1. Check migration file syntax (use online SQL validator)
2. Verify `gen_random_uuid()` instead of `uuid_generate_v4()`
3. Ensure migrations are idempotent (`IF NOT EXISTS`)
4. Check dependencies between tables (foreign keys)

#### Issue: Real-time Not Working

**Symptoms**: Status updates not appearing in real-time

**Solutions**:
1. Verify Supabase Realtime is enabled for table:
   ```sql
   ALTER PUBLICATION supabase_realtime ADD TABLE llm_queries;
   ```
2. Check browser console for WebSocket errors
3. Verify Row Level Security policies allow reads
4. Test with Realtime debug logging enabled

#### Issue: LLM API Errors

**Symptoms**: Query execution fails with API errors

**Solutions**:
1. Verify API keys in `.env.local`
2. Check rate limits for provider
3. Inspect error messages in database (`llm_responses.error` field)
4. Test API key with curl or Postman

#### Issue: Export Functionality Not Working

**Symptoms**: CSV/JSON exports fail

**Solutions**:
1. Check browser console for errors
2. Verify export service implementation
3. Test with small dataset first
4. Check for Excel/PDF export (not yet implemented - use CSV/JSON)

### Debug Mode

Enable detailed logging:

```typescript
// lib/utils/logger.ts
export const DEBUG = process.env.NODE_ENV === 'development';

export function debugLog(message: string, data?: any) {
  if (DEBUG) {
    console.log(`[DEBUG] ${message}`, data);
  }
}
```

### Getting Help

1. **Check Documentation**:
   - README.md (project overview)
   - ARCHITECTURE.md (system design)
   - ADRs in `docs/decisions/` (architectural decisions)
   - Phase docs in `docs/phases/` (feature implementations)

2. **Search Codebase**:
   ```bash
   # Find similar implementations
   grep -r "pattern" lib/services/
   ```

3. **Database Console**:
   - Use Supabase Dashboard SQL Editor for queries
   - Check table structure and indexes
   - Inspect function implementations

---

## Additional Resources

- **Next.js Documentation**: https://nextjs.org/docs
- **Supabase Documentation**: https://supabase.com/docs
- **Tailwind CSS**: https://tailwindcss.com/docs
- **TypeScript**: https://www.typescriptlang.org/docs
- **Playwright**: https://playwright.dev/docs/intro

---

**Need Help?** Check the [Architecture Guide](./ARCHITECTURE.md) for detailed system design documentation.
