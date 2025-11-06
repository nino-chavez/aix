# Stream 1: Export & Comparison Features

**Agent Assignment**: Agent 1  
**Total Effort**: 12-16 hours  
**Status**: Ready for execution

## Overview

This stream focuses on export and comparison features for query results. All work is isolated to query list and comparison components.

## Plans in This Stream

### P0-004: Batch Export from Query List
**Status**: Not Started  
**Effort**: 4-6 hours  
**Dependencies**: P0-002 (completed)

**Files to Modify**:
- `components/dashboard/analytics/QueryExplorerTable.tsx`
- `app/actions/analytics.ts`

**Key Tasks**:
1. Add multi-select checkboxes to QueryExplorerTable
2. Add batch export function to analytics.ts
3. Add export dialog with format selection
4. Implement batch export logic

### P0-007: Compare Queries Side-by-Side
**Status**: Not Started  
**Effort**: 8-10 hours  
**Dependencies**: None

**Files to Create**:
- `app/dashboard/analytics/queries/compare/page.tsx`
- `components/dashboard/analytics/QueryComparisonView.tsx`

**Files to Modify**:
- `components/dashboard/analytics/QueryExplorerTable.tsx`

**Key Tasks**:
1. Add compare button to QueryExplorerTable
2. Create comparison page
3. Create comparison view component
4. Implement side-by-side comparison logic

## Coordination Notes

### QueryExplorerTable.tsx Modifications

**P0-004 Changes**:
- Add checkbox column (first column)
- Add "Select All" checkbox in header
- Add selected count display
- Add batch export button (enabled when 2+ selected)

**P0-007 Changes**:
- Add "Compare" button in action column
- Enable when 2-5 queries selected
- Link to comparison page

**Implementation Strategy**:
1. Implement P0-004 first (multi-select)
2. Then add P0-007 compare button alongside export button
3. Both features can share the same selection state

### analytics.ts Modifications

**P0-004 Changes**:
- Add `exportQueriesBatch(queryIds: string[], format: 'csv' | 'json' | 'pdf')` function
- Reuse `getQueryDetails()` for each query
- Combine results into export format

**No Conflicts**: Separate function from P0-002's `exportQueryDetails()`

## Execution Plan

### Day 1: P0-004 Batch Export
1. Add multi-select to QueryExplorerTable (2 hours)
2. Create batch export function (1 hour)
3. Add export dialog and UI (1 hour)
4. Test and refine (1 hour)

### Day 2: P0-007 Compare Queries
1. Create comparison page and route (2 hours)
2. Create QueryComparisonView component (3 hours)
3. Add compare button to QueryExplorerTable (1 hour)
4. Implement comparison logic (2 hours)
5. Test and refine (1 hour)

## Success Criteria

- [ ] Users can select multiple queries
- [ ] Users can export selected queries in batch
- [ ] Users can compare 2-5 queries side-by-side
- [ ] All export formats work (CSV, JSON)
- [ ] Comparison view shows all query details
- [ ] No conflicts with other streams

## Dependencies

- P0-002 (Export Individual Query Results) - COMPLETED
- Can reference P0-002 implementation for export patterns

## Blockers

None - stream is ready to execute

