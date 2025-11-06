# P0-007: Compare Queries Side-by-Side

**Priority**: P0 - Critical  
**Status**: Not Started  
**Gap ID**: P0-007

## Problem Statement

Users cannot compare responses from different queries side-by-side. This prevents users from analyzing query performance, identifying patterns, and making data-driven decisions about query effectiveness.

## Impact

- **User Impact**: High - Users need to compare query performance
- **Business Impact**: Medium - Reduces analysis capability
- **Frequency**: Medium - Users frequently need to compare queries

## Current State

- Query detail page exists for single queries
- Query explorer shows list of queries
- No comparison functionality
- Users must manually switch between query detail pages

## Desired State

- Users can select multiple queries for comparison
- Side-by-side comparison view
- Compare responses, citations, costs, latency
- Highlight differences and similarities
- Export comparison results

## Solution Approach

1. Add multi-select to query explorer
2. Create comparison view page
3. Display queries side-by-side
4. Compare key metrics
5. Highlight differences

## Implementation Steps

1. **Add Multi-Select to QueryExplorerTable**
   - Add checkbox column
   - Add "Compare" button (enabled when 2+ queries selected)
   - Limit selection to 2-5 queries

2. **Create Comparison Page**
   - Create `app/dashboard/analytics/queries/compare/page.tsx`
   - Accept query IDs as URL params
   - Fetch query details for all selected queries

3. **Create Comparison Component**
   - Create `components/dashboard/analytics/QueryComparisonView.tsx`
   - Display queries in side-by-side layout
   - Compare responses, citations, costs, latency

4. **Add Comparison Metrics**
   - Response length comparison
   - Citation count comparison
   - Cost comparison
   - Latency comparison
   - Citation overlap analysis

5. **Add Export Functionality**
   - Export comparison results
   - CSV, JSON formats

## Files to Create

- `app/dashboard/analytics/queries/compare/page.tsx` - Comparison page
- `components/dashboard/analytics/QueryComparisonView.tsx` - Comparison component

## Files to Modify

- `components/dashboard/analytics/QueryExplorerTable.tsx` - Add multi-select and compare button

## Dependencies

- `getQueryDetails()` function (already exists)

## Acceptance Criteria

- [ ] Users can select 2-5 queries for comparison
- [ ] Comparison view displays queries side-by-side
- [ ] Comparison shows responses, citations, costs, latency
- [ ] Differences are highlighted
- [ ] Comparison can be exported

## Testing Plan

1. Select 2 queries and compare
2. Select 5 queries and compare
3. Verify comparison accuracy
4. Test export functionality

## Effort Estimate

- **Development**: 6-8 hours
- **Testing**: 2 hours
- **Total**: 8-10 hours

## Risk Assessment

- **Low Risk**: Similar to query detail view
- **Potential Issues**: 
  - Layout complexity for 5 queries
  - Performance with many citations

