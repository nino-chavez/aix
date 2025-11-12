# Library Advanced Features Implementation Plan

**Status:** Implementation Ready
**Estimated Timeline:** 4-6 weeks
**Priority Order:** Task 13 → Task 16 → Task 15 → Task 14

---

## Task 13: Bulk Operations (Multi-select, Batch Delete/Tag)

**Priority:** HIGH - Immediate productivity gains
**Estimated Effort:** 1 week
**Dependencies:** None

### User Stories

1. As a consultant, I want to select multiple query sets/templates and delete them at once
2. As a consultant, I want to select multiple items and apply tags to all of them
3. As a consultant, I want to select multiple items and export them together
4. As a consultant, I want to select multiple items and move them to a different brand

### Technical Design

#### Database Requirements
**No migrations needed** - Uses existing tables

#### Component Architecture

```
BulkSelectionProvider (Context)
├── useBulkSelection hook
├── BulkSelectionToolbar
│   ├── Select All button
│   ├── Clear Selection button
│   ├── Selected count display
│   └── Bulk actions dropdown
└── SelectableCard (HOC)
    ├── Checkbox overlay
    └── Selection state styling
```

#### Implementation Steps

**Step 1: Selection State Management (2 days)**

Create context provider:
```typescript
// contexts/BulkSelectionContext.tsx
interface BulkSelectionState {
  selectedIds: Set<string>;
  selectItem: (id: string) => void;
  deselectItem: (id: string) => void;
  toggleItem: (id: string) => void;
  selectAll: (ids: string[]) => void;
  clearSelection: () => void;
  isSelected: (id: string) => boolean;
}
```

**Step 2: UI Components (2 days)**

Create components:
- `components/dashboard/BulkSelectionToolbar.tsx` - Toolbar with actions
- `components/dashboard/SelectableCard.tsx` - HOC wrapper for cards
- `components/dashboard/BulkActionsDropdown.tsx` - Actions menu

**Step 3: Bulk Actions Server Actions (2 days)**

```typescript
// app/actions/bulk-operations.ts

export async function bulkDeleteQuerySets(ids: string[])
export async function bulkDeleteTemplates(ids: string[])
export async function bulkTagItems(ids: string[], tags: string[], type: 'query_set' | 'template')
export async function bulkUpdateBrand(ids: string[], brandId: string, type: 'query_set' | 'template')
export async function bulkExport(ids: string[], format: 'csv' | 'json', type: 'query_set' | 'template')
```

**Step 4: Integration into Libraries (1 day)**

Wrap existing content components with BulkSelectionProvider:
- Update QueryLibraryContent
- Update PromptLibraryContent
- Add bulk toolbar above grid/list
- Add checkboxes to cards (show on hover or when any item selected)

**Step 5: Confirmation Dialogs (1 day)**

Create confirmation modals:
- Delete confirmation with count and warning
- Tag editor modal with existing tags
- Brand reassignment confirmation

### User Flow

```
1. User hovers over card → Checkbox appears
2. User clicks checkbox → Card selected (visual highlight)
3. Toolbar appears at top showing "3 items selected"
4. User clicks "Delete" → Confirmation dialog
5. User confirms → Server action deletes all
6. UI updates, selection cleared, toast notification
```

### Acceptance Criteria

- [ ] Can select/deselect individual items
- [ ] Can select all visible items
- [ ] Selection persists through filtering/sorting
- [ ] Bulk delete works with confirmation
- [ ] Bulk tagging works with tag input
- [ ] Bulk brand reassignment works
- [ ] Optimistic UI updates
- [ ] Loading states during bulk operations
- [ ] Error handling for partial failures
- [ ] Toast notifications for success/errors

---

## Task 16: Library Analytics Dashboards

**Priority:** HIGH - Data-driven decision making
**Estimated Effort:** 1.5 weeks
**Dependencies:** None

### User Stories

1. As a consultant, I want to see which templates are most/least used
2. As a consultant, I want to see query set execution trends over time
3. As a consultant, I want to see which clients/brands have the most content
4. As a consultant, I want to identify stale or outdated content

### Technical Design

#### Database Requirements

**New tables:**
```sql
-- Track template usage events
CREATE TABLE prompt_template_usage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  template_id UUID NOT NULL REFERENCES prompt_templates(id) ON DELETE CASCADE,
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  context JSONB -- Optional: store execution context
);

CREATE INDEX idx_template_usage_template ON prompt_template_usage(template_id);
CREATE INDEX idx_template_usage_org_date ON prompt_template_usage(org_id, executed_at DESC);

-- Track query set executions (may already exist)
-- If not, create similar table for query_set_executions
```

#### Component Architecture

```
LibraryAnalytics (page)
├── AnalyticsHeader
│   ├── Date range picker
│   └── Export analytics button
├── AnalyticsSummary (cards)
│   ├── Total items
│   ├── Active items (used in last 30 days)
│   ├── Stale items (not used in 90+ days)
│   └── Growth rate
├── AnalyticsCharts
│   ├── UsageOverTimeChart (line chart)
│   ├── TopItemsChart (bar chart)
│   ├── BrandDistributionChart (pie chart)
│   └── CategoryBreakdownChart (bar chart)
└── AnalyticsTable
    ├── Sortable columns
    ├── Filter by status (active/stale)
    └── Action buttons
```

#### Implementation Steps

**Step 1: Database Migrations (1 day)**

Create tables:
- `20251213000000_create_template_usage_tracking.sql`
- Add RLS policies for org isolation
- Create indexes for performance
- Create aggregate views for common queries

**Step 2: Analytics Service Layer (2 days)**

```typescript
// lib/services/library-analytics-service.ts

export interface LibraryAnalytics {
  summary: {
    totalItems: number;
    activeItems: number;
    staleItems: number;
    growthRate: number;
  };
  usageOverTime: Array<{ date: string; count: number }>;
  topItems: Array<{ id: string; name: string; usageCount: number }>;
  brandDistribution: Array<{ brandId: string; brandName: string; count: number }>;
  categoryBreakdown: Array<{ category: string; count: number }>;
}

export async function getPromptLibraryAnalytics(orgId: string, dateRange: DateRange): Promise<LibraryAnalytics>
export async function getQueryLibraryAnalytics(orgId: string, dateRange: DateRange): Promise<LibraryAnalytics>
export async function trackTemplateUsage(templateId: string, userId: string, context?: any): Promise<void>
```

**Step 3: Server Actions (1 day)**

```typescript
// app/actions/library-analytics.ts

export async function getPromptAnalytics(dateRange?: { from: Date; to: Date })
export async function getQueryAnalytics(dateRange?: { from: Date; to: Date })
export async function exportAnalyticsReport(type: 'prompt' | 'query', format: 'csv' | 'pdf')
```

**Step 4: UI Components (3 days)**

Create analytics components:
- `app/dashboard/analytics/prompts/page.tsx` - Prompt analytics page
- `app/dashboard/analytics/queries/page.tsx` - Query analytics page
- `components/dashboard/analytics/LibraryAnalyticsSummary.tsx` - Summary cards
- `components/dashboard/analytics/UsageOverTimeChart.tsx` - Line chart
- `components/dashboard/analytics/TopItemsChart.tsx` - Bar chart
- `components/dashboard/analytics/BrandDistributionChart.tsx` - Pie chart
- `components/dashboard/analytics/StaleContentTable.tsx` - Table with actions

Use Chart.js or Recharts for visualizations.

**Step 5: Integration Points (1 day)**

Add analytics tracking:
- Track template usage when executing queries
- Track query set usage on execution
- Add "View Analytics" links from library pages
- Add analytics navigation menu item

**Step 6: Export Functionality (1 day)**

Create PDF/CSV reports:
- Summary statistics
- Charts as images
- Detailed tables
- Recommendations for optimization

### User Flow

```
1. User navigates to Dashboard → Analytics → Prompt Library
2. Dashboard loads with default 30-day view
3. User sees summary cards at top (total, active, stale, growth)
4. User sees usage trend chart showing daily usage
5. User sees top 10 most-used templates bar chart
6. User sees brand distribution pie chart
7. User scrolls to stale content table
8. User clicks "Archive" on stale items
9. User changes date range to 90 days
10. Charts and tables update automatically
11. User clicks "Export Report" → PDF downloads
```

### Acceptance Criteria

- [ ] Summary cards show correct counts
- [ ] Charts render properly with data
- [ ] Date range picker updates all visualizations
- [ ] Can drill down into specific items
- [ ] Stale content table allows bulk archiving
- [ ] Export generates PDF/CSV reports
- [ ] Performance: < 2s load time
- [ ] Handles empty data gracefully
- [ ] Responsive design on mobile

---

## Task 15: Query Set Versioning

**Priority:** MEDIUM - Safety and rollback capability
**Estimated Effort:** 1.5 weeks
**Dependencies:** None

### User Stories

1. As a consultant, I want to see the history of changes to a query set
2. As a consultant, I want to restore a previous version of a query set
3. As a consultant, I want to compare two versions side-by-side
4. As a consultant, I want to tag specific versions (e.g., "Production", "Draft")

### Technical Design

#### Database Requirements

**New table:**
```sql
-- Store query set versions
CREATE TABLE query_set_versions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  query_set_id UUID NOT NULL REFERENCES query_sets(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  industry TEXT NOT NULL,
  focus TEXT,
  brand_id UUID REFERENCES brand_definitions(id) ON DELETE SET NULL,
  queries JSONB NOT NULL, -- Snapshot of queries at this version
  tags TEXT[], -- Version tags like 'production', 'draft'
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  change_summary TEXT, -- Optional description of changes
  UNIQUE(query_set_id, version_number)
);

CREATE INDEX idx_query_set_versions_set ON query_set_versions(query_set_id, version_number DESC);
CREATE INDEX idx_query_set_versions_created ON query_set_versions(created_at DESC);

-- Add version tracking to query_sets
ALTER TABLE query_sets ADD COLUMN current_version INT NOT NULL DEFAULT 1;
ALTER TABLE query_sets ADD COLUMN version_count INT NOT NULL DEFAULT 1;
```

**Note:** Prompt templates already have parent_id and version columns, so versioning exists. We need to enhance the UI to expose it.

#### Component Architecture

```
QuerySetVersioning
├── VersionHistory (sidebar)
│   ├── Version timeline list
│   ├── Version tags (production, draft)
│   └── Filter by date/user
├── VersionComparison (modal)
│   ├── Side-by-side diff view
│   ├── Query additions/deletions
│   └── Metadata changes
└── VersionActions
    ├── Create new version
    ├── Restore version
    ├── Tag version
    └── Delete version
```

#### Implementation Steps

**Step 1: Database Schema (1 day)**

Create migrations:
- `20251214000000_create_query_set_versions.sql`
- Add RLS policies
- Create trigger to auto-increment version on changes
- Migrate existing query sets to v1

**Step 2: Versioning Service (2 days)**

```typescript
// lib/services/query-set-versioning-service.ts

export interface QuerySetVersion {
  id: string;
  querySetId: string;
  versionNumber: number;
  name: string;
  queries: SavedQuery[];
  tags: string[];
  createdBy: string;
  createdAt: string;
  changeSummary?: string;
}

export async function createNewVersion(querySetId: string, changeSummary: string): Promise<QuerySetVersion>
export async function getVersionHistory(querySetId: string): Promise<QuerySetVersion[]>
export async function restoreVersion(querySetId: string, versionNumber: number): Promise<void>
export async function compareVersions(querySetId: string, v1: number, v2: number): Promise<VersionDiff>
export async function tagVersion(versionId: string, tags: string[]): Promise<void>
export async function deleteVersion(versionId: string): Promise<void>
```

**Step 3: Server Actions (2 days)**

```typescript
// app/actions/query-set-versioning.ts

export async function getQuerySetWithVersions(querySetId: string)
export async function createQuerySetVersion(querySetId: string, changeSummary: string)
export async function restoreQuerySetVersion(querySetId: string, versionNumber: number)
export async function getVersionComparison(querySetId: string, v1: number, v2: number)
export async function updateVersionTags(versionId: string, tags: string[])
```

**Step 4: UI Components (3 days)**

Create versioning UI:
- `app/dashboard/library/[id]/versions/page.tsx` - Version history page
- `components/dashboard/library/VersionHistory.tsx` - Timeline view
- `components/dashboard/library/VersionComparison.tsx` - Diff modal
- `components/dashboard/library/VersionActions.tsx` - Action buttons
- `components/dashboard/library/CreateVersionDialog.tsx` - Version creation modal

**Step 5: Diff Algorithm (1 day)**

Implement query diff:
- Detect added queries
- Detect removed queries
- Detect modified queries
- Highlight metadata changes
- Use react-diff-viewer or build custom

**Step 6: Integration (1 day)**

Add to query set detail page:
- "Version History" button in header
- Current version indicator
- Auto-versioning on significant changes
- Restore version action

### User Flow

```
1. User opens query set detail page
2. Header shows "Version 3" with history icon
3. User clicks "Version History"
4. Sidebar opens with timeline of all versions
5. User sees v1 (original), v2 (added 5 queries), v3 (current)
6. User clicks "Compare" on v2
7. Modal shows side-by-side diff: 5 queries added, 1 removed
8. User clicks "Restore v2"
9. Confirmation dialog explains this will create v4 as copy of v2
10. User confirms → New version created
11. Toast: "Restored to Version 2 (now Version 4)"
```

### Acceptance Criteria

- [ ] New version created on significant changes
- [ ] Can view version history timeline
- [ ] Can compare any two versions with diff
- [ ] Can restore previous versions
- [ ] Restore creates new version (no data loss)
- [ ] Can tag versions (production, draft, etc.)
- [ ] Version metadata includes user and timestamp
- [ ] Change summaries are captured
- [ ] Works for both query sets and templates
- [ ] RLS enforces org-level isolation

---

## Task 14: Sharing and Collaboration

**Priority:** LOW - Complex, requires permissions system
**Estimated Effort:** 2 weeks
**Dependencies:** User roles and permissions system

### User Stories

1. As a consultant, I want to share a query set with a public link
2. As a consultant, I want to share a template with specific team members
3. As a consultant, I want to control view/edit permissions on shared items
4. As a consultant, I want to see who has accessed my shared content

### Technical Design

#### Database Requirements

**New tables:**
```sql
-- Shared links (public sharing)
CREATE TABLE shared_links (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resource_type TEXT NOT NULL CHECK (resource_type IN ('query_set', 'prompt_template')),
  resource_id UUID NOT NULL,
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  password_hash TEXT, -- Optional password protection
  expires_at TIMESTAMPTZ, -- Optional expiration
  access_count INT NOT NULL DEFAULT 0,
  max_access_count INT, -- Optional access limit
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_accessed_at TIMESTAMPTZ
);

CREATE INDEX idx_shared_links_token ON shared_links(token);
CREATE INDEX idx_shared_links_resource ON shared_links(resource_type, resource_id);

-- Team sharing (internal sharing)
CREATE TABLE resource_permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resource_type TEXT NOT NULL CHECK (resource_type IN ('query_set', 'prompt_template')),
  resource_id UUID NOT NULL,
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  permission TEXT NOT NULL CHECK (permission IN ('view', 'edit', 'admin')),
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(resource_type, resource_id, user_id)
);

CREATE INDEX idx_resource_permissions_user ON resource_permissions(user_id, resource_type);
CREATE INDEX idx_resource_permissions_resource ON resource_permissions(resource_type, resource_id);

-- Access audit log
CREATE TABLE resource_access_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resource_type TEXT NOT NULL,
  resource_id UUID NOT NULL,
  access_type TEXT NOT NULL CHECK (access_type IN ('view', 'edit', 'share', 'export')),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  shared_link_id UUID REFERENCES shared_links(id) ON DELETE SET NULL,
  ip_address INET,
  user_agent TEXT,
  accessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_access_log_resource ON resource_access_log(resource_type, resource_id, accessed_at DESC);
```

#### Component Architecture

```
SharingSystem
├── ShareDialog
│   ├── Public Link tab
│   │   ├── Generate link button
│   │   ├── Copy link button
│   │   ├── Password protection toggle
│   │   ├── Expiration date picker
│   │   └── Access limit input
│   └── Team Sharing tab
│       ├── User search/select
│       ├── Permission dropdown (view/edit)
│       └── Active shares list
├── SharedResourceView (public page)
│   ├── Password prompt (if protected)
│   ├── Read-only view
│   └── "Request Edit Access" button
└── AccessAuditLog
    ├── Activity timeline
    ├── User list with access times
    └── Export log button
```

#### Implementation Steps

**Step 1: Database Schema (1 day)**

Create tables:
- `20251215000000_create_sharing_system.sql`
- Add RLS policies
- Create helper functions for permission checks

**Step 2: Sharing Service (3 days)**

```typescript
// lib/services/sharing-service.ts

export interface ShareLink {
  id: string;
  token: string;
  url: string;
  resourceType: 'query_set' | 'prompt_template';
  resourceId: string;
  hasPassword: boolean;
  expiresAt?: Date;
  accessCount: number;
  maxAccessCount?: number;
}

export async function createShareLink(
  resourceType: string,
  resourceId: string,
  options: ShareLinkOptions
): Promise<ShareLink>

export async function validateShareLink(token: string, password?: string): Promise<boolean>

export async function getSharedResource(token: string, password?: string): Promise<SharedResource>

export async function revokeShareLink(linkId: string): Promise<void>

export async function grantUserPermission(
  resourceType: string,
  resourceId: string,
  userId: string,
  permission: 'view' | 'edit' | 'admin'
): Promise<void>

export async function revokeUserPermission(
  resourceType: string,
  resourceId: string,
  userId: string
): Promise<void>

export async function getResourcePermissions(
  resourceType: string,
  resourceId: string
): Promise<UserPermission[]>

export async function logResourceAccess(
  resourceType: string,
  resourceId: string,
  accessType: string,
  metadata: AccessMetadata
): Promise<void>

export async function getAccessAuditLog(
  resourceType: string,
  resourceId: string,
  limit?: number
): Promise<AccessLog[]>
```

**Step 3: Server Actions (2 days)**

```typescript
// app/actions/sharing.ts

export async function createPublicShareLink(resourceType, resourceId, options)
export async function getShareLinkDetails(token)
export async function accessSharedResource(token, password?)
export async function revokeLink(linkId)
export async function shareWithTeamMember(resourceType, resourceId, userId, permission)
export async function removeTeamMemberAccess(resourceType, resourceId, userId)
export async function getTeamShares(resourceType, resourceId)
export async function getAccessLog(resourceType, resourceId)
```

**Step 4: UI Components (4 days)**

Create sharing UI:
- `components/dashboard/ShareDialog.tsx` - Main sharing modal
- `components/dashboard/PublicLinkTab.tsx` - Public link generation
- `components/dashboard/TeamSharingTab.tsx` - Team member sharing
- `components/dashboard/AccessAuditLog.tsx` - Access log viewer
- `app/shared/[token]/page.tsx` - Public shared resource view
- `components/shared/PasswordPrompt.tsx` - Password entry
- `components/shared/SharedResourceView.tsx` - Read-only view

**Step 5: Permission Middleware (2 days)**

Create permission checking:
- RLS policies for shared resources
- Middleware to check permissions before actions
- Helper hooks: `useCanEdit`, `useCanView`, `useCanShare`
- Permission error boundaries

**Step 6: Integration (1 day)**

Add to library:
- "Share" button on all cards
- "Shared" badge on shared items
- Team member avatars on shared items
- Access count indicator

### User Flow

```
FLOW 1: Public Sharing
1. User clicks "Share" on query set card
2. Share dialog opens with two tabs
3. User clicks "Generate Public Link"
4. System creates unique token
5. User toggles "Password protect"
6. User enters password
7. User sets expiration to 7 days
8. User clicks "Copy Link"
9. Link copied to clipboard
10. User shares link externally
11. Recipient opens link
12. Prompted for password
13. Enters password → Views query set (read-only)

FLOW 2: Team Sharing
1. User clicks "Share" on template
2. Goes to "Team Sharing" tab
3. User searches for team member "John"
4. Selects "John Doe"
5. Sets permission to "Edit"
6. Clicks "Grant Access"
7. John now sees template in his library
8. John can edit template
9. Original user sees John in "Shared with" list
10. Can revoke access anytime

FLOW 3: Access Audit
1. User clicks "Share" on query set
2. Goes to "Activity" tab
3. Sees list of all access events
4. Sees "John Doe viewed 2 hours ago"
5. Sees "Public link accessed 5 times"
6. Clicks "Export Log"
7. CSV downloaded with full audit trail
```

### Acceptance Criteria

- [ ] Can generate public share links
- [ ] Password protection works
- [ ] Expiration dates enforced
- [ ] Access count limits enforced
- [ ] Can share with team members
- [ ] Permissions enforced (view/edit/admin)
- [ ] Can revoke shares
- [ ] Access audit log complete
- [ ] Public view is read-only
- [ ] RLS prevents unauthorized access
- [ ] Performance: token validation < 100ms
- [ ] Email notifications on share (optional)
- [ ] Mobile responsive

---

## Implementation Priority & Timeline

### Sprint 1 (Week 1): Bulk Operations
**Goal:** Immediate productivity boost
- Day 1-2: Selection state management + UI
- Day 3-4: Server actions + integration
- Day 5: Confirmation dialogs + polish

### Sprint 2 (Weeks 2-3): Analytics Dashboard
**Goal:** Data visibility and insights
- Week 2: Database + service layer + server actions
- Week 3: UI components + charts + integration

### Sprint 3 (Weeks 3-4): Query Set Versioning
**Goal:** Safety and rollback capability
- Week 3: Database + versioning service
- Week 4: UI components + diff viewer + integration

### Sprint 4 (Weeks 5-6): Sharing & Collaboration
**Goal:** Team collaboration
- Week 5: Database + sharing service + permissions
- Week 6: UI components + public views + audit logs

## Testing Strategy

### For Each Feature:

**Unit Tests:**
- Service layer functions
- Permission checks
- Validation logic

**Integration Tests:**
- Server actions
- Database operations
- RLS policies

**E2E Tests:**
- Complete user flows
- Permission boundaries
- Error scenarios

**Performance Tests:**
- Bulk operations with 100+ items
- Analytics queries with 1 year of data
- Version history with 50+ versions
- Concurrent share link access

## Success Metrics

**Bulk Operations:**
- 80% of users use bulk features within first week
- Average time saved: 5 minutes per session
- < 2 second response time for bulk actions

**Analytics:**
- 90% of consultants view analytics weekly
- 50% identify and archive stale content
- Data-driven content optimization

**Versioning:**
- Zero data loss incidents
- 30% of users restore versions
- Increased confidence in making changes

**Sharing:**
- 60% of consultants share content
- 40% use password-protected links
- Team collaboration increases by 25%

## Risk Mitigation

**Bulk Operations:**
- Risk: Accidental bulk delete
- Mitigation: Strong confirmation dialogs, undo capability

**Analytics:**
- Risk: Performance issues with large datasets
- Mitigation: Aggregate tables, caching, pagination

**Versioning:**
- Risk: Storage bloat from too many versions
- Mitigation: Auto-prune old versions, compression

**Sharing:**
- Risk: Unauthorized access to shared content
- Mitigation: Strong RLS policies, audit logs, rate limiting

---

## Conclusion

These 4 advanced features will transform the library system from a simple content repository into a collaborative, data-driven platform with enterprise-grade capabilities. The phased approach ensures quick wins (bulk operations) while building toward more complex features (sharing).

**Total Timeline:** 4-6 weeks
**Total Effort:** ~240 hours
**Team Size:** 1-2 developers

All features are designed with the existing architecture in mind and follow established patterns from the first 12 tasks.
