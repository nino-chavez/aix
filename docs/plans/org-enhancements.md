# Multi-Client Consultant Workflow Implementation Plan

## Problem Statement

Current system assumes single organization context. Consultants need to work with multiple clients (Microsoft one day, Signet Jewelers the next) using the same AIQ account, with complete data isolation and easy context switching.

## Solution Architecture

Introduce `client_engagements` table as intermediate layer: Organization → Client Engagement → Brands/Queries. Each engagement represents a consultant's work for a specific client.

## Implementation Phases

### Phase 1: Database Schema Changes

**File: `supabase/migrations/[timestamp]_create_client_engagements.sql`**

- Create `client_engagements` table with fields: id, org_id, name, client_domain, industry_category, status, engagement_start_date, engagement_end_date, notes, created_by, timestamps
- Add `client_engagement_id UUID` to `brand_definitions` (nullable for backward compatibility)
- Add `client_engagement_id UUID` to `llm_queries` (nullable)
- Create indexes on org_id, status, and foreign keys
- Add RLS policies for client_engagements table
- Update existing RLS policies for brand_definitions and llm_queries to include engagement context

**File: `supabase/migrations/[timestamp]_migrate_existing_data_to_engagements.sql`**

- Create default "Default Client Engagement" for each existing organization
- Migrate all existing brands to default engagement
- Set client_engagement_id on existing queries (optional, can be NULL initially)

### Phase 2: Backend - Server Actions & Services

**File: `app/actions/client-engagements.ts`** (NEW)

- `getClientEngagements()` - List all engagements for user's org
- `getClientEngagementById(id)` - Get single engagement
- `createClientEngagement(input)` - Create new engagement
- `updateClientEngagement(id, input)` - Update engagement
- `archiveClientEngagement(id)` - Soft delete (set status to 'archived')
- `getCurrentClientEngagement()` - Get from context/localStorage

**File: `lib/auth/get-user-org.ts`** (MODIFY)

- Extend `UserOrgContext` interface to include optional `clientEngagementId`
- Add `getUserClientEngagementContext()` function
- Update `getUserOrgContext()` to optionally include engagement context

**File: `lib/context/ClientEngagementContext.tsx`** (NEW)

- React context for client-side engagement state
- Manages selected engagement in localStorage
- Provides `selectedEngagement`, `engagements`, `setSelectedEngagement`, `refreshEngagements`

**Files to Update for Engagement Filtering:**

- `app/actions/queries.ts` - Filter queries by client_engagement_id
- `app/actions/brands.ts` - Filter brands by client_engagement_id  
- `app/actions/analytics.ts` - Aggregate metrics by engagement
- `app/actions/brand-groups.ts` - Scope groups to engagement
- `lib/services/visibility-score-service.ts` - Calculate per engagement
- `lib/services/brand-mention-service.ts` - Filter by engagement

### Phase 3: Frontend - UI Components

**File: `components/navigation/ClientEngagementSwitcher.tsx`** (NEW)

- Dropdown/combobox component similar to BrandSelector
- Shows list of active client engagements
- Allows quick switching between engagements
- Persists selection in localStorage
- Displays engagement name, industry, status

**File: `app/dashboard/clients/page.tsx`** (NEW)

- Client engagement management page
- List all engagements with status, dates, brand count
- Create new engagement form
- Edit/archive engagement actions
- Quick stats per engagement

**File: `app/dashboard/clients/[id]/page.tsx`** (NEW)

- Individual engagement detail page
- Shows all brands in engagement
- Engagement metadata and notes
- Engagement-specific analytics

**File: `components/navigation/MainNavigation.tsx`** (MODIFY)

- Add ClientEngagementSwitcher to navigation bar
- Position near brand selector or in header

**Files to Update for Engagement Context:**

- `app/dashboard/analytics/page.tsx` - Filter by selected engagement
- `app/dashboard/queries/page.tsx` - Show engagement context
- `app/dashboard/brands/page.tsx` - Filter brands by engagement
- `components/dashboard/queries/EnhancedQueryGenerationContent.tsx` - Include engagement in query creation
- `lib/context/BrandContext.tsx` - Scope brands to selected engagement

### Phase 4: Query Execution Updates

**File: `app/actions/queries.ts`** (MODIFY `executeQuery`)

- Get client_engagement_id from context
- Associate new queries with engagement
- Filter query history by engagement

**File: `app/api/queries/generate/route.ts`** (MODIFY)

- Accept optional client_engagement_id parameter
- Associate generated queries with engagement

### Phase 5: Type Definitions

**File: `types/client-engagement.ts`** (NEW)

- `ClientEngagement` interface matching database schema
- `CreateClientEngagementInput` interface
- `UpdateClientEngagementInput` interface

**File: `types/brands.ts`** (MODIFY)

- Add `client_engagement_id?: string` to Brand interface

### Phase 6: Migration & Data Handling

**Strategy:**

- All new records require client_engagement_id
- Existing records can have NULL (backward compatible)
- Default engagement created automatically for existing orgs
- User can create additional engagements and migrate brands manually

## Testing Checklist

- Create multiple client engagements for same org
- Switch between engagements and verify data isolation
- Create brands/queries in different engagements
- Verify RLS policies prevent cross-engagement access
- Test backward compatibility with NULL engagement_id
- Verify analytics aggregate correctly per engagement

## Rollout Strategy

1. Deploy database migrations (backward compatible)
2. Deploy backend changes
3. Deploy frontend changes
4. Create default engagements for existing orgs
5. Announce feature to users