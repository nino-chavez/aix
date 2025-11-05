# Supabase Cloud Setup Guide

**Project:** AEO GEO Analytics App
**Date:** October 7, 2025
**Status:** Ready for Cloud Migration

---

## Prerequisites

- Supabase account (https://supabase.com)
- Existing local Supabase project
- Production-ready database schema
- Seed data (optional)

---

## Step 1: Create Supabase Cloud Project

### Option A: Web Dashboard (Recommended)

1. **Go to Supabase Dashboard**
   - URL: https://supabase.com/dashboard
   - Click "New Project"

2. **Project Configuration**
   ```
   Organization: [Your Organization]
   Name: aeo-geo-analytics
   Database Password: [Generate Strong Password - Save to 1Password]
   Region: us-west-1 (or closest to users)
   Pricing Plan: Pro ($25/month - recommended for production)
   ```

3. **Wait for Project Creation**
   - Takes 2-3 minutes
   - Database provisioning
   - API generation

4. **Save Project Details**
   ```
   Project URL: https://[project-ref].supabase.co
   Anon Key: [Save to environment variables]
   Service Role Key: [Save to environment variables - KEEP SECRET]
   ```

### Option B: Supabase CLI

```bash
# Link local project to cloud
supabase link --project-ref [your-project-ref]

# Push local schema to cloud
supabase db push
```

---

## Step 2: Apply Database Schema

### Option A: Migration Files (Recommended)

```bash
# Push local migrations to cloud
supabase db push

# Or manually run migration
supabase db reset --db-url "postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres"
```

### Option B: SQL Editor (Manual)

1. Open Supabase Dashboard → SQL Editor
2. Copy migration file: `supabase/migrations/20251007_create_llm_testing_tables.sql`
3. Paste and run in SQL Editor
4. Verify tables created:
   - llm_queries
   - llm_responses
   - citations
   - Views (citation_statistics, provider_performance, query_comparison)

---

## Step 3: Seed Production Data

### Option 1: Use Seed File

```bash
# Connect to cloud database
psql "postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres"

# Run seed file
\i supabase/seed.sql

# Verify data
SELECT COUNT(*) FROM llm_queries;
SELECT COUNT(*) FROM llm_responses;
SELECT COUNT(*) FROM citations;
```

### Option 2: Generate New Data

**Decision Point:** Do you want to:
- **A) Use seed data** (15 queries, 60 responses, 35 citations) - Good for testing
- **B) Start with empty database** - Good for production fresh start
- **C) Import existing data** - If migrating from another system

**Recommendation:** Option A for initial deployment, then clear and use real data.

---

## Step 4: Configure Row-Level Security (RLS)

### Security Policies

```sql
-- Enable RLS on all tables
ALTER TABLE llm_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE llm_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE citations ENABLE ROW LEVEL SECURITY;

-- Policy 1: Allow authenticated users to read all data
CREATE POLICY "Allow authenticated users to read queries"
ON llm_queries FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow authenticated users to read responses"
ON llm_responses FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow authenticated users to read citations"
ON citations FOR SELECT
TO authenticated
USING (true);

-- Policy 2: Allow service role to write data (for batch processing)
CREATE POLICY "Allow service role to insert queries"
ON llm_queries FOR INSERT
TO service_role
WITH CHECK (true);

CREATE POLICY "Allow service role to insert responses"
ON llm_responses FOR INSERT
TO service_role
WITH CHECK (true);

CREATE POLICY "Allow service role to insert citations"
ON citations FOR INSERT
TO service_role
WITH CHECK (true);
```

**Note:** Currently app uses anon key without authentication. For production:
- **Option 1:** Keep anon key with read-only access (current setup)
- **Option 2:** Implement authentication (future enhancement)

---

## Step 5: Enable Realtime (Optional)

If you want real-time dashboard updates:

```sql
-- Enable realtime for citations table
ALTER TABLE citations REPLICA IDENTITY FULL;

-- In Supabase Dashboard → Database → Replication
-- Enable replication for: citations, llm_queries, llm_responses
```

**Trade-off:**
- ✅ Live dashboard updates
- ❌ Higher database load
- ❌ Increased costs

**Recommendation:** Start without realtime, add later if needed.

---

## Step 6: Configure Database Indexes

Optimize query performance with indexes:

```sql
-- Index for dashboard summary (top domain query)
CREATE INDEX idx_citations_domain ON citations(domain);

-- Index for provider metrics
CREATE INDEX idx_responses_provider ON llm_responses(provider);

-- Index for citation trends (time-series queries)
CREATE INDEX idx_citations_created_at ON citations(created_at);
CREATE INDEX idx_responses_created_at ON llm_responses(created_at);

-- Index for query lookups
CREATE INDEX idx_responses_query_id ON llm_responses(query_id);
CREATE INDEX idx_citations_response_id ON citations(response_id);

-- Composite index for domain detail page
CREATE INDEX idx_citations_domain_created ON citations(domain, created_at DESC);
```

**Verify Indexes:**
```sql
SELECT
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;
```

---

## Step 7: Set Up Database Backups

### Automatic Backups (Supabase Pro)

Supabase Pro includes:
- Daily automatic backups
- 7-day retention
- Point-in-time recovery

**Verify in Dashboard:**
- Settings → Database → Backups
- Check backup schedule
- Test restore process

### Manual Backup

```bash
# Export database
pg_dump "postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres" > backup_$(date +%Y%m%d).sql

# Import to new database
psql "postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres" < backup_20251007.sql
```

---

## Step 8: Configure Connection Pooling

**Supabase Pooler** (included in Pro plan):
- Connection pooling enabled by default
- Transaction mode: Best for short queries
- Session mode: Better for analytics queries

**Pooler URL:**
```
postgresql://postgres.[project-ref]:[password]@aws-0-us-west-1.pooler.supabase.com:5432/postgres
```

**Recommendation:** Use direct connection for Next.js server actions (low connection count).

---

## Step 9: Environment Variables

### Production Environment

```env
# Supabase Cloud
NEXT_PUBLIC_SUPABASE_URL=https://[project-ref].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=[your-anon-key]

# Service Role (for server-side operations only)
SUPABASE_SERVICE_ROLE_KEY=[your-service-role-key]

# Database URL (for migrations)
DATABASE_URL=postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres
```

### Security Notes

- ✅ `NEXT_PUBLIC_SUPABASE_URL` - Safe to expose (public)
- ✅ `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Safe to expose (read-only with RLS)
- ⚠️ `SUPABASE_SERVICE_ROLE_KEY` - **NEVER expose** (full database access)
- ⚠️ `DATABASE_URL` - Keep secret (direct database access)

---

## Step 10: Monitoring & Alerts

### Enable Monitoring

**Supabase Dashboard → Reports:**
- API Usage
- Database Size
- Active Connections
- Query Performance

### Set Up Alerts (Pro Plan)

```
Alerts to configure:
- Database size > 80% of quota
- API requests > 1M per day
- Active connections > 50
- Slow queries > 1 second
```

### Query Performance Monitoring

```sql
-- Enable pg_stat_statements
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

-- View slow queries
SELECT
  query,
  calls,
  total_exec_time,
  mean_exec_time,
  max_exec_time
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 10;
```

---

## Step 11: Cost Estimation

### Supabase Pro Plan

**Base Cost:** $25/month

**Includes:**
- 8 GB database space
- 250 GB bandwidth
- 100 GB file storage
- Daily backups
- 500K Edge Function invocations
- Email support

**Usage Estimates:**
```
Database Size: ~500 MB (initial)
  - 1,000 queries × 1 KB = 1 MB
  - 4,000 responses × 2 KB = 8 MB
  - 10,000 citations × 1 KB = 10 MB
  - Indexes/views = ~5 MB
  - Total: ~25 MB

API Requests: ~50K/month
  - 1,000 dashboard views × 4 queries = 4K
  - 500 detail page views × 2 queries = 1K
  - Background jobs = 1K
  - Total: ~6K/month

Bandwidth: ~5 GB/month
  - Dashboard loads × 224 KB = ~1 GB
  - Detail pages × 117 KB = ~500 MB
  - API responses = ~500 MB
```

**Verdict:** Well within Pro plan limits. No additional costs expected.

---

## Step 12: Health Check Endpoint

Add health check for monitoring:

```typescript
// app/api/health/route.ts
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = await createClient();

    // Test database connection
    const { count, error } = await supabase
      .from('llm_queries')
      .select('*', { count: 'exact', head: true });

    if (error) throw error;

    return Response.json({
      status: 'healthy',
      database: 'connected',
      queryCount: count,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json({
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    }, { status: 503 });
  }
}
```

**Test:**
```bash
curl https://your-app.vercel.app/api/health
```

---

## Verification Checklist

After setup, verify:

- [ ] Database created and accessible
- [ ] All tables exist (llm_queries, llm_responses, citations)
- [ ] Views created (citation_statistics, provider_performance, query_comparison)
- [ ] Indexes created (check with `\di` in psql)
- [ ] RLS policies enabled
- [ ] Seed data loaded (if applicable)
- [ ] Environment variables configured
- [ ] Health check endpoint responds
- [ ] Dashboard loads with cloud database
- [ ] All analytics queries work
- [ ] Export functionality works
- [ ] Backups configured
- [ ] Monitoring enabled

---

## Rollback Plan

If issues arise:

1. **Switch back to local Supabase**
   ```env
   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
   NEXT_PUBLIC_SUPABASE_ANON_KEY=[local-key]
   ```

2. **Re-deploy with local database**
   - Keep local Supabase running
   - Deploy app pointing to local URL (via ngrok or VPN)

3. **Troubleshoot cloud issues**
   - Check Supabase logs
   - Verify RLS policies
   - Test database connectivity

---

## Next Steps

After Supabase cloud setup:
1. Update production environment variables (Vercel/hosting)
2. Deploy application
3. Run smoke tests
4. Monitor for errors
5. Set up alerts

---

**Status:** ✅ Ready for Cloud Migration
**Estimated Time:** 30-45 minutes
**Risk Level:** Low (can rollback to local)
