# P0-008: Citation Verification Workflow

**Priority**: P0 - Critical  
**Status**: Not Started  
**Gap ID**: P0-008

## Problem Statement

Citations are displayed but there is no way to verify their accuracy. Users cannot check if citation URLs are valid, if the content matches, or mark citations as verified. This reduces trust in the data and prevents quality assurance workflows.

## Impact

- **User Impact**: High - Users need to verify citation accuracy
- **Business Impact**: Medium - Reduces data quality and trust
- **Frequency**: High - Users frequently need to verify citations

## Current State

- Citations are displayed with URL, domain, title, snippet
- No verification functionality
- No way to mark citations as verified
- No way to check URL validity

## Desired State

- Users can click citation to verify
- System checks URL validity
- Users can mark citations as verified
- Verification status is tracked
- Verified citations are highlighted

## Solution Approach

1. Add verification button to citations
2. Create verification workflow
3. Check URL validity
4. Store verification status
5. Display verification status

## Implementation Steps

1. **Add Verification Status to Database**
   - Add `verified` boolean to `citations` table (or create `citation_verifications` table)
   - Add `verified_at` timestamp
   - Add `verified_by` user ID

2. **Create Verification Server Action**
   - Add `verifyCitation(citationId)` to `app/actions/analytics.ts`
   - Check URL validity (fetch URL, check status code)
   - Update verification status
   - Return verification result

3. **Add Verification UI**
   - Add "Verify" button to citation display
   - Show verification status (verified/unverified)
   - Show verification date and user
   - Add loading state during verification

4. **Add URL Validation**
   - Check URL is accessible
   - Check status code (200 OK)
   - Handle errors gracefully

5. **Display Verification Status**
   - Highlight verified citations
   - Show verification badge
   - Filter by verification status

## Files to Create

- `supabase/migrations/[timestamp]_add_citation_verification.sql` - Database migration

## Files to Modify

- `app/actions/analytics.ts` - Add `verifyCitation` function
- `components/dashboard/analytics/QueryDetailView.tsx` - Add verification UI
- `components/dashboard/analytics/QueryExplorerTable.tsx` - Show verification status

## Database Schema

```sql
ALTER TABLE citations ADD COLUMN verified BOOLEAN DEFAULT false;
ALTER TABLE citations ADD COLUMN verified_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE citations ADD COLUMN verified_by UUID REFERENCES auth.users(id);
CREATE INDEX idx_citations_verified ON citations(verified);
```

## Dependencies

- Database migration
- URL validation service

## Acceptance Criteria

- [ ] Users can verify citations
- [ ] System checks URL validity
- [ ] Verification status is stored
- [ ] Verified citations are highlighted
- [ ] Users can filter by verification status

## Testing Plan

1. Verify valid citation
2. Verify invalid citation
3. Verify inaccessible URL
4. Test verification status display
5. Test filtering by verification status

## Effort Estimate

- **Development**: 4-6 hours
- **Testing**: 2 hours
- **Total**: 6-8 hours

## Risk Assessment

- **Low Risk**: Straightforward implementation
- **Potential Issues**:
  - URL validation may be slow
  - Some URLs may require authentication
  - Rate limiting for URL checks

