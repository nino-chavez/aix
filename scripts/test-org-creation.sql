-- Test organization creation to reproduce the recursion issue
-- This simulates what happens during onboarding

-- Setup: Create a test user
DO $$
DECLARE
  v_user_id UUID;
  v_org_id UUID;
BEGIN
  -- Get a real user from the database
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'admin@geoapp.com';

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Test user not found. Run: npm run seed:users';
  END IF;

  -- Clean up any existing test data
  DELETE FROM organization_members WHERE user_id = v_user_id AND org_id IN (SELECT id FROM organizations WHERE slug = 'test-org');
  DELETE FROM organizations WHERE slug = 'test-org';

  RAISE NOTICE 'Starting organization creation test...';
  RAISE NOTICE '';

  -- Step 1: Create organization (as authenticated user would)
  RAISE NOTICE '1. Creating organization...';
  INSERT INTO organizations (name, slug, your_domain)
  VALUES ('Test Org', 'test-org', 'test.com')
  RETURNING id INTO v_org_id;

  RAISE NOTICE '   ✓ Organization created: %', v_org_id;
  RAISE NOTICE '';

  -- Step 2: Add creator as admin (this is where recursion happens)
  RAISE NOTICE '2. Adding user as admin member...';
  RAISE NOTICE '   User ID: %', v_user_id;
  RAISE NOTICE '   Org ID: %', v_org_id;

  -- Set the session to simulate authenticated user
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_id)::text, true);

  -- This INSERT should trigger the recursion if policies are broken
  INSERT INTO organization_members (org_id, user_id, role, invited_by)
  VALUES (v_org_id, v_user_id, 'admin', NULL);

  RAISE NOTICE '   ✓ Member added successfully!';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Test PASSED - No recursion detected!';

EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE '';
  RAISE NOTICE '❌ Test FAILED with error:';
  RAISE NOTICE '   %', SQLERRM;
  RAISE;
END $$;
