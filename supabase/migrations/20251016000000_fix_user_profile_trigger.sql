-- Fix user profile creation trigger
-- The trigger function needs SECURITY DEFINER to run with the permissions
-- of the function creator (postgres) rather than the auth admin user

-- Drop existing trigger and function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.create_user_profile();

-- Recreate function with proper permissions
CREATE OR REPLACE FUNCTION public.create_user_profile()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$;

-- Recreate trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.create_user_profile();

-- Grant necessary permissions to supabase_auth_admin for future-proofing
GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT INSERT ON public.user_profiles TO supabase_auth_admin;

COMMENT ON FUNCTION public.create_user_profile() IS 'Automatically create user profile when new auth user is created. Uses SECURITY DEFINER to execute with proper permissions.';
