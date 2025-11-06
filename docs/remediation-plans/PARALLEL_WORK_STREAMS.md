# Parallel Work Streams for Remediation Plans

**Last Updated**: January 2025  
**Purpose**: Organize remediation plans into mutually exclusive work streams for parallel agent execution

## Overview

This document organizes all remediation plans into parallel work streams that can be executed simultaneously by multiple agents without conflicts. Each stream is designed to be:
- **Mutually Exclusive**: No file conflicts between streams
- **Independent**: Minimal dependencies between streams
- **Balanced**: Similar effort distribution across streams

## Work Stream Organization

### Stream 1: Export & Comparison Features
**Agent Assignment**: Agent 1  
**Total Effort**: 12-16 hours  
**Status**: Ready for parallel execution

**Plans in Stream**:
- ✅ **P0-002**: Export Individual Query Results (COMPLETED)
- **P0-004**: Batch Export from Query List (4-6 hours)
- **P0-007**: Compare Queries Side-by-Side (8-10 hours)

**Files Modified**:
- `components/dashboard/analytics/QueryExplorerTable.tsx` (P0-004, P0-007)
- `app/actions/analytics.ts` (P0-004)
- `components/dashboard/analytics/QueryComparisonView.tsx` (P0-007 - new)
- `app/dashboard/analytics/queries/compare/page.tsx` (P0-007 - new)

**Dependencies**:
- P0-004 depends on P0-002 (already completed)
- P0-007 is independent

**Coordination Notes**:
- P0-004 and P0-007 both modify `QueryExplorerTable.tsx`
- **Resolution**: P0-004 adds multi-select, P0-007 adds compare button
- **Strategy**: Implement P0-004 first, then P0-007 can add compare button alongside multi-select
- **Alternative**: Implement both features together in single pass

---

### Stream 2: Sharing & Verification Features
**Agent Assignment**: Agent 2  
**Total Effort**: 12-16 hours  
**Status**: Ready for parallel execution

**Plans in Stream**:
- **P0-006**: Share Query Results via Link (6-8 hours)
- **P0-008**: Citation Verification Workflow (6-8 hours)

**Files Modified**:
- `components/dashboard/analytics/QueryDetailView.tsx` (P0-006, P0-008)
- `app/actions/sharing.ts` (P0-006 - new)
- `app/actions/analytics.ts` (P0-008)
- `app/query/[token]/page.tsx` (P0-006 - new)
- `components/dashboard/analytics/ShareQueryDialog.tsx` (P0-006 - new)
- Database migrations (P0-006, P0-008)

**Dependencies**:
- Both require database migrations
- Both modify `QueryDetailView.tsx`

**Coordination Notes**:
- P0-006 and P0-008 both modify `QueryDetailView.tsx`
- **Resolution**: P0-006 adds "Share" button, P0-008 adds "Verify" button on citations
- **Strategy**: Add both buttons in separate sections of the component
- **File Sections**:
  - P0-006: Header section (share button)
  - P0-008: Citation section (verify buttons)
- **Database Migrations**: Can be created in parallel, applied sequentially

---

### Stream 3: Scheduling & Automation
**Agent Assignment**: Agent 3  
**Total Effort**: 8-12 hours  
**Status**: Ready for parallel execution

**Plans in Stream**:
- **P0-003**: Query Execution Scheduling UI (8-12 hours)

**Files Modified**:
- `app/dashboard/schedules/page.tsx` (new)
- `app/dashboard/schedules/[id]/page.tsx` (new)
- `app/actions/schedules.ts` (new)
- `components/dashboard/schedules/*` (new - multiple components)
- `app/dashboard/layout.tsx` (navigation update)
- `app/dashboard/library/[id]/page.tsx` (add schedule button)
- `app/dashboard/execute/page.tsx` (add schedule button)
- `worker/src/index.ts` (optional - schedule execution handler)

**Dependencies**:
- Database schema exists (`query_schedules` table)
- Integrates with existing batch execution system

**Coordination Notes**:
- Completely independent from other streams
- No file conflicts
- Can be executed in parallel with all other streams

---

### Stream 4: Reporting & Client Presentation
**Agent Assignment**: Agent 4  
**Total Effort**: 12-16 hours  
**Status**: Ready for parallel execution

**Plans in Stream**:
- **P0-005**: Client-Facing Report Generation (12-16 hours)

**Files Modified**:
- `lib/services/report-generation-service.ts` (new)
- `app/actions/reports.ts` (new)
- `components/dashboard/reports/*` (new - multiple components)
- `components/dashboard/analytics/QueryDetailView.tsx` (add "Generate Report" button)
- `app/dashboard/analytics/page.tsx` (add "Generate Report" button)

**Dependencies**:
- PDF generation library (react-pdf, puppeteer, or similar)
- May integrate with P0-006 (sharing) but not required

**Coordination Notes**:
- Modifies `QueryDetailView.tsx` but different feature area (report button vs share button)
- **Resolution**: Add "Generate Report" button alongside export button
- **File Sections**:
  - P0-005: Header section (report button)
  - P0-006 (Stream 2): Header section (share button)
- **Strategy**: Coordinate button placement, or implement sequentially if conflicts arise

---

## Dependency Graph

```
P0-002 (COMPLETED)
  └─> P0-004 (depends on export functionality)

P0-003 (independent)
P0-005 (independent, may coordinate with P0-006)
P0-006 (independent)
P0-007 (independent)
P0-008 (independent)
```

## File Conflict Matrix

| Plan | QueryDetailView.tsx | QueryExplorerTable.tsx | analytics.ts | Other Files |
|------|---------------------|------------------------|--------------|-------------|
| P0-002 | ✅ (export button) | - | ✅ (export function) | - |
| P0-003 | - | - | - | schedules/* |
| P0-004 | - | ⚠️ (multi-select) | ⚠️ (batch export) | - |
| P0-005 | ⚠️ (report button) | - | - | reports/* |
| P0-006 | ⚠️ (share button) | - | - | sharing/* |
| P0-007 | - | ⚠️ (compare button) | - | compare/* |
| P0-008 | ⚠️ (verify buttons) | ⚠️ (status display) | ⚠️ (verify function) | - |

**Legend**:
- ✅ = Completed
- ⚠️ = Potential conflict (coordination needed)
- - = No modification

## Coordination Strategy

### Phase 1: Independent Work (Parallel)
All streams can work in parallel on:
1. **New files** (components, pages, services)
2. **New server actions** (separate files)
3. **Database migrations** (separate files)

### Phase 2: Shared File Coordination
For files modified by multiple streams:

#### QueryDetailView.tsx
- **P0-002**: Export button (COMPLETED - top right)
- **P0-005**: Generate Report button (header section)
- **P0-006**: Share button (header section)
- **P0-008**: Verify buttons (citation section)

**Strategy**: 
- All buttons in header can be grouped together
- P0-008 verify buttons are in citation cards (different section)
- **No conflicts** - different UI sections

#### QueryExplorerTable.tsx
- **P0-004**: Multi-select checkboxes (first column)
- **P0-007**: Compare button (action column)
- **P0-008**: Verification status badge (status column)

**Strategy**:
- P0-004: Add checkbox column first
- P0-007: Add compare button to action column
- P0-008: Add verification badge to status column
- **Coordination**: Implement in sequence or coordinate column placement

#### analytics.ts
- **P0-002**: `exportQueryDetails()` (COMPLETED)
- **P0-004**: `exportQueriesBatch()` (new function)
- **P0-008**: `verifyCitation()` (new function)

**Strategy**:
- All are separate functions
- **No conflicts** - different function names

## Recommended Execution Order

### Option 1: Fully Parallel (Recommended)
All streams execute simultaneously with coordination on shared files:

1. **Week 1**: All streams work on new files and independent components
2. **Week 2**: Coordinate shared file modifications
   - Stream 1: Complete QueryExplorerTable.tsx modifications
   - Stream 2: Complete QueryDetailView.tsx modifications
   - Stream 3: Independent (no conflicts)
   - Stream 4: Coordinate QueryDetailView.tsx button placement

### Option 2: Sequential Shared Files
Execute streams in order to avoid conflicts:

1. **Stream 1**: Complete all QueryExplorerTable.tsx work
2. **Stream 2**: Complete all QueryDetailView.tsx work
3. **Stream 3**: Independent (can run in parallel)
4. **Stream 4**: Coordinate with Stream 2 on QueryDetailView.tsx

## Agent Assignment Guide

### Agent 1: Export & Comparison
**Focus**: Query list and comparison features
**Key Files**: QueryExplorerTable.tsx, QueryComparisonView.tsx
**Skills Needed**: Table components, multi-select, comparison UI

### Agent 2: Sharing & Verification
**Focus**: Sharing and data quality features
**Key Files**: QueryDetailView.tsx, sharing components, database migrations
**Skills Needed**: Public routes, RLS policies, citation verification

### Agent 3: Scheduling & Automation
**Focus**: Automation and scheduling features
**Key Files**: Schedules pages, worker integration
**Skills Needed**: Cron jobs, scheduled tasks, batch processing

### Agent 4: Reporting & Client Presentation
**Focus**: Report generation and client presentation
**Key Files**: Report generation service, PDF templates
**Skills Needed**: PDF generation, report design, template systems

## Conflict Resolution Protocol

### When Conflicts Occur:

1. **Immediate**: Notify other agents working on same file
2. **Coordinate**: Discuss button/feature placement
3. **Merge Strategy**: 
   - Use feature flags if needed
   - Implement in separate commits
   - Coordinate PR reviews
4. **Fallback**: Sequential implementation if conflicts cannot be resolved

### Communication Channels:

- **Daily Standup**: Share progress and identify conflicts early
- **Shared File Notifications**: Alert when starting work on shared files
- **PR Reviews**: Coordinate reviews for shared file changes

## Success Criteria

- [ ] All streams can execute without blocking each other
- [ ] Shared file modifications are coordinated
- [ ] No merge conflicts in shared files
- [ ] All features work together after integration
- [ ] Code quality maintained across all streams

## Progress Tracking

### Stream 1: Export & Comparison
- [ ] P0-004: Batch Export (Not Started)
- [ ] P0-007: Compare Queries (Not Started)

### Stream 2: Sharing & Verification
- [ ] P0-006: Share Query Results (Not Started)
- [ ] P0-008: Citation Verification (Not Started)

### Stream 3: Scheduling & Automation
- [ ] P0-003: Query Scheduling (Not Started)

### Stream 4: Reporting & Client Presentation
- [ ] P0-005: Client Reports (Not Started)

## Notes

- P0-002 is already completed and can be used as reference
- Database migrations should be created early and applied sequentially
- Shared file modifications should be coordinated through PR reviews
- All streams should follow the same code style and patterns established in P0-002

