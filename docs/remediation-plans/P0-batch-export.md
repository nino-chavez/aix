# P0-004: Batch Export from Query List

**Priority**: P0 - Critical  
**Status**: Not Started  
**Gap ID**: P0-004

## Problem Statement

Users cannot export multiple queries at once from the query explorer page. They must export queries individually, which is inefficient for bulk operations. This is especially problematic when users want to export results from a batch execution or a set of related queries.

## Impact

- **User Impact**: High - Users need to export query results in bulk
- **Business Impact**: Medium - Reduces efficiency and user satisfaction
- **Frequency**: Medium - Users frequently need to export multiple queries

## Current State

- Query explorer page exists at `/dashboard/analytics/queries`
- Individual queries can be viewed in detail
- No selection mechanism for multiple queries
- No batch export functionality
- Export service exists but only exports all queries or single query

## Desired State

- Users can select multiple queries from query list
- Users can export selected queries in bulk
- Export includes all selected queries with full details
- Export formats: CSV, JSON, PDF
- Users can select which data to include (responses, citations, metadata)

## Solution Approach

1. Add multi-select functionality to query explorer table
2. Add batch export button
3. Create batch export function
4. Add export options dialog
5. Format and download batch export

## Implementation Steps

1. **Add Multi-Select to QueryExplorerTable**
   - Add checkbox column
   - Add "Select All" functionality
   - Track selected query IDs
   - Show count of selected queries

2. **Create Batch Export Function**
   - Add `exportQueriesBatch(queryIds: string[], format: 'csv' | 'json' | 'pdf')` to `app/actions/analytics.ts`
   - Fetch details for all selected queries
   - Combine data into export format
   - Return formatted data

3. **Add Batch Export UI**
   - Add export button (disabled when no queries selected)
   - Show selected count
   - Add export dialog with format selection
   - Add options for what to include

4. **Implement Export Formats**
   - **CSV**: One row per query, or one row per response
   - **JSON**: Array of query objects with full details
   - **PDF**: Multi-page report with one query per page

5. **Handle Large Exports**
   - Show progress indicator
   - Consider pagination for very large exports
   - Warn users about large file sizes

## Files to Modify

- `components/dashboard/analytics/QueryExplorerTable.tsx` - Add multi-select
- `app/actions/analytics.ts` - Add `exportQueriesBatch` function
- `lib/services/export-service.ts` - Add batch export method (if needed)

## Dependencies

- `getQueryDetails()` function (already exists)
- Export service (already exists)

## Acceptance Criteria

- [ ] Users can select multiple queries from query list
- [ ] "Select All" checkbox works
- [ ] Selected count is displayed
- [ ] Export button is enabled when queries are selected
- [ ] Export dialog allows format selection
- [ ] Batch export includes all selected queries
- [ ] CSV export works for multiple queries
- [ ] JSON export works for multiple queries
- [ ] PDF export works for multiple queries (if implemented)
- [ ] Large exports are handled gracefully

## Testing Plan

1. **Unit Tests**
   - Test multi-select functionality
   - Test batch export function
   - Test export formatting

2. **Integration Tests**
   - Test selecting multiple queries
   - Test batch export from UI
   - Test export file download

3. **Manual Testing**
   - Select 2-3 queries and export
   - Select 10+ queries and export
   - Select all queries and export
   - Test all export formats
   - Verify data completeness

## Effort Estimate

- **Development**: 4-6 hours
- **Testing**: 1-2 hours
- **Total**: 5-8 hours

## Risk Assessment

- **Low Risk**: Similar to single query export
- **Potential Issues**:
  - Large exports may be slow
  - Memory usage for large batches
  - File size limits

## Implementation Notes

- Consider adding export progress indicator
- May want to limit number of queries that can be exported at once
- Consider async export for very large batches
- CSV format may need to flatten structure differently for batch

