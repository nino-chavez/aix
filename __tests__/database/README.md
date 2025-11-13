# Database Tests

Comprehensive database testing suite for AIQ, covering RLS policies, constraints, triggers, and cascade deletes.

## Overview

This test suite verifies the database schema, security policies, and data integrity constraints. Tests are organized into four categories:

1. **RLS Policy Tests** (`rls-policies.test.ts`) - 24 tests
   - Multi-tenant isolation (organizations, queries, query sets, members)
   - Role-based access control (admin, editor, analyst, viewer)
   - SECURITY DEFINER function behavior

2. **Constraint Tests** (`constraints.test.ts`) - 16 tests
   - Unique constraints (org members, API keys, invites)
   - Foreign key constraints and referential integrity
   - Check constraints (valid enums, positive values)
   - NOT NULL enforcement
   - Index performance

3. **Trigger Tests** (`triggers.test.ts`) - 12 tests
   - `updated_at` automatic timestamp updates
   - Query set count triggers (increment/decrement)
   - Audit log triggers (if implemented)
   - Timestamp defaults on insert

4. **Cascade Delete Tests** (`cascade-deletes.test.ts`) - 11 tests
   - Organization deletion cascades (members, queries, keys, invites, brands)
   - Query set deletion behavior (SET NULL for queries, cascade for tags)
   - User deletion behavior (SET NULL for created content, cascade for memberships)
   - Batch execution cascades
   - Content library cascades

**Total: 63 comprehensive database tests**

## Prerequisites

### 1. Docker
Docker must be running to use local Supabase:
```bash
# Check if Docker is running
docker ps

# If not running, start Docker Desktop
open -a Docker
```

### 2. Local Supabase
Start local Supabase instance:
```bash
# Start Supabase (this will start PostgreSQL, Auth, Realtime, etc.)
supabase start

# Verify it's running
supabase status

# Expected output:
# API URL: http://127.0.0.1:54321
# DB URL: postgresql://postgres:postgres@127.0.0.1:54322/postgres
# Studio URL: http://127.0.0.1:54323
# ...
```

### 3. Environment Variables
Ensure `.env.local` contains local Supabase credentials:
```env
# Local Supabase (for testing)
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-local-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-local-service-role-key
```

**Get keys from:** `supabase status` output after starting

## Running Tests

### Run All Database Tests
```bash
npm run test:db
```

### Run Specific Test File
```bash
npm run test:db -- rls-policies.test.ts
npm run test:db -- constraints.test.ts
npm run test:db -- triggers.test.ts
npm run test:db -- cascade-deletes.test.ts
```

### Watch Mode
```bash
npm run test:db:watch
```

### With Coverage
```bash
npm run test:db -- --coverage
```

## Test Configuration

Database tests use a separate Jest configuration (`jest.config.db.js`):

- **Environment:** `node` (not `jsdom`)
- **Test Timeout:** 30 seconds (database operations can be slow)
- **Max Workers:** 1 (run serially to avoid database conflicts)
- **Setup File:** `jest.setup.db.js` (environment validation)

## Test Data Management

### Test Helpers

**Test Client** (`helpers/test-db-client.ts`):
- `serviceClient` - Service role client (bypasses RLS)
- `createUserClient(userId)` - Create user-specific client (enforces RLS)
- `cleanupTestData()` - Remove test data after tests

**Test Seeder** (`helpers/test-data-seeder.ts`):
- `createTestUser()` - Create authenticated user
- `createTestOrganization()` - Create organization
- `createTestOrgWithUsers()` - Create org with admin/editor/viewer
- `createTestQuery()` - Create test query
- `createTestQuerySet()` - Create test query set
- `addUserToOrganization()` - Add user to org with role

### Cleanup

All tests use `beforeAll` and `afterAll` hooks to:
1. Create test data before running tests
2. Clean up test data after tests complete
3. Handle errors gracefully (cleanup even on test failure)

## Test Patterns

### Testing RLS Policies
```typescript
it('prevents cross-org access', async () => {
  // Create two separate orgs
  const { org: orgA, admin: adminA } = await createTestOrgWithUsers({...});
  const { org: orgB, admin: adminB } = await createTestOrgWithUsers({...});

  // Create data in Org A
  const query = await createTestQuery(orgA.id, adminA.id, 'Test query');

  // Create user client for Org B (enforces RLS)
  const orgBClient = await createUserClient(adminB.id);

  // Try to access Org A's data (should fail)
  const { data, error } = await orgBClient
    .from('llm_queries')
    .select('*')
    .eq('id', query.id)
    .single();

  expect(data).toBeNull(); // RLS silently filters
  expect(error?.code).toBe('PGRST116'); // PostgreSQL "no rows" error
});
```

### Testing Constraints
```typescript
it('prevents duplicate API key names within organization', async () => {
  // Create first API key
  const { data: firstKey, error: firstError } = await serviceClient
    .from('api_keys')
    .insert({
      org_id: org.id,
      key_name: 'Test Key',
      ...
    });

  expect(firstError).toBeNull();

  // Try to create duplicate (should fail)
  const { error: duplicateError } = await serviceClient
    .from('api_keys')
    .insert({
      org_id: org.id,
      key_name: 'Test Key', // Same name
      ...
    });

  expect(duplicateError).not.toBeNull();
  expect(duplicateError?.code).toMatch(/23505|unique_violation/i);
});
```

### Testing Triggers
```typescript
it('automatically updates updated_at timestamp', async () => {
  const query = await createTestQuery(org.id, admin.id, 'Test');

  // Get initial timestamp
  const { data: before } = await serviceClient
    .from('llm_queries')
    .select('updated_at')
    .eq('id', query.id)
    .single();

  const initialUpdatedAt = new Date(before!.updated_at);

  // Wait a moment
  await new Promise(resolve => setTimeout(resolve, 100));

  // Update query
  await serviceClient
    .from('llm_queries')
    .update({ query: 'Updated' })
    .eq('id', query.id);

  // Get new timestamp
  const { data: after } = await serviceClient
    .from('llm_queries')
    .select('updated_at')
    .eq('id', query.id)
    .single();

  const newUpdatedAt = new Date(after!.updated_at);

  // Should be newer
  expect(newUpdatedAt.getTime()).toBeGreaterThan(initialUpdatedAt.getTime());
});
```

### Testing Cascades
```typescript
it('cascades to child records when parent deleted', async () => {
  const { org, admin } = await createTestOrgWithUsers({...});

  // Create child data
  const query = await createTestQuery(org.id, admin.id, 'Test');

  // Verify child exists
  const { data: before } = await serviceClient
    .from('llm_queries')
    .select('*')
    .eq('id', query.id)
    .single();

  expect(before).not.toBeNull();

  // Delete parent
  await serviceClient.from('organizations').delete().eq('id', org.id);

  // Verify child was cascade deleted
  const { data: after } = await serviceClient
    .from('llm_queries')
    .select('*')
    .eq('id', query.id)
    .single();

  expect(after).toBeNull();
});
```

## Troubleshooting

### Connection Refused (ECONNREFUSED)
**Error:** `Error: connect ECONNREFUSED 127.0.0.1:54321`

**Solution:**
1. Check Docker is running: `docker ps`
2. Start Supabase: `supabase start`
3. Verify status: `supabase status`

### Missing Environment Variables
**Error:** `❌ Missing required environment variables for database tests`

**Solution:**
1. Check `.env.local` exists
2. Verify it contains all three required variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Get values from: `supabase status`

### Test Timeouts
**Error:** `Exceeded timeout of 30000 ms`

**Solution:**
1. Increase timeout in `jest.config.db.js`
2. Check database performance (migrations applied?)
3. Ensure only 1 worker: `maxWorkers: 1`

### Failed to Create Test User
**Error:** `Failed to create test user: fetch failed`

**Solution:**
1. Verify Supabase Auth is running: `supabase status`
2. Check service role key is correct
3. Restart Supabase: `supabase stop && supabase start`

### RLS Policy Failures
**Error:** Tests pass with `serviceClient` but fail with `createUserClient`

**Solution:**
1. Check RLS policies are enabled: `ENABLE ROW LEVEL SECURITY`
2. Verify policy conditions match test expectations
3. Test policies manually in Supabase Studio

## CI/CD Integration

### GitHub Actions Example
```yaml
name: Database Tests

on: [push, pull_request]

jobs:
  database-tests:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci

      - name: Setup Supabase CLI
        uses: supabase/setup-cli@v1

      - name: Start Supabase
        run: supabase start

      - name: Run database tests
        run: npm run test:db
        env:
          NEXT_PUBLIC_SUPABASE_URL: http://127.0.0.1:54321
          NEXT_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.LOCAL_ANON_KEY }}
          SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.LOCAL_SERVICE_ROLE_KEY }}

      - name: Stop Supabase
        run: supabase stop
```

## Coverage Goals

- **RLS Policies:** 100% of critical tables (organizations, queries, members, API keys)
- **Constraints:** All unique, foreign key, check, and NOT NULL constraints
- **Triggers:** All automated behaviors (timestamps, counts, audits)
- **Cascades:** All parent-child relationships and deletion behaviors

## Related Documentation

- [Database Remediation Plan](../../docs/database-remediation-plan.md) - Complete remediation strategy
- [Supabase Documentation](https://supabase.com/docs) - Official Supabase docs
- [PostgreSQL RLS](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) - Row Level Security docs
- [Jest Documentation](https://jestjs.io/docs/getting-started) - Jest testing framework

## Status

✅ Test infrastructure complete (helpers, seeders, configuration)
✅ 63 comprehensive tests written
⏳ Requires local Supabase to run
⏳ CI/CD integration pending

**Next Steps:**
1. Start local Supabase: `supabase start`
2. Run tests: `npm run test:db`
3. Fix any failing tests
4. Integrate into CI/CD pipeline
