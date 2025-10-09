-- Temporary fix: Disable RLS on organization_members
-- This will allow us to test if RLS is the issue
-- We'll re-enable with proper policies after testing

-- Drop all existing policies to start fresh
DROP POLICY IF EXISTS "users_see_org_members" ON organization_members;
DROP POLICY IF EXISTS "users_insert_self_as_member" ON organization_members;
DROP POLICY IF EXISTS "members_update_own_or_admin_updates" ON organization_members;
DROP POLICY IF EXISTS "members_delete_self_or_admin_deletes" ON organization_members;

-- Disable RLS entirely (temporary)
-- This removes the recursion issue completely
ALTER TABLE organization_members DISABLE ROW LEVEL SECURITY;

-- Grant permissions to authenticated users
GRANT SELECT, INSERT, UPDATE, DELETE ON organization_members TO authenticated;

COMMENT ON TABLE organization_members IS
  'TEMPORARY: RLS disabled to fix infinite recursion. Will re-enable with proper policies.';
