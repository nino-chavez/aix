# Phase 13 Sprint 5: Activity Audit Log

**Sprint Goal**: Implement comprehensive activity tracking and audit logging for accountability, security, and compliance

**Duration**: 2 days

**Part of**: Phase 13 - Admin & Cost Management

---

## Overview

Track all user actions across the platform for security, accountability, and compliance purposes. Enable admins to see who did what, when, and why. Support GDPR, SOC2, and other compliance requirements.

---

## Features

### 1. Audit Log Database Schema

**Tables**:
```sql
-- Main audit log table
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  user_id UUID NOT NULL REFERENCES auth.users(id),

  -- Action details
  action TEXT NOT NULL, -- 'query.execute', 'library.create', 'user.invite', etc.
  resource_type TEXT NOT NULL, -- 'query', 'library', 'user', 'workspace', etc.
  resource_id UUID,

  -- Request context
  ip_address INET,
  user_agent TEXT,
  request_id UUID,

  -- Change details
  old_values JSONB,
  new_values JSONB,
  metadata JSONB DEFAULT '{}'::jsonb,

  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX idx_audit_logs_org ON audit_logs(organization_id, created_at DESC);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id, created_at DESC);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
```

### 2. Audit Event Types

**Action Categories**:
- **Authentication**: `auth.login`, `auth.logout`, `auth.failed_login`
- **Users**: `user.invite`, `user.remove`, `user.role_change`
- **Queries**: `query.execute`, `query.batch_create`, `query.schedule`
- **Library**: `library.create`, `library.update`, `library.delete`
- **Settings**: `settings.update`, `api_key.create`, `api_key.rotate`
- **Budgets**: `budget.create`, `budget.update`, `budget.alert`
- **Views**: `view.create`, `view.share`, `view.apply`
- **Bulk Operations**: `bulk.start`, `bulk.cancel`, `bulk.complete`

### 3. Audit Service

**File**: `lib/services/audit-logger.ts`

**Features**:
- Async audit logging (don't block user actions)
- Automatic context capture (IP, user agent, etc.)
- Sensitive data filtering
- Bulk insert optimization
- Query audit trail

### 4. Audit Log UI

**File**: `app/dashboard/admin/audit/page.tsx`

**Components**:
- `AuditLogTable` - Paginated log table
- `AuditFilters` - Filter by user, action, date
- `AuditDetails` - Detailed view of single log entry
- `AuditExport` - Export logs to CSV/JSON

### 5. Database Functions

**Functions**:
```sql
-- Get audit logs with filters
CREATE FUNCTION get_audit_logs(
  p_org_id UUID,
  p_user_id UUID DEFAULT NULL,
  p_action TEXT DEFAULT NULL,
  p_resource_type TEXT DEFAULT NULL,
  p_start_date TIMESTAMP DEFAULT NULL,
  p_end_date TIMESTAMP DEFAULT NULL,
  p_limit INTEGER DEFAULT 100,
  p_offset INTEGER DEFAULT 0
) RETURNS TABLE (...)

-- Get audit summary stats
CREATE FUNCTION get_audit_summary(
  p_org_id UUID,
  p_start_date TIMESTAMP,
  p_end_date TIMESTAMP
) RETURNS TABLE (
  total_events BIGINT,
  unique_users BIGINT,
  by_action JSONB,
  by_user JSONB
)
```

---

## Implementation Order

### Day 1: Infrastructure
1. ✅ Create database migration for audit_logs table
2. ✅ Create audit logger service
3. ✅ Create audit middleware for Next.js actions
4. ✅ Integrate audit logging into existing actions
5. ✅ Write unit tests

### Day 2: UI & Export
1. ✅ Create audit log page
2. ✅ Build audit log table component
3. ✅ Build audit filters component
4. ✅ Build audit detail view
5. ✅ Create export functionality
6. ✅ Write integration tests

---

## Technical Approach

### Audit Logging Pattern

**Automatic Logging via Middleware**:
```typescript
// lib/middleware/audit.ts
export async function withAudit<T>(
  action: string,
  resourceType: string,
  resourceId: string | null,
  handler: () => Promise<T>
): Promise<T> {
  const user = await requireAuth();
  const org = await getUserOrgContext();
  const request = await getRequestContext();

  const startTime = Date.now();
  let result;
  let error;

  try {
    result = await handler();
    return result;
  } catch (e) {
    error = e;
    throw e;
  } finally {
    // Async audit log (don't block)
    auditLogger.log({
      organizationId: org.orgId,
      userId: user.id,
      action,
      resourceType,
      resourceId,
      ipAddress: request.ip,
      userAgent: request.userAgent,
      duration: Date.now() - startTime,
      success: !error,
      metadata: error ? { error: error.message } : undefined,
    }).catch(console.error); // Log but don't fail
  }
}
```

**Usage in Server Actions**:
```typescript
// app/actions/queries.ts
export async function deleteQuery(queryId: string) {
  return withAudit('query.delete', 'query', queryId, async () => {
    // Capture old values for audit
    const query = await getQuery(queryId);

    await supabase
      .from('llm_queries')
      .delete()
      .eq('id', queryId);

    // Log with old values
    await auditLogger.logWithDetails({
      action: 'query.delete',
      resourceType: 'query',
      resourceId: queryId,
      oldValues: query,
    });
  });
}
```

### Compliance Features

**GDPR Compliance**:
- User data export includes audit logs
- User deletion cascades to audit logs (configurable)
- Audit logs show data access events

**SOC2 Compliance**:
- Immutable audit trail
- 90-day minimum retention
- Admin activity tracking
- Access pattern monitoring

---

## Integration Points

### Existing Actions to Audit

**High Priority** (Security-sensitive):
- User invitations and role changes
- API key creation/rotation
- Budget modifications
- Settings changes
- Bulk operations

**Medium Priority** (Usage tracking):
- Query executions
- Library operations
- View creation/sharing
- Report generation

**Low Priority** (Optional):
- View navigation
- Filter applications
- Chart interactions

---

## Success Criteria

- ✅ All high-priority actions logged
- ✅ Audit logs immutable (no updates allowed)
- ✅ Real-time audit visibility in dashboard
- ✅ Export audit logs to CSV/JSON
- ✅ Performance: Logging doesn't slow down actions (<50ms overhead)
- ✅ 90%+ test coverage

---

## Files to Create

**Database**:
- `supabase/migrations/20251021000000_create_audit_logs.sql`

**Services**:
- `lib/services/audit-logger.ts`
- `lib/middleware/audit.ts`

**Server Actions**:
- `app/actions/audit-logs.ts`

**UI Components**:
- `app/dashboard/admin/audit/page.tsx`
- `components/admin/audit/AuditLogTable.tsx`
- `components/admin/audit/AuditFilters.tsx`
- `components/admin/audit/AuditDetails.tsx`
- `components/admin/audit/AuditExport.tsx`

**Tests**:
- `__tests__/services/audit-logger.test.ts`
- `__tests__/middleware/audit.test.ts`
- `__tests__/actions/audit-logs.test.ts`

---

## Security Considerations

**Sensitive Data Handling**:
- Never log passwords or API keys
- Hash IP addresses (GDPR)
- Redact PII from metadata
- Encrypt audit logs at rest

**Access Control**:
- Only org admins can view audit logs
- Audit log viewing is itself audited
- Immutable logs (INSERT only)
- Automatic log rotation after 90 days

---

**Status**: Ready to implement
**Estimated LOC**: ~1,200 lines
**Estimated Effort**: 2 days
