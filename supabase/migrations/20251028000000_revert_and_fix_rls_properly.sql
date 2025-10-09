-- Revert the RLS disable and implement a PROPER fix
-- The real issue: We need to use security definer functions to break recursion

-- First, re-enable RLS
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies
DROP POLICY IF EXISTS "users_see_org_members" ON organization_members;
DROP POLICY IF EXISTS "users_insert_self_as_member" ON organization_members;
DROP POLICY IF EXISTS "members_update_own_or_admin_updates" ON organization_members;
DROP POLICY IF EXISTS "members_delete_self_or_admin_deletes" ON organization_members;

-- Create a security definer function to check membership without recursion
-- This function runs with elevated privileges and bypasses RLS
CREATE OR REPLACE FUNCTION is_org_member(check_org_id UUID, check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM organization_members
    WHERE org_id = check_org_id
      AND user_id = check_user_id
  );
END;
$$;

-- Create a security definer function to check if user is admin
CREATE OR REPLACE FUNCTION is_org_admin(check_org_id UUID, check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM organization_members
    WHERE org_id = check_org_id
      AND user_id = check_user_id
      AND role = 'admin'
  );
END;
$$;

-- Now create policies that use these functions (no recursion!)

-- SELECT: Users can see members of orgs they belong to
CREATE POLICY "users_see_org_members"
  ON organization_members FOR SELECT
  USING (
    user_id = auth.uid()
    OR is_org_member(org_id, auth.uid())
  );

-- INSERT: Any authenticated user can insert (application controls org_id)
CREATE POLICY "users_insert_members"
  ON organization_members FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- UPDATE: Users can update their own membership, admins can update any
CREATE POLICY "users_update_members"
  ON organization_members FOR UPDATE
  USING (
    user_id = auth.uid()
    OR is_org_admin(org_id, auth.uid())
  );

-- DELETE: Users can delete their own membership, admins can delete any
CREATE POLICY "users_delete_members"
  ON organization_members FOR DELETE
  USING (
    user_id = auth.uid()
    OR is_org_admin(org_id, auth.uid())
  );

-- Add helpful comments
COMMENT ON FUNCTION is_org_member IS
  'Security definer function to check org membership without RLS recursion';

COMMENT ON FUNCTION is_org_admin IS
  'Security definer function to check admin status without RLS recursion';

COMMENT ON POLICY "users_see_org_members" ON organization_members IS
  'Users can see their own membership and members of orgs they belong to';

COMMENT ON POLICY "users_insert_members" ON organization_members IS
  'Any authenticated user can insert (application logic controls security)';

COMMENT ON POLICY "users_update_members" ON organization_members IS
  'Users can update their own membership, admins can update any membership';

COMMENT ON POLICY "users_delete_members" ON organization_members IS
  'Users can leave orgs, admins can remove any member';
