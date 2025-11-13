# Database Architecture Remediation Plan
**AIQ Platform - Comprehensive Database Improvement Roadmap**

Generated: 2025-11-12
Status: **DRAFT - Ready for Implementation**

---

## Executive Summary

**Overall Database Quality:** ⭐⭐⭐⭐ (4/5)

**Risk Profile:** MEDIUM
- Multi-tenant isolation: ✅ SOLID
- Cost tracking privacy: ✅ FIXED (post-20251009)
- Performance scalability: ⚠️ DEPENDS on materialized view maintenance
- Data loss risk: ⚠️ CASCADE DELETES without soft delete strategy

**Total Remediation Items:** 18 tasks across 4 priority levels

---

## Priority 1: CRITICAL (Security & Data Integrity)

### C1. Implement Database Schema Testing
**Status:** ❌ Not Started
**Risk:** HIGH - No verification of RLS policies, constraints, or triggers
**Effort:** 3-5 days
**Dependencies:** None

**Implementation:**
```typescript
// __tests__/database/rls-policies.test.ts
// Test multi-tenant isolation
describe('RLS Policy Tests', () => {
  it('prevents users from seeing other org data', async () => {
    // Create two orgs and users
    // Verify user A cannot query user B's data
  });

  it('admin role can manage org members', async () => {
    // Verify role-based access works
  });

  it('SECURITY DEFINER functions break recursion', async () => {
    // Test is_org_member(), is_org_admin()
  });
});
```

**Files to create:**
- `__tests__/database/rls-policies.test.ts` - RLS isolation tests
- `__tests__/database/constraints.test.ts` - Unique/FK constraint tests
- `__tests__/database/triggers.test.ts` - Trigger behavior tests
- `__tests__/database/cascade-deletes.test.ts` - Cascade delete verification
- `scripts/db-test-setup.ts` - Test database seeding

**Success Criteria:**
- [ ] 50+ database tests covering all RLS policies
- [ ] All critical constraints verified
- [ ] Trigger execution confirmed
- [ ] CI/CD integration complete

---

### C2. Add Soft Deletes to Critical Tables
**Status:** ❌ Not Started
**Risk:** HIGH - Data loss from cascade deletes, no audit trail
**Effort:** 2-3 days
**Dependencies:** None

**Implementation Strategy:**
```sql
-- Migration: 20251113000000_add_soft_deletes.sql

-- Add deleted_at column to critical tables
ALTER TABLE organizations ADD COLUMN deleted_at TIMESTAMPTZ;
ALTER TABLE llm_queries ADD COLUMN deleted_at TIMESTAMPTZ;
ALTER TABLE query_sets ADD COLUMN deleted_at TIMESTAMPTZ;
ALTER TABLE prompt_templates ADD COLUMN deleted_at TIMESTAMPTZ;
ALTER TABLE content_library ADD COLUMN deleted_at TIMESTAMPTZ;
ALTER TABLE batch_executions ADD COLUMN deleted_at TIMESTAMPTZ;

-- Create filtered indexes (performance)
CREATE INDEX idx_organizations_active
  ON organizations(id) WHERE deleted_at IS NULL;

CREATE INDEX idx_llm_queries_active
  ON llm_queries(id) WHERE deleted_at IS NULL;

-- Update RLS policies to exclude deleted records
DROP POLICY IF EXISTS "users_see_org_queries" ON llm_queries;
CREATE POLICY "users_see_org_queries" ON llm_queries
  FOR SELECT USING (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
    AND deleted_at IS NULL  -- NEW
  );

-- Create soft delete function
CREATE OR REPLACE FUNCTION soft_delete(
  table_name text,
  record_id uuid
) RETURNS void AS $$
BEGIN
  EXECUTE format(
    'UPDATE %I SET deleted_at = NOW() WHERE id = $1',
    table_name
  ) USING record_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

**Application Code Changes:**
```typescript
// lib/database/soft-delete.ts
export async function softDelete(
  table: string,
  id: string,
  supabase: SupabaseClient
) {
  const { error } = await supabase
    .from(table)
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw error;
}

// Update all delete operations
// OLD: await supabase.from('llm_queries').delete().eq('id', queryId);
// NEW: await softDelete('llm_queries', queryId, supabase);
```

**Tables Requiring Soft Deletes:**
- [ ] organizations (critical - prevents data loss)
- [ ] llm_queries (audit trail for executed queries)
- [ ] query_sets (user-created content)
- [ ] prompt_templates (user-created content)
- [ ] content_library (user-created content)
- [ ] batch_executions (execution history)
- [ ] api_keys (audit trail for security)

**Success Criteria:**
- [ ] Migration applied to production
- [ ] All delete operations updated to soft delete
- [ ] RLS policies updated to filter deleted records
- [ ] Admin UI to view/restore deleted items
- [ ] Scheduled job to permanently delete after 90 days

---

### C3. Rate Limiting on Organization Creation
**Status:** ❌ Not Started
**Risk:** HIGH - Spam/abuse vector
**Effort:** 1 day
**Dependencies:** None

**Implementation:**
```sql
-- Migration: 20251113010000_org_creation_limits.sql

-- Add org creation tracking
CREATE TABLE org_creation_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  org_id UUID NOT NULL REFERENCES organizations(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  ip_address TEXT,
  user_agent TEXT
);

CREATE INDEX idx_org_creation_user_date
  ON org_creation_tracking(user_id, created_at DESC);

-- Constraint: Max 5 orgs per user per day
CREATE OR REPLACE FUNCTION check_org_creation_limit()
RETURNS TRIGGER AS $$
DECLARE
  creation_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO creation_count
  FROM org_creation_tracking
  WHERE user_id = NEW.created_by
    AND created_at > NOW() - INTERVAL '24 hours';

  IF creation_count >= 5 THEN
    RAISE EXCEPTION 'Organization creation limit exceeded (max 5 per 24 hours)';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_org_creation_limit
  BEFORE INSERT ON organizations
  FOR EACH ROW
  EXECUTE FUNCTION check_org_creation_limit();
```

**Application Code:**
```typescript
// app/api/organizations/route.ts
import { headers } from 'next/headers';

export async function POST(request: Request) {
  const headersList = headers();
  const ip = headersList.get('x-forwarded-for') || 'unknown';
  const userAgent = headersList.get('user-agent') || 'unknown';

  try {
    // Create org (trigger will enforce limit)
    const { data: org, error } = await supabase
      .from('organizations')
      .insert({ name, created_by: userId })
      .select()
      .single();

    if (error) {
      if (error.message.includes('creation limit exceeded')) {
        return NextResponse.json(
          { error: 'You have reached the maximum number of organizations (5) for today. Please try again tomorrow.' },
          { status: 429 }
        );
      }
      throw error;
    }

    // Log creation for audit
    await supabase.from('org_creation_tracking').insert({
      user_id: userId,
      org_id: org.id,
      ip_address: ip,
      user_agent: userAgent,
    });

    return NextResponse.json(org);
  } catch (error) {
    // Handle error
  }
}
```

**Success Criteria:**
- [ ] Trigger enforces 5 org/24hr limit
- [ ] API returns proper 429 error
- [ ] Tracking table logs all creation attempts
- [ ] Admin dashboard shows org creation metrics

---

## Priority 2: HIGH (Performance & Monitoring)

### H1. Automate Materialized View Refresh
**Status:** ❌ Not Started
**Risk:** MEDIUM - Stale data in dashboards
**Effort:** 1 day
**Dependencies:** pg_cron extension

**Implementation:**
```sql
-- Migration: 20251113020000_automate_mv_refresh.sql

-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule daily cost summary refresh (runs every hour)
SELECT cron.schedule(
  'refresh-daily-cost-summary',
  '0 * * * *',  -- Every hour
  $$SELECT refresh_daily_cost_summary()$$
);

-- Schedule query volume materialized view (if added later)
-- SELECT cron.schedule(
--   'refresh-query-volume-mv',
--   '*/15 * * * *',  -- Every 15 minutes
--   $$REFRESH MATERIALIZED VIEW CONCURRENTLY query_volume_summary$$
-- );

-- Create monitoring table for refresh history
CREATE TABLE mv_refresh_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  view_name TEXT NOT NULL,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  rows_affected INTEGER,
  success BOOLEAN,
  error_message TEXT
);

-- Update refresh function to log
CREATE OR REPLACE FUNCTION refresh_daily_cost_summary()
RETURNS void AS $$
DECLARE
  log_id UUID;
  rows_count INTEGER;
BEGIN
  INSERT INTO mv_refresh_log (view_name, started_at)
  VALUES ('daily_cost_summary', NOW())
  RETURNING id INTO log_id;

  REFRESH MATERIALIZED VIEW CONCURRENTLY daily_cost_summary;

  GET DIAGNOSTICS rows_count = ROW_COUNT;

  UPDATE mv_refresh_log
  SET completed_at = NOW(),
      rows_affected = rows_count,
      success = true
  WHERE id = log_id;
EXCEPTION WHEN OTHERS THEN
  UPDATE mv_refresh_log
  SET completed_at = NOW(),
      success = false,
      error_message = SQLERRM
  WHERE id = log_id;
  RAISE;
END;
$$ LANGUAGE plpgsql;
```

**Monitoring:**
```typescript
// app/api/admin/mv-health/route.ts
export async function GET() {
  const { data: refreshLog } = await supabase
    .from('mv_refresh_log')
    .select('*')
    .order('started_at', { ascending: false })
    .limit(100);

  const failedRefreshes = refreshLog?.filter(r => !r.success);

  return NextResponse.json({
    recentRefreshes: refreshLog,
    failureCount: failedRefreshes?.length || 0,
    lastSuccess: refreshLog?.find(r => r.success),
  });
}
```

**Success Criteria:**
- [ ] pg_cron job running hourly
- [ ] Refresh log table tracking all executions
- [ ] Admin dashboard showing refresh health
- [ ] Alerts configured for failed refreshes

---

### H2. Implement Regular RLS Policy Audit
**Status:** ❌ Not Started
**Risk:** MEDIUM - Policy drift, security gaps
**Effort:** 2 days
**Dependencies:** None

**Implementation:**
```sql
-- Create audit snapshot table
CREATE TABLE rls_policy_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,
  table_name TEXT NOT NULL,
  policy_name TEXT NOT NULL,
  policy_definition TEXT NOT NULL,
  policy_command TEXT NOT NULL,
  policy_qual TEXT,
  policy_with_check TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(snapshot_date, table_name, policy_name)
);

-- Function to capture current RLS state
CREATE OR REPLACE FUNCTION snapshot_rls_policies()
RETURNS void AS $$
BEGIN
  INSERT INTO rls_policy_snapshots (
    snapshot_date,
    table_name,
    policy_name,
    policy_definition,
    policy_command,
    policy_qual,
    policy_with_check
  )
  SELECT
    CURRENT_DATE,
    schemaname || '.' || tablename as table_name,
    policyname,
    pg_get_expr(qual, (schemaname || '.' || tablename)::regclass),
    cmd,
    qual::text,
    with_check::text
  FROM pg_policies
  WHERE schemaname = 'public'
  ON CONFLICT (snapshot_date, table_name, policy_name) DO UPDATE
  SET policy_definition = EXCLUDED.policy_definition,
      policy_qual = EXCLUDED.policy_qual,
      policy_with_check = EXCLUDED.policy_with_check;
END;
$$ LANGUAGE plpgsql;

-- Schedule quarterly snapshots
SELECT cron.schedule(
  'quarterly-rls-audit',
  '0 0 1 */3 *',  -- 1st of every 3rd month
  $$SELECT snapshot_rls_policies()$$
);

-- Create comparison view for policy changes
CREATE VIEW rls_policy_changes AS
WITH current_snapshot AS (
  SELECT DISTINCT ON (table_name, policy_name)
    table_name,
    policy_name,
    policy_definition,
    snapshot_date
  FROM rls_policy_snapshots
  ORDER BY table_name, policy_name, snapshot_date DESC
),
previous_snapshot AS (
  SELECT DISTINCT ON (table_name, policy_name)
    table_name,
    policy_name,
    policy_definition,
    snapshot_date
  FROM rls_policy_snapshots
  WHERE snapshot_date < (SELECT MAX(snapshot_date) FROM rls_policy_snapshots)
  ORDER BY table_name, policy_name, snapshot_date DESC
)
SELECT
  c.table_name,
  c.policy_name,
  p.policy_definition as old_definition,
  c.policy_definition as new_definition,
  p.snapshot_date as changed_from_date,
  c.snapshot_date as changed_to_date
FROM current_snapshot c
LEFT JOIN previous_snapshot p USING (table_name, policy_name)
WHERE c.policy_definition != p.policy_definition
   OR p.policy_definition IS NULL;
```

**Audit Checklist:**
```markdown
# Quarterly RLS Policy Audit Checklist

## Review Steps:
1. [ ] Run snapshot_rls_policies() to capture current state
2. [ ] Review rls_policy_changes view for unexpected modifications
3. [ ] Test each policy with test users from different orgs
4. [ ] Verify SECURITY DEFINER functions still prevent recursion
5. [ ] Check for new tables missing RLS policies
6. [ ] Validate user_profiles public read access is still intentional
7. [ ] Review organization creation policies
8. [ ] Test cascade delete behavior
9. [ ] Document any policy changes in docs/security/rls-audit-YYYYMM.md

## Sign-off:
- Auditor: _____________
- Date: _____________
- Status: [ ] PASS [ ] FAIL [ ] NEEDS REMEDIATION
```

**Success Criteria:**
- [ ] Automated quarterly snapshots configured
- [ ] Comparison view shows policy changes
- [ ] First manual audit completed
- [ ] Audit checklist documented
- [ ] Process assigned to security team

---

### H3. Add Column-Level Encryption for PII
**Status:** ❌ Not Started
**Risk:** MEDIUM - PII exposure in user_profiles
**Effort:** 2-3 days
**Dependencies:** pgsodium extension (already installed)

**Implementation:**
```sql
-- Migration: 20251113030000_encrypt_user_profiles_pii.sql

-- Add encrypted columns for sensitive data
ALTER TABLE user_profiles
  ADD COLUMN email_encrypted BYTEA,
  ADD COLUMN phone_encrypted BYTEA,
  ADD COLUMN address_encrypted BYTEA;

-- Migrate existing data to encrypted columns
UPDATE user_profiles
SET
  email_encrypted = CASE
    WHEN email IS NOT NULL
    THEN pgsodium.crypto_aead_det_encrypt(
      email::bytea,
      current_setting('app.encryption_key')::bytea,
      user_id::text::bytea
    )
    ELSE NULL
  END,
  phone_encrypted = CASE
    WHEN phone IS NOT NULL
    THEN pgsodium.crypto_aead_det_encrypt(
      phone::bytea,
      current_setting('app.encryption_key')::bytea,
      user_id::text::bytea
    )
    ELSE NULL
  END;

-- Create decryption views (RLS still applies)
CREATE VIEW user_profiles_decrypted AS
SELECT
  id,
  user_id,
  full_name,
  convert_from(
    pgsodium.crypto_aead_det_decrypt(
      email_encrypted,
      current_setting('app.encryption_key')::bytea,
      user_id::text::bytea
    ),
    'UTF8'
  ) as email,
  convert_from(
    pgsodium.crypto_aead_det_decrypt(
      phone_encrypted,
      current_setting('app.encryption_key')::bytea,
      user_id::text::bytea
    ),
    'UTF8'
  ) as phone,
  created_at,
  updated_at
FROM user_profiles;

-- Grant access to decrypted view
GRANT SELECT ON user_profiles_decrypted TO authenticated;

-- Update RLS on view
ALTER VIEW user_profiles_decrypted SET (security_barrier = true);
```

**Application Code:**
```typescript
// lib/database/user-profiles.ts

// Set encryption key in session
await supabase.rpc('set_config', {
  setting: 'app.encryption_key',
  value: process.env.USER_PROFILE_ENCRYPTION_KEY,
  is_local: true,
});

// Query decrypted view
const { data: profile } = await supabase
  .from('user_profiles_decrypted')
  .select('*')
  .eq('user_id', userId)
  .single();

// Insert with encryption (handled by trigger)
const { data } = await supabase
  .from('user_profiles')
  .insert({
    user_id: userId,
    full_name: 'John Doe',
    email: 'john@example.com',  // Will be auto-encrypted
  });
```

**Success Criteria:**
- [ ] PII columns encrypted at rest
- [ ] Decryption view works correctly
- [ ] RLS policies applied to view
- [ ] Application code updated
- [ ] Encryption key rotated and stored securely

---

### H4. Document Migration Dependencies
**Status:** ❌ Not Started
**Risk:** MEDIUM - Difficult to debug/rollback
**Effort:** 1-2 days
**Dependencies:** None

**Implementation:**
```markdown
# docs/database/migration-dependency-map.md

## Migration Dependency Tree

### Foundation Layer (No Dependencies)
- 20251010000000_create_organizations.sql
  - Creates: organizations table
  - Required by: ALL org-scoped migrations

- 20251010010000_create_users.sql
  - Creates: user_profiles table
  - Required by: organization_members

### Multi-Tenancy Layer
- 20251010020000_create_organization_members.sql
  - Depends on: organizations, users
  - Creates: organization_members, RLS functions
  - Required by: ALL RLS policies using is_org_member()

### Security Layer
- 20251025000000_fix_rls_recursion.sql
  - Depends on: organization_members
  - Creates: SECURITY DEFINER functions
  - Blocks: ALL RLS policy migrations

### Core Features
#### Query Execution Stack
1. 20251012000000_create_llm_queries.sql
   - Depends on: organizations
   - Creates: llm_queries, llm_responses
   - Required by: citations, cost_tracking

2. 20251012010000_create_citations.sql
   - Depends on: llm_queries, llm_responses
   - Creates: citations, citation_snapshots

3. 20251013000000_create_cost_tracking.sql
   - Depends on: llm_queries, users
   - Creates: cost_tracking, budgets

#### Library Stack
1. 20251008160200_create_query_library.sql
   - Depends on: organizations
   - Creates: query_sets, saved_queries
   - Required by: library_versioning, library_sharing

2. 20251213100000_create_library_versioning.sql
   - Depends on: query_sets, prompt_templates
   - Creates: library_versioning, library_version_diffs

3. 20251213110000_create_library_sharing.sql
   - Depends on: library_versioning
   - Creates: library_share_links, library_share_permissions

## Migration Families

### Family: Cost Management
- 20251013000000_create_cost_tracking.sql
- 20251013010000_create_budgets.sql
- 20251013020000_create_budget_alerts.sql
- 20251014000000_create_daily_cost_summary_mv.sql

**Testing Command:**
```bash
npm run test:integration -- cost-management
```

### Family: Citation Analysis
- 20251012010000_create_citations.sql
- 20251015000000_create_citation_snapshots.sql
- 20251015010000_create_citation_volatility.sql
- 20251016000000_create_competitive_analysis.sql

**Testing Command:**
```bash
npm run test:integration -- citations
```

## Rollback Procedures

### Rollback: Library Sharing (20251213110000)
```sql
-- Safe to rollback if no share links created
-- Check: SELECT COUNT(*) FROM library_share_links;

-- Rollback script:
DROP TABLE IF EXISTS library_share_access_logs CASCADE;
DROP TABLE IF EXISTS library_share_permissions CASCADE;
DROP TABLE IF EXISTS library_share_links CASCADE;
```

### Rollback: RLS Fixes (20251025000000)
```sql
-- DANGEROUS: Will re-introduce RLS recursion
-- Only rollback if reverting to pre-RLS state
-- Requires disabling RLS on organization_members
```

## Migration Checklist

Before creating new migration:
- [ ] Identify all table dependencies
- [ ] Check for RLS function dependencies
- [ ] Add migration to appropriate family
- [ ] Document rollback procedure
- [ ] Add integration test
- [ ] Update this dependency map
```

**Success Criteria:**
- [ ] Dependency map created
- [ ] All 71 migrations documented
- [ ] Families identified and tested
- [ ] Rollback procedures documented

---

## Priority 3: MEDIUM (Data Quality & UX)

### M1. Add Change History to Non-Library Tables
**Status:** ❌ Not Started
**Risk:** LOW - Debugging difficulty
**Effort:** 2-3 days
**Dependencies:** None

**Implementation:**
```sql
-- Generic audit trail table
CREATE TABLE data_change_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name TEXT NOT NULL,
  record_id UUID NOT NULL,
  operation TEXT NOT NULL CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE')),
  old_data JSONB,
  new_data JSONB,
  changed_by UUID REFERENCES auth.users(id),
  changed_at TIMESTAMPTZ DEFAULT NOW(),
  ip_address TEXT,
  user_agent TEXT
);

CREATE INDEX idx_data_change_log_table_record
  ON data_change_log(table_name, record_id, changed_at DESC);

-- Generic audit trigger function
CREATE OR REPLACE FUNCTION audit_table_changes()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO data_change_log (
    table_name,
    record_id,
    operation,
    old_data,
    new_data,
    changed_by
  ) VALUES (
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    TG_OP,
    CASE WHEN TG_OP != 'INSERT' THEN row_to_json(OLD) ELSE NULL END,
    CASE WHEN TG_OP != 'DELETE' THEN row_to_json(NEW) ELSE NULL END,
    auth.uid()
  );

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Apply to critical tables
CREATE TRIGGER audit_organizations
  AFTER INSERT OR UPDATE OR DELETE ON organizations
  FOR EACH ROW EXECUTE FUNCTION audit_table_changes();

CREATE TRIGGER audit_api_keys
  AFTER INSERT OR UPDATE OR DELETE ON api_keys
  FOR EACH ROW EXECUTE FUNCTION audit_table_changes();
```

**Success Criteria:**
- [ ] Audit trail capturing all changes
- [ ] Admin UI to view change history
- [ ] Retention policy (90 days)
- [ ] Applied to 10+ critical tables

---

### M2. Add Partitioning for Large Tables
**Status:** ❌ Not Started
**Risk:** LOW - Future scalability
**Effort:** 3-5 days
**Dependencies:** PostgreSQL 12+

**Implementation:**
```sql
-- Partition llm_queries by created_at (monthly)
-- This is a complex migration requiring data migration
-- Only implement when query count exceeds 1M

-- Step 1: Create partitioned table
CREATE TABLE llm_queries_partitioned (
  LIKE llm_queries INCLUDING ALL
) PARTITION BY RANGE (created_at);

-- Step 2: Create initial partitions
CREATE TABLE llm_queries_y2025m01
  PARTITION OF llm_queries_partitioned
  FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

CREATE TABLE llm_queries_y2025m02
  PARTITION OF llm_queries_partitioned
  FOR VALUES FROM ('2025-02-01') TO ('2025-03-01');

-- Continue for all months...

-- Step 3: Migrate data (during maintenance window)
INSERT INTO llm_queries_partitioned
SELECT * FROM llm_queries;

-- Step 4: Swap tables
ALTER TABLE llm_queries RENAME TO llm_queries_old;
ALTER TABLE llm_queries_partitioned RENAME TO llm_queries;

-- Step 5: Recreate foreign keys and indexes
```

**Success Criteria:**
- [ ] Implemented when llm_queries > 1M rows
- [ ] Automated partition creation (monthly)
- [ ] Query performance improved
- [ ] Backup strategy updated

---

### M3. Implement Health Monitoring Dashboard
**Status:** ❌ Not Started
**Risk:** LOW - Operational visibility
**Effort:** 2 days
**Dependencies:** None

**Implementation:**
```typescript
// app/dashboard/admin/db-health/page.tsx

interface DatabaseHealth {
  tables: Array<{
    name: string;
    rowCount: number;
    size: string;
    lastVacuum: string;
    indexHealth: number;
  }>;
  materialized_views: Array<{
    name: string;
    lastRefresh: string;
    rowCount: number;
  }>;
  rls_policies: {
    total: number;
    tablesWithoutRLS: string[];
  };
  performance: {
    slowQueries: Array<{
      query: string;
      avgTime: number;
      calls: number;
    }>;
    connectionPool: {
      active: number;
      idle: number;
      total: number;
    };
  };
}

// API to fetch health metrics
export async function GET() {
  const supabase = createServiceClient();

  // Query pg_stat_user_tables
  const { data: tableStats } = await supabase.rpc('get_table_stats');

  // Query pg_stat_statements for slow queries
  const { data: slowQueries } = await supabase.rpc('get_slow_queries', {
    limit: 10,
    min_avg_time_ms: 100,
  });

  return NextResponse.json({
    tables: tableStats,
    slowQueries,
    timestamp: new Date().toISOString(),
  });
}
```

**SQL Functions:**
```sql
CREATE OR REPLACE FUNCTION get_table_stats()
RETURNS TABLE (
  table_name text,
  row_count bigint,
  total_size text,
  last_vacuum timestamptz,
  last_analyze timestamptz
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    schemaname || '.' || relname,
    n_live_tup,
    pg_size_pretty(pg_total_relation_size(schemaname || '.' || relname)),
    last_vacuum,
    last_analyze
  FROM pg_stat_user_tables
  WHERE schemaname = 'public'
  ORDER BY n_live_tup DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

**Success Criteria:**
- [ ] Dashboard shows real-time metrics
- [ ] Alerts configured for anomalies
- [ ] Accessible to admin role only
- [ ] Updated every 5 minutes

---

## Priority 4: LOW (Nice-to-Have Improvements)

### L1. Create Migration Version Control Strategy
**Status:** ❌ Not Started
**Effort:** 1 day

**Implementation:**
```sql
-- Migration: 20251113040000_migration_tracking.sql

CREATE TABLE schema_migrations_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version TEXT NOT NULL,  -- Migration filename
  applied_at TIMESTAMPTZ DEFAULT NOW(),
  applied_by TEXT DEFAULT current_user,
  description TEXT,
  success BOOLEAN DEFAULT true,
  error_message TEXT,
  rollback_sql TEXT
);

-- Automatically log migrations
CREATE OR REPLACE FUNCTION log_migration(
  migration_version text,
  migration_desc text,
  rollback_script text DEFAULT NULL
) RETURNS void AS $$
BEGIN
  INSERT INTO schema_migrations_log (version, description, rollback_sql)
  VALUES (migration_version, migration_desc, rollback_script);
END;
$$ LANGUAGE plpgsql;

-- Usage in migrations:
-- SELECT log_migration(
--   '20251113040000',
--   'Add migration tracking',
--   'DROP TABLE schema_migrations_log CASCADE;'
-- );
```

---

### L2. Optimize JSONB Aggregations
**Status:** ❌ Not Started
**Effort:** 2 days

**Implementation:**
```sql
-- Replace JSON_AGG with JSONB for better performance
-- Before:
CREATE VIEW query_comparison AS
SELECT
  q.id,
  JSON_AGG(r.response) as responses  -- Slow
FROM llm_queries q
JOIN llm_responses r ON r.query_id = q.id
GROUP BY q.id;

-- After:
CREATE VIEW query_comparison AS
SELECT
  q.id,
  JSONB_AGG(
    JSONB_BUILD_OBJECT(
      'provider', r.provider,
      'response', r.response
    ) ORDER BY r.created_at
  ) as responses  -- Faster, ordered
FROM llm_queries q
JOIN llm_responses r ON r.query_id = q.id
GROUP BY q.id;

-- Add GIN index for JSONB queries
CREATE INDEX idx_responses_jsonb
  ON llm_responses USING GIN (response jsonb_path_ops);
```

---

## Implementation Roadmap

### Phase 1: Critical Security & Data Integrity (Week 1-2)
- [ ] C1: Database Schema Testing (5 days)
- [ ] C2: Soft Deletes (3 days)
- [ ] C3: Org Creation Rate Limiting (1 day)

**Total Effort:** 9 days
**Risk Mitigation:** HIGH

---

### Phase 2: Performance & Monitoring (Week 3-4)
- [ ] H1: Automate MV Refresh (1 day)
- [ ] H2: RLS Policy Audit (2 days)
- [ ] H3: PII Encryption (3 days)
- [ ] H4: Migration Documentation (2 days)

**Total Effort:** 8 days
**Performance Improvement:** MEDIUM-HIGH

---

### Phase 3: Data Quality (Week 5-6)
- [ ] M1: Change History Tracking (3 days)
- [ ] M2: Partitioning Strategy (5 days, deferred until needed)
- [ ] M3: Health Monitoring Dashboard (2 days)

**Total Effort:** 10 days (5 days if partitioning deferred)
**Operational Visibility:** HIGH

---

### Phase 4: Optimizations (Week 7)
- [ ] L1: Migration Version Control (1 day)
- [ ] L2: JSONB Optimization (2 days)

**Total Effort:** 3 days
**Performance Gain:** LOW-MEDIUM

---

## Success Metrics

### Security Posture
- [ ] **100% test coverage** for RLS policies
- [ ] **Zero PII exposure** incidents
- [ ] **<5 org creations/user/day** enforced
- [ ] **Quarterly RLS audits** completed

### Performance
- [ ] **Materialized views** refreshed hourly
- [ ] **Query response time** <100ms for 95th percentile
- [ ] **Zero failed MV refreshes** in 30 days

### Data Quality
- [ ] **90-day audit trail** for all critical tables
- [ ] **Zero data loss** from accidental deletes
- [ ] **100% migration dependency** documentation

### Operational Excellence
- [ ] **Database health dashboard** used daily
- [ ] **Migration rollback time** <15 minutes
- [ ] **Alert response time** <1 hour

---

## Risk Assessment Post-Remediation

**Current Risk:** MEDIUM
**Target Risk:** LOW

**Remaining Risks After Completion:**
1. Scale risks at 10M+ queries (requires partitioning)
2. Connection pool exhaustion (mitigated by pgBouncer)
3. API key rotation complexity (manual process)

**Risk Reduction:**
- Security: MEDIUM → LOW (testing + encryption + limits)
- Performance: MEDIUM → LOW (automation + monitoring)
- Data Loss: MEDIUM → LOW (soft deletes + audit trail)

---

## Next Actions

1. **Immediate (This Week):**
   - [ ] Review and approve this remediation plan
   - [ ] Set up project tracking (GitHub issues/JIRA)
   - [ ] Begin C1: Database Schema Testing

2. **Short-term (Next 2 Weeks):**
   - [ ] Complete Phase 1 (Critical items)
   - [ ] Begin Phase 2 (Performance items)

3. **Long-term (Next 6 Weeks):**
   - [ ] Complete all phases
   - [ ] Conduct final security audit
   - [ ] Update documentation

---

## Appendix: Testing Strategy

### RLS Policy Testing Framework
```typescript
// __tests__/database/helpers/rls-test-helper.ts

export async function testMultiTenantIsolation(
  table: string,
  orgAUserId: string,
  orgBUserId: string
) {
  // Create test data in org A
  const testData = await createTestRecord(table, orgAUserId);

  // Attempt to query as org B user
  const { data, error } = await queryAsUser(
    table,
    orgBUserId,
    testData.id
  );

  // Verify isolation
  expect(data).toBeNull();
  expect(error).toBeNull(); // RLS should silently filter
}

export async function testRolePermissions(
  table: string,
  operation: 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE',
  userRole: 'admin' | 'editor' | 'analyst' | 'viewer'
) {
  // Test each role's permissions
  const allowed = ROLE_PERMISSIONS[table][operation].includes(userRole);

  const result = await attemptOperation(table, operation, userRole);

  if (allowed) {
    expect(result.error).toBeNull();
  } else {
    expect(result.error).toBeTruthy();
  }
}
```

---

**Document Version:** 1.0
**Last Updated:** 2025-11-12
**Next Review:** After Phase 1 Completion
