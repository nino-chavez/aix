-- Fix user_profiles INSERT permissions
-- After removing the database trigger, we need to allow application code to insert profiles
-- This enables both the auth callback handler and Supabase dashboard user creation

-- Grant INSERT permission to service role (used by application code)
-- This allows the enhanced service role client to create profiles
GRANT INSERT ON public.user_profiles TO service_role;

-- Add RLS policy to allow authenticated users to create their own profile
-- This is needed when users first sign up via the application
CREATE POLICY "users_insert_own_profile"
  ON user_profiles FOR INSERT
  WITH CHECK (id = auth.uid());

-- Add comment explaining the policy
COMMENT ON POLICY "users_insert_own_profile" ON user_profiles IS
  'Allow users to create their own profile (used by auth callback after signup)';
