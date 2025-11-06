# P0-002: Export Individual Query Results

**Priority**: P0 - Critical  
**Status**: Not Started  
**Gap ID**: P0-002

## Problem Statement

Users cannot export a single query's results (responses + citations) from the query detail page. This prevents users from sharing individual query results with team members or clients, and makes it difficult to analyze query results outside the application.

## Impact

- **User Impact**: Critical - Users can't share individual query results or analyze them externally
- **Business Impact**: High - Reduces platform value and user satisfaction
- **Frequency**: High - Users frequently need to share or analyze query results

## Current State

- Query detail page exists at `/dashboard/analytics/queries/[queryId]`
- Query detail view shows full responses and citations
- Export service exists (`lib/services/export-service.ts`) but only exports query lists, not individual query details
- No export button on query detail page
- `getQueryDetails()` function exists and returns full query data

## Desired State

- Export button visible on query detail page
- Users can export query results in CSV, JSON, and PDF formats
- Exported data includes:
  - Query text and metadata
  - All LLM responses (full text, provider, model, cost, latency, tokens)
  - All citations (URL, domain, title, snippet, position)
  - Summary statistics (total cost, total citations, response count)

## Solution Approach

1. Add export function to `app/actions/analytics.ts` that uses `getQueryDetails()` data
2. Create export service method for single query export
3. Add export button and dialog to `QueryDetailView` component
4. Support CSV, JSON, and PDF formats
5. Format data appropriately for each format

## Implementation Steps

1. **Create Export Function in app/actions/analytics.ts**
   - Add `exportQueryDetails(queryId: string, format: 'csv' | 'json' | 'pdf')` function
   - Use existing `getQueryDetails()` to fetch data
   - Format data based on export format
   - Return formatted data with filename

2. **Add Export Method to ExportService (if needed)**
   - Check if existing methods can handle single query export
   - Add method if needed: `exportSingleQuery(queryData, format)`

3. **Update QueryDetailView Component**
   - Add export button in header section
   - Create export dialog/modal for format selection
   - Handle export action and file download
   - Show loading state during export

4. **Implement Export Formats**
   - **CSV**: Flatten data structure, one row per response with citations
   - **JSON**: Pretty-printed JSON with full nested structure
   - **PDF**: Formatted PDF report (may require PDF library)

5. **Testing**
   - Test export for queries with multiple responses
   - Test export for queries with many citations
   - Test all three export formats
   - Verify data completeness

## Files to Modify

- `app/actions/analytics.ts` - Add `exportQueryDetails` function
- `components/dashboard/analytics/QueryDetailView.tsx` - Add export UI
- `lib/services/export-service.ts` - Add single query export method (if needed)

## Dependencies

- None - All required data and services exist

## Acceptance Criteria

- [ ] Export button visible on query detail page
- [ ] Export dialog allows format selection (CSV, JSON, PDF)
- [ ] CSV export includes all query data in flat format
- [ ] JSON export includes full nested structure
- [ ] PDF export creates formatted report (if implemented)
- [ ] Exported files download successfully
- [ ] Exported data is complete and accurate
- [ ] Export works for queries with 0, 1, or multiple responses
- [ ] Export works for queries with 0, 1, or many citations

## Testing Plan

1. **Unit Tests**
   - Test export function with various query data structures
   - Test CSV formatting
   - Test JSON formatting

2. **Integration Tests**
   - Test export from query detail page
   - Test file download functionality
   - Test all export formats

3. **Manual Testing**
   - Export query with single response
   - Export query with multiple responses
   - Export query with many citations
   - Export query with no citations
   - Verify data accuracy in exported files

## Effort Estimate

- **Development**: 4-6 hours
- **Testing**: 1-2 hours
- **Total**: 5-8 hours

## Risk Assessment

- **Low Risk**: Export service already exists, just needs extension
- **Potential Issues**: 
  - PDF generation may require additional library
  - Large queries with many citations may create large files
  - CSV flattening may lose some structure

## Implementation Notes

- Start with CSV and JSON (simpler)
- PDF can be added later if needed
- Consider file size limits for large queries
- May want to add progress indicator for large exports

