# P0-006: Share Query Results via Link

**Priority**: P0 - Critical  
**Status**: Not Started  
**Gap ID**: P0-006

## Problem Statement

Users cannot share individual query results with team members or clients via a shareable link. They must export and send files, or grant full access to the platform. This creates friction in collaboration and client communication.

## Impact

- **User Impact**: High - Users can't easily share results with team/clients
- **Business Impact**: Medium - Reduces collaboration and client communication
- **Frequency**: High - Users frequently need to share results

## Current State

- Query detail page exists
- No sharing functionality
- No public/read-only link generation
- No link-based access control
- Dashboard sharing exists for custom dashboards but not for query results

## Desired State

- Users can generate shareable link for query detail page
- Links provide read-only access to query results
- Links can be password-protected (optional)
- Links can have expiration dates
- Users can revoke shared links
- Users can see who has accessed shared links (optional)
- Shared links work without authentication

## Solution Approach

1. Create shareable link system for query results
2. Add sharing UI to query detail page
3. Create public query view page
4. Add link management (revoke, expiration)
5. Add access tracking (optional)

## Implementation Steps

1. **Create Shareable Link System**
   - Add `shared_query_links` table (or use existing sharing system)
   - Generate unique tokens for shared links
   - Store link metadata (query ID, created by, expiration, password)
   - Add RLS policies for public access

2. **Create Server Actions**
   - Add `app/actions/sharing.ts`
   - Functions: `createShareableLink`, `revokeShareableLink`, `getSharedQuery`, `validateShareToken`
   - Handle link creation, validation, and access

3. **Create Public Query View Page**
   - Create `app/query/[token]/page.tsx` - Public route for shared queries
   - Display query results in read-only mode
   - Handle password protection if enabled
   - Handle expired links

4. **Add Sharing UI to QueryDetailView**
   - Add "Share" button
   - Create share dialog
   - Allow setting expiration date
   - Allow setting password (optional)
   - Generate and display shareable link
   - Allow copying link to clipboard

5. **Add Link Management**
   - Show active shared links for query
   - Allow revoking links
   - Show link expiration status
   - Show access count (optional)

6. **Add Access Tracking** (Optional)
   - Track link accesses
   - Show access history
   - Show access count

## Files to Create

- `app/query/[token]/page.tsx` - Public query view page
- `app/actions/sharing.ts` - Sharing server actions
- `components/dashboard/analytics/ShareQueryDialog.tsx` - Share dialog component
- `supabase/migrations/[timestamp]_create_shared_query_links.sql` - Database migration

## Files to Modify

- `components/dashboard/analytics/QueryDetailView.tsx` - Add share button and dialog
- `app/dashboard/analytics/queries/[queryId]/page.tsx` - Add sharing functionality

## Database Schema

```sql
CREATE TABLE shared_query_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_id UUID NOT NULL REFERENCES llm_queries(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  password_hash TEXT, -- Optional password protection
  expires_at TIMESTAMP WITH TIME ZONE,
  access_count INTEGER DEFAULT 0,
  last_accessed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_shared_query_links_token ON shared_query_links(token);
CREATE INDEX idx_shared_query_links_query_id ON shared_query_links(query_id);
```

## Dependencies

- Database migration for shared_query_links table
- Token generation system
- Password hashing (if implementing password protection)

## Acceptance Criteria

- [ ] Users can generate shareable link for query results
- [ ] Shareable links provide read-only access
- [ ] Links work without authentication
- [ ] Users can set link expiration date
- [ ] Users can set password protection (optional)
- [ ] Users can revoke shared links
- [ ] Expired links show appropriate message
- [ ] Password-protected links require password
- [ ] Shared query view shows all query details
- [ ] Shared query view is read-only (no edit/export buttons)

## Testing Plan

1. **Unit Tests**
   - Test link generation
   - Test link validation
   - Test password protection
   - Test expiration handling

2. **Integration Tests**
   - Test link creation from UI
   - Test accessing shared link
   - Test link revocation
   - Test expiration

3. **Manual Testing**
   - Create shareable link
   - Access link in incognito window
   - Test password protection
   - Test link expiration
   - Test link revocation
   - Verify read-only access

## Effort Estimate

- **Development**: 6-8 hours
- **Testing**: 2-3 hours
- **Total**: 8-11 hours

## Risk Assessment

- **Low-Medium Risk**: Similar to dashboard sharing
- **Potential Issues**:
  - Security concerns with public access
  - Token generation and uniqueness
  - Password protection adds complexity
  - Need to handle expired/revoked links gracefully

## Implementation Notes

- Use secure random token generation
- Consider token length and uniqueness
- May want to add rate limiting for public access
- Consider adding access logging for security
- Password protection is optional but recommended for sensitive data
- May want to add "Copy Link" button for easy sharing

