# Soft Delete System

## Overview

The soft delete system marks records as deleted (using `deleted_at` timestamp) instead of permanently removing them from the database. This provides:

- **Data Recovery**: Accidental deletions can be restored
- **Audit Trail**: Track when records were deleted
- **Compliance**: Meet data retention requirements

## Current Implementation Status

### ✅ Fully Implemented (Production Ready)

The following tables support soft delete in production:

| Table | org_id | deleted_at | RLS Updated | Functions | Status |
|-------|--------|------------|-------------|-----------|--------|
| **organizations** | N/A | ✅ | ✅ | ✅ | Ready |
| **query_sets** | ✅ | ✅ | ✅ | ✅ | Ready |
| **api_keys** | ✅ | ✅ | ✅ | ✅ | Ready |

### ⏳ Awaiting Schema Updates

These tables require schema updates before soft delete can be enabled:

- `llm_queries` (needs org_id + deleted_at)
- `prompt_templates` (needs org_id + deleted_at)
- `content_library` (needs org_id + deleted_at)
- `batch_executions` (needs org_id + deleted_at)

## Architecture

### Database Layer

**Migrations Applied**:
- `20251113000000_add_soft_deletes.sql` - Adds deleted_at columns and helper functions
- `20251113000001_update_rls_for_soft_deletes.sql` - Updates RLS policies to filter soft-deleted records
- `20251113000002_update_soft_delete_table_validation.sql` - Updates function validation

**PostgreSQL Functions**:

```sql
-- Soft delete a record
SELECT soft_delete('query_sets', '<record_id>');

-- Restore a deleted record
SELECT restore_deleted('query_sets', '<record_id>');

-- Permanently delete old records (admin only)
SELECT purge_old_deleted_records('api_keys', 90); -- 90 days retention
```

**RLS Policy Pattern**:
- **SELECT policies**: Filter out soft-deleted records (`deleted_at IS NULL`)
- **UPDATE/INSERT/DELETE policies**: Don't check deleted_at (allow all operations)
- **Soft delete**: Uses SECURITY DEFINER function to bypass RLS

### Application Layer

**TypeScript Utilities** (`lib/database/soft-delete.ts`):

```typescript
import {
  softDelete,
  restoreDeleted,
  getDeletedRecords,
  bulkSoftDelete,
  isDeleted,
  purgeOldRecords,
  type SoftDeleteTable,
} from '@/lib/database/soft-delete';

// Soft delete a record
await softDelete('query_sets', querySetId);

// Restore a deleted record
await restoreDeleted('api_keys', keyId);

// Get all deleted records for an organization
const deleted = await getDeletedRecords('query_sets', orgId);

// Check if a record is deleted
if (await isDeleted('api_keys', keyId)) {
  // Handle deleted state
}

// Bulk soft delete
const deletedCount = await bulkSoftDelete('query_sets', [id1, id2, id3]);

// Permanently delete old records (admin only)
const purged = await purgeOldRecords('query_sets', 90);
```

**Server Actions** (`app/actions/soft-delete.ts`):

```typescript
import {
  softDeleteRecord,
  restoreRecord,
  getDeletedRecords,
  bulkSoftDelete,
  checkIsDeleted,
} from '@/app/actions/soft-delete';

// From a Client Component
'use client';

const handleDelete = async () => {
  const result = await softDeleteRecord(
    'query_sets',
    querySetId,
    ['/dashboard/library'] // Paths to revalidate
  );

  if (result.success) {
    toast.success('Query set deleted');
  } else {
    toast.error(result.error);
  }
};
```

## Integration Guide

### Converting Existing Hard Deletes to Soft Deletes

**Current Delete Operations**:
1. `app/actions/query-library.ts:464` - Query set deletion
2. `app/actions/api-keys.ts:269` - API key deletion

**Pattern to Convert**:

```typescript
// Before (hard delete)
const { error } = await supabase
  .from('query_sets')
  .delete()
  .eq('id', querySetId);

if (error) throw error;

revalidatePath('/dashboard/library');

// After (soft delete)
import { softDelete } from '@/lib/database/soft-delete';

const deleted = await softDelete('query_sets', querySetId);

if (!deleted) {
  throw new Error('Query set not found or already deleted');
}

revalidatePath('/dashboard/library');
```

**For Client Components**:

```typescript
// Before
const handleDelete = async () => {
  await fetch('/api/query-sets', {
    method: 'DELETE',
    body: JSON.stringify({ id: querySetId }),
  });
};

// After
import { softDeleteRecord } from '@/app/actions/soft-delete';

const handleDelete = async () => {
  await softDeleteRecord('query_sets', querySetId, ['/dashboard/library']);
};
```

### Creating Admin UI for Deleted Items

**Recommended Pattern** (`app/dashboard/admin/deleted-items/page.tsx`):

```typescript
import { getDeletedRecords } from '@/app/actions/soft-delete';
import { restoreRecord } from '@/app/actions/soft-delete';

export default async function DeletedItemsPage() {
  const deletedQuerySets = await getDeletedRecords('query_sets', orgId);
  const deletedApiKeys = await getDeletedRecords('api_keys', orgId);

  return (
    <div>
      <h1>Deleted Items</h1>

      <section>
        <h2>Query Sets ({deletedQuerySets.data.length})</h2>
        {deletedQuerySets.data.map(item => (
          <DeletedItem
            key={item.id}
            item={item}
            onRestore={() => restoreRecord('query_sets', item.id, ['/dashboard/library'])}
          />
        ))}
      </section>

      <section>
        <h2>API Keys ({deletedApiKeys.data.length})</h2>
        {deletedApiKeys.data.map(item => (
          <DeletedItem
            key={item.id}
            item={item}
            onRestore={() => restoreRecord('api_keys', item.id, ['/settings/api-keys'])}
          />
        ))}
      </section>
    </div>
  );
}
```

## Testing

### Database Tests

Run comprehensive database tests including soft delete scenarios:

```bash
npm run test:db
```

**Test Coverage**:
- RLS policy enforcement for soft-deleted records
- Soft delete function validation
- Restore functionality
- Cross-org isolation

### Manual Testing

```typescript
// Test script location
npx tsx scripts/test-soft-delete.ts
```

## Security Considerations

### RLS Enforcement

Soft-deleted records are automatically filtered by RLS policies:

```sql
-- SELECT policies exclude soft-deleted records
CREATE POLICY "users_see_org_query_sets"
  ON query_sets
  FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members WHERE user_id = auth.uid()
    )
    AND deleted_at IS NULL  -- Automatically filters soft-deleted
  );
```

### Function Security

- **soft_delete()**: Requires authenticated user, respects RLS via org_id check
- **restore_deleted()**: Requires authenticated user, respects RLS via org_id check
- **purge_old_deleted_records()**: Restricted to service_role only

### Table Validation

Functions validate table names to prevent SQL injection:

```typescript
// Only these tables are accepted
const SOFT_DELETE_TABLES = ['organizations', 'query_sets', 'api_keys'];

// Attempting to use unsupported table
await softDelete('llm_queries', recordId);
// Error: Invalid table name or table does not support soft delete: llm_queries
```

## Performance

### Partial Indexes

Active record queries are optimized with partial indexes:

```sql
CREATE INDEX IF NOT EXISTS idx_query_sets_active
  ON query_sets(id) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_api_keys_active
  ON api_keys(id) WHERE deleted_at IS NULL;
```

### Query Impact

- **SELECT queries**: No performance impact (uses partial indexes)
- **Soft delete**: Simple UPDATE operation (fast)
- **Restore**: Simple UPDATE operation (fast)

## Data Retention Policy

### Default Retention

Soft-deleted records are retained indefinitely by default. Admins can manually purge old records:

```typescript
// Purge records deleted more than 90 days ago
await purgeOldRecords('query_sets', 90);
```

### Automated Purging (Optional)

**Using pg_cron** (requires extension):

```sql
-- Daily purge at 2:00 AM
SELECT cron.schedule(
  'purge-old-query-sets',
  '0 2 * * *',
  $$SELECT purge_old_deleted_records('query_sets', 90)$$
);
```

Currently commented out in migration - enable if pg_cron is available.

## Roadmap

### Phase 1: Current (Completed) ✅
- [x] Soft delete infrastructure (functions, RLS, utilities)
- [x] Support for 3 tables (organizations, query_sets, api_keys)
- [x] TypeScript utilities and Server Actions
- [x] Database tests
- [x] Documentation

### Phase 2: Integration (Next Steps)
- [ ] Convert existing hard deletes to soft deletes
- [ ] Create admin UI for viewing/restoring deleted items
- [ ] Add "Recently Deleted" section to relevant dashboards
- [ ] User documentation and help text

### Phase 3: Expansion (Future)
- [ ] Add org_id + deleted_at to remaining tables
- [ ] Expand soft delete to all critical tables
- [ ] Implement automated purging with pg_cron
- [ ] Add soft delete analytics/reporting

## References

- **Migrations**: `supabase/migrations/202511130000*_*.sql`
- **Utilities**: `lib/database/soft-delete.ts`
- **Server Actions**: `app/actions/soft-delete.ts`
- **Tests**: `__tests__/database/rls-policies.test.ts`
- **Test Scripts**: `scripts/test-soft-delete.ts`, `scripts/check-table-schemas.ts`

## Support

For issues or questions about the soft delete system:
1. Check this documentation
2. Run test scripts to verify functionality
3. Review migration files for implementation details
4. Check database tests for usage examples
