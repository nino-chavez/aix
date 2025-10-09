-- Remove database trigger for user profile creation
-- Profile creation is now handled in application code (proper separation of concerns)

-- Drop the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Drop the function
DROP FUNCTION IF EXISTS public.create_user_profile();

-- Add comment explaining the change
COMMENT ON TABLE public.user_profiles IS 'User profiles. Created via application code after signup, not database triggers. See app/actions/user-setup.ts';

-- Revoke the grants we added earlier (cleanup)
REVOKE INSERT ON public.user_profiles FROM supabase_auth_admin;
REVOKE USAGE ON SCHEMA public FROM supabase_auth_admin;
