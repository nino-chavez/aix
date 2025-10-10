-- Fix organizations INSERT policy to work with authenticated requests
-- The issue: TO authenticated might not work correctly with all auth contexts

-- Drop existing policy
DROP POLICY IF EXISTS "authenticated_users_create_orgs" ON organizations;

-- Create new policy that checks auth.uid() instead
CREATE POLICY "authenticated_users_create_orgs"
  ON organizations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

COMMENT ON POLICY "authenticated_users_create_orgs" ON organizations IS
  'Allow authenticated users (checked via auth.uid()) to create organizations during onboarding';
