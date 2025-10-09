-- ============================================================================
-- Seed Demo and Admin Users
-- ============================================================================
-- Purpose: Create test users for local development
--
-- Users created:
-- 1. Admin User: admin@geoapp.com / password123
-- 2. Demo User: demo@geoapp.com / password123
--
-- Both users are auto-confirmed and have profiles + org memberships
-- ============================================================================

-- NOTE: This script requires service_role access to insert into auth.users
-- Run with: psql <connection-string> -f scripts/seed-users.sql
-- Or use the npm script: npm run seed:users

-- ============================================================================
-- Helper Function: Create User with Profile and Org Membership
-- ============================================================================

CREATE OR REPLACE FUNCTION seed_user(
  p_email TEXT,
  p_password TEXT,
  p_full_name TEXT,
  p_role TEXT DEFAULT 'admin'
)
RETURNS UUID AS $$
DECLARE
  v_user_id UUID;
  v_encrypted_password TEXT;
BEGIN
  -- Check if user already exists
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = p_email
  LIMIT 1;

  IF v_user_id IS NOT NULL THEN
    -- User exists, update password
    v_encrypted_password := crypt(p_password, gen_salt('bf'));

    UPDATE auth.users
    SET
      encrypted_password = v_encrypted_password,
      raw_user_meta_data = jsonb_build_object('full_name', p_full_name),
      updated_at = NOW()
    WHERE id = v_user_id;

    RAISE NOTICE 'Updated existing user: %', p_email;
  ELSE
    -- Create new user
    v_user_id := gen_random_uuid();
    v_encrypted_password := crypt(p_password, gen_salt('bf'));

    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change,
      aud,
      role
    ) VALUES (
      v_user_id,
      '00000000-0000-0000-0000-000000000000',
      p_email,
      v_encrypted_password,
      NOW(), -- Auto-confirm
      '{"provider": "email", "providers": ["email"]}'::jsonb,
      jsonb_build_object('full_name', p_full_name),
      NOW(),
      NOW(),
      '',
      '',
      '',
      '',
      'authenticated',
      'authenticated'
    );

    RAISE NOTICE 'Created new user: %', p_email;
  END IF;

  -- Create user profile (trigger will handle this, but ensure it exists)
  INSERT INTO public.user_profiles (
    id,
    full_name,
    default_org_id
  ) VALUES (
    v_user_id,
    p_full_name,
    '00000000-0000-0000-0000-000000000001' -- Default organization
  )
  ON CONFLICT (id) DO UPDATE
  SET
    full_name = EXCLUDED.full_name,
    default_org_id = EXCLUDED.default_org_id;

  -- Add to default organization with specified role
  INSERT INTO public.organization_members (
    org_id,
    user_id,
    role,
    joined_at
  ) VALUES (
    '00000000-0000-0000-0000-000000000001',
    v_user_id,
    p_role,
    NOW()
  )
  ON CONFLICT (org_id, user_id) DO UPDATE
  SET role = EXCLUDED.role;

  -- Create identity record
  INSERT INTO auth.identities (
    id,
    user_id,
    provider_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) VALUES (
    v_user_id,
    v_user_id,
    v_user_id::text,
    jsonb_build_object(
      'sub', v_user_id::text,
      'email', p_email
    ),
    'email',
    NOW(),
    NOW(),
    NOW()
  )
  ON CONFLICT (provider_id, provider) DO NOTHING;

  RAISE NOTICE 'User ready: % (%) with role: %', p_email, v_user_id, p_role;

  RETURN v_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- Create Users
-- ============================================================================

DO $$
DECLARE
  v_admin_id UUID;
  v_demo_id UUID;
BEGIN
  RAISE NOTICE 'Creating seed users...';

  -- Create admin user
  v_admin_id := seed_user(
    'admin@geoapp.com',
    'password123',
    'Admin User',
    'admin'
  );

  -- Create demo user
  v_demo_id := seed_user(
    'demo@geoapp.com',
    'password123',
    'Demo User',
    'editor'
  );

  RAISE NOTICE 'Seed users created successfully!';
  RAISE NOTICE '';
  RAISE NOTICE '=================================================';
  RAISE NOTICE 'Admin User: admin@geoapp.com / password123';
  RAISE NOTICE 'Demo User:  demo@geoapp.com / password123';
  RAISE NOTICE '=================================================';
END $$;

-- Clean up helper function
DROP FUNCTION IF EXISTS seed_user(TEXT, TEXT, TEXT, TEXT);
