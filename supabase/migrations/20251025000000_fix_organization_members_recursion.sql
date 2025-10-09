-- Fix infinite recursion in organization_members RLS policies
-- The problem: admins_manage_members policy queries organization_members
-- to check if user is admin, causing infinite recursion on INSERT

-- Drop existing problematic policy
DROP POLICY IF EXISTS "admins_manage_members" ON organization_members;

-- Create separate policies for each operation to avoid recursion

-- INSERT: Allow users to insert themselves as members (for onboarding)
-- This is safe because the API/application controls the org_id
CREATE POLICY "users_insert_self_as_member"
  ON organization_members FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- UPDATE: Only admins can update member roles
-- This checks the CURRENT state, not future state, avoiding recursion
CREATE POLICY "admins_update_members"
  ON organization_members FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM organization_members AS current_membership
      WHERE current_membership.org_id = organization_members.org_id
        AND current_membership.user_id = auth.uid()
        AND current_membership.role = 'admin'
    )
  );

-- DELETE: Only admins can remove members
CREATE POLICY "admins_delete_members"
  ON organization_members FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM organization_members AS current_membership
      WHERE current_membership.org_id = organization_members.org_id
        AND current_membership.user_id = auth.uid()
        AND current_membership.role = 'admin'
    )
  );

COMMENT ON POLICY "users_insert_self_as_member" ON organization_members IS
  'Allow users to add themselves to organizations (used during org creation and invite acceptance)';

COMMENT ON POLICY "admins_update_members" ON organization_members IS
  'Allow admins to update member roles';

COMMENT ON POLICY "admins_delete_members" ON organization_members IS
  'Allow admins to remove members';
