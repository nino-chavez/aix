-- Fix organizations table INSERT policy
-- Allow authenticated users to create new organizations during onboarding

-- Add INSERT policy for authenticated users
CREATE POLICY "authenticated_users_create_orgs"
  ON organizations FOR INSERT
  TO authenticated
  WITH CHECK (true);

COMMENT ON POLICY "authenticated_users_create_orgs" ON organizations IS
  'Allow authenticated users to create organizations during onboarding';
