# Phase 19 Sprint 1: Multi-Tenancy Migration Guide

## Overview

Phase 19 Sprint 1 has implemented authentication and multi-tenancy foundation. All database tables now include `org_id` columns with Row Level Security (RLS) policies that automatically filter data by organization.

## What Changed

### Database Schema
- All tables now have `org_id UUID REFERENCES organizations(id) ON DELETE CASCADE`
- RLS policies automatically filter queries by authenticated user's organization
- Default organization created: `00000000-0000-0000-0000-000000000001`

### Authentication
- Users must sign up/login to access the application
- Users must belong to an organization
- Middleware protects all dashboard routes

### RLS Automatic Filtering

**Key Insight**: With RLS policies enabled, you don't need to manually add `.eq('org_id', orgId)` to Supabase queries. The database automatically filters results based on the authenticated user's JWT token.

Example RLS policy:
```sql
-- Users can only see queries from their organization
CREATE POLICY "users_see_org_queries" ON llm_queries FOR ALL
USING (
  org_id IN (
    SELECT org_id FROM organization_members WHERE user_id = auth.uid()
  )
);
```

## Migration Pattern for Server Actions

### Before (No Auth)
```typescript
'use server';

import { createClient } from '@/lib/supabase/server';

export async function getDashboardData() {
  const supabase = await createClient();

  const { data } = await supabase
    .from('llm_queries')
    .select('*');

  return { data };
}
```

### After (With Auth + Multi-Tenancy)
```typescript
'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';

export async function getDashboardData() {
  try {
    // Verify authentication and org membership
    // RLS policies will automatically filter by this user's org
    await getUserOrgContext();

    const supabase = await createClient();

    // No need to add .eq('org_id', orgId) - RLS handles it!
    const { data } = await supabase
      .from('llm_queries')
      .select('*');

    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
```

## Files That Need Migration

### Server Actions (app/actions/*.ts)
All server action files need the authentication check added:

- [x] `analytics.ts` - ✅ COMPLETED
- [ ] `query-generation.ts`
- [ ] `query-library.ts`
- [ ] `cost-management.ts`
- [ ] `cost-forecasting.ts`
- [ ] `budget-management.ts`
- [ ] `queries.ts`
- [ ] `citation-tracking.ts`
- [ ] `competitive-intelligence.ts`
- [ ] `citation-insights.ts`
- [ ] `content-gaps.ts`
- [ ] `content-performance.ts`
- [ ] `topic-clustering.ts`
- [ ] `exports.ts`
- [ ] `export.ts`
- [ ] `dashboards.ts`
- [ ] `scheduled-reports.ts`

### API Routes (app/api/*/route.ts)
API routes that create/modify data need org_id:

- [x] `app/api/organizations/route.ts` - ✅ COMPLETED (creates orgs)
- [ ] `app/api/stream/batch-status/[batchId]/route.ts`
- [ ] `app/api/stream/query-status/[queryId]/route.ts`
- Any other API routes that create llm_queries, llm_responses, etc.

### Services (lib/services/*.ts)
Services that directly query Supabase may need updates:

- [ ] `llm-database-service.ts` - Needs org_id parameter in createQuery()
- [ ] `content-gap-analyzer.ts`
- [ ] `content-performance-tracker.ts`
- [ ] `export-service.ts`
- [ ] Others as needed

## Testing Checklist

After migration:

- [ ] Users can sign up and create organization
- [ ] Users can only see their own organization's data
- [ ] Creating new queries/responses includes org_id
- [ ] RLS policies prevent cross-organization data access
- [ ] Middleware redirects unauthenticated users
- [ ] Onboarding flow works correctly
- [ ] Dashboard shows only org-specific data

## Common Issues

### Issue: "null value in column org_id violates not-null constraint"
**Solution**: Ensure all INSERT operations include org_id from `getUserOrgContext()`

### Issue: Queries return empty results
**Solution**: Check that:
1. User is authenticated
2. User belongs to an organization
3. Data exists with the correct org_id
4. RLS policies are enabled

### Issue: "No organization found" error
**Solution**: User needs to complete onboarding or be invited to an organization

## Next Steps (Sprint 2)

Phase 19 Sprint 2 will add:
- Organization settings UI
- Team member management
- Role-based permissions UI
- API key management interface
- Organization switcher (for users in multiple orgs)
