# Stream 2: Sharing & Verification Features

**Agent Assignment**: Agent 2  
**Total Effort**: 12-16 hours  
**Status**: Ready for execution

## Overview

This stream focuses on sharing query results and verifying citation accuracy. Work involves public routes, database migrations, and citation verification.

## Plans in This Stream

### P0-006: Share Query Results via Link
**Status**: Not Started  
**Effort**: 6-8 hours  
**Dependencies**: Database migration

**Files to Create**:
- `app/query/[token]/page.tsx` (public route)
- `app/actions/sharing.ts`
- `components/dashboard/analytics/ShareQueryDialog.tsx`
- `supabase/migrations/[timestamp]_create_shared_query_links.sql`

**Files to Modify**:
- `components/dashboard/analytics/QueryDetailView.tsx`
- `app/dashboard/analytics/queries/[queryId]/page.tsx`

**Key Tasks**:
1. Create database migration for shared_query_links table
2. Create sharing server actions
3. Create public query view page
4. Add share button and dialog to QueryDetailView
5. Implement link generation and validation

### P0-008: Citation Verification Workflow
**Status**: Not Started  
**Effort**: 6-8 hours  
**Dependencies**: Database migration

**Files to Create**:
- `supabase/migrations/[timestamp]_add_citation_verification.sql`

**Files to Modify**:
- `app/actions/analytics.ts`
- `components/dashboard/analytics/QueryDetailView.tsx`
- `components/dashboard/analytics/QueryExplorerTable.tsx`

**Key Tasks**:
1. Create database migration for citation verification
2. Create verification server action
3. Add verify button to citations
4. Implement URL validation
5. Display verification status

## Coordination Notes

### QueryDetailView.tsx Modifications

**P0-006 Changes**:
- Add "Share" button in header (next to Export button)
- Add ShareQueryDialog component
- Button placement: Header section, right side

**P0-008 Changes**:
- Add "Verify" button to each citation card
- Add verification status badge
- Button placement: Citation section, within each citation card

**Implementation Strategy**:
- **No Conflicts**: Different UI sections
- P0-006: Header buttons area
- P0-008: Citation cards area
- Can be implemented in parallel

### Database Migrations

**P0-006 Migration**:
- Creates `shared_query_links` table
- Adds indexes and RLS policies

**P0-008 Migration**:
- Adds `verified`, `verified_at`, `verified_by` columns to `citations` table
- Adds index on `verified` column

**Implementation Strategy**:
- Create both migrations in parallel
- Apply sequentially (order doesn't matter)
- Test both migrations together

### analytics.ts Modifications

**P0-006 Changes**:
- No changes to analytics.ts (uses new sharing.ts file)

**P0-008 Changes**:
- Add `verifyCitation(citationId: string)` function
- Add URL validation logic

**No Conflicts**: Different files (sharing.ts vs analytics.ts)

## Execution Plan

### Day 1: Database & Backend
1. Create both database migrations (1 hour)
2. Apply migrations and test (30 min)
3. Create sharing.ts server actions (2 hours)
4. Create verifyCitation function in analytics.ts (2 hours)
5. Test backend functionality (1 hour)

### Day 2: Frontend Implementation
1. Create public query view page (2 hours)
2. Create ShareQueryDialog component (2 hours)
3. Add share button to QueryDetailView (1 hour)
4. Add verify buttons to citations (2 hours)
5. Add verification status display (1 hour)
6. Test and refine (1 hour)

## Success Criteria

- [ ] Users can generate shareable links for queries
- [ ] Shared links work without authentication
- [ ] Users can verify citations
- [ ] Verification status is displayed
- [ ] Database migrations applied successfully
- [ ] No conflicts with other streams

## Dependencies

- Database access for migrations
- Public route configuration for shared links
- URL validation service for citation verification

## Blockers

None - stream is ready to execute

## Coordination with Other Streams

### With Stream 4 (Reporting)
- P0-005 may also add button to QueryDetailView header
- **Resolution**: Coordinate button placement in header
- **Strategy**: Group all header buttons together (Export, Share, Generate Report)

### With Stream 1 (Export)
- No conflicts - different components

### With Stream 3 (Scheduling)
- No conflicts - completely independent

