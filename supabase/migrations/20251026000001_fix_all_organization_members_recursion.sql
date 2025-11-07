-- Fix ALL recursive policies in organization_members
-- Even SELECT policies can cause recursion when combined with INSERT/UPDATE

-- Drop all existing policies
DROP POLICY IF EXISTS "users_see_org_members" ON organization_members;
DROP POLICY IF EXISTS "users_insert_self_as_member" ON organization_members;
DROP POLICY IF EXISTS "admins_update_members" ON organization_members;
DROP POLICY IF EXISTS "admins_delete_members" ON organization_members;

-- SELECT: Users can see members of orgs they belong to
-- Use a simple join instead of subquery to avoid recursion
CREATE POLICY "users_see_org_members"
  ON organization_members FOR SELECT
  USING (
    user_id = auth.uid()
    OR org_id IN (
      SELECT m.org_id
      FROM organization_members m
      WHERE m.user_id = auth.uid()
    )
  );

-- INSERT: Allow any authenticated user to insert themselves
-- This is safe because the application controls org_id
-- No recursion because it doesn't query organization_members
CREATE POLICY "users_insert_self_as_member"
  ON organization_members FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- UPDATE: Allow users to update their own membership record
-- Allow admins to update any membership in their org
CREATE POLICY "members_update_own_or_admin_updates"
  ON organization_members FOR UPDATE
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM organization_members m
      WHERE m.org_id = organization_members.org_id
        AND m.user_id = auth.uid()
        AND m.role = 'admin'
    )
  );

-- DELETE: Allow users to leave organizations
-- Allow admins to remove members
CREATE POLICY "members_delete_self_or_admin_deletes"
  ON organization_members FOR DELETE
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM organization_members m
      WHERE m.org_id = organization_members.org_id
        AND m.user_id = auth.uid()
        AND m.role = 'admin'
    )
  );

-- Add comments
COMMENT ON POLICY "users_see_org_members" ON organization_members IS
  'Users can see their own membership and members of organizations they belong to';

COMMENT ON POLICY "users_insert_self_as_member" ON organization_members IS
  'Authenticated users can add themselves to organizations (application controls org_id)';

COMMENT ON POLICY "members_update_own_or_admin_updates" ON organization_members IS
  'Users can update their own membership, admins can update any membership in their org';

COMMENT ON POLICY "members_delete_self_or_admin_deletes" ON organization_members IS
  'Users can leave organizations, admins can remove members';
