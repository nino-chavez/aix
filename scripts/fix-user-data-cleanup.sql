-- ============================================================================
-- Fix User Data Cleanup for Client Engagements
-- Run this AFTER checking with check-user-data-cleanup.sql
-- For user: abelino.chavez@gmail.com
-- ============================================================================

-- This script will:
-- 1. Ensure default engagement exists
-- 2. Assign brands without engagement to default
-- 3. Assign queries without engagement based on brand_id or default

DO $$
DECLARE
  v_user_id UUID;
  v_org_id UUID;
  v_default_engagement_id UUID;
  v_brands_updated INTEGER;
  v_queries_updated INTEGER;
BEGIN
  -- Get user and org
  SELECT u.id, om.org_id INTO v_user_id, v_org_id
  FROM auth.users u
  JOIN organization_members om ON om.user_id = u.id
  WHERE u.email = 'abelino.chavez@gmail.com'
  LIMIT 1;

  IF v_org_id IS NULL THEN
    RAISE NOTICE '❌ User or organization not found';
    RETURN;
  END IF;

  RAISE NOTICE 'Working with organization: %', v_org_id;

  -- 1. Ensure default engagement exists
  INSERT INTO client_engagements (
    org_id,
    name,
    status,
    created_at,
    updated_at
  )
  SELECT 
    v_org_id,
    'Default Client Engagement',
    'active',
    NOW(),
    NOW()
  WHERE NOT EXISTS (
    SELECT 1 FROM client_engagements
    WHERE org_id = v_org_id
    AND name = 'Default Client Engagement'
  )
  RETURNING id INTO v_default_engagement_id;

  IF v_default_engagement_id IS NULL THEN
    SELECT id INTO v_default_engagement_id
    FROM client_engagements
    WHERE org_id = v_org_id
    AND name = 'Default Client Engagement'
    LIMIT 1;
  END IF;

  RAISE NOTICE '✅ Default engagement: %', v_default_engagement_id;

  -- 2. Assign brands without engagement to default
  UPDATE brand_definitions
  SET client_engagement_id = v_default_engagement_id
  WHERE org_id = v_org_id
  AND (client_engagement_id IS NULL OR client_engagement_id = '00000000-0000-0000-0000-000000000000'::uuid);

  GET DIAGNOSTICS v_brands_updated = ROW_COUNT;
  RAISE NOTICE '✅ Updated % brand(s) to default engagement', v_brands_updated;

  -- 3. Assign queries based on brand_id
  UPDATE llm_queries lq
  SET client_engagement_id = (
    SELECT bd.client_engagement_id
    FROM brand_definitions bd
    WHERE bd.id = lq.brand_id
    AND bd.client_engagement_id IS NOT NULL
    LIMIT 1
  )
  WHERE lq.org_id = v_org_id
  AND lq.client_engagement_id IS NULL
  AND lq.brand_id IS NOT NULL;

  GET DIAGNOSTICS v_queries_updated = ROW_COUNT;
  RAISE NOTICE '✅ Updated % query/queries via brand_id', v_queries_updated;

  -- 4. Assign remaining queries to default
  UPDATE llm_queries
  SET client_engagement_id = v_default_engagement_id
  WHERE org_id = v_org_id
  AND client_engagement_id IS NULL;

  GET DIAGNOSTICS v_queries_updated = ROW_COUNT;
  RAISE NOTICE '✅ Updated % query/queries to default engagement', v_queries_updated;

  RAISE NOTICE '';
  RAISE NOTICE '✅ Cleanup complete!';
  RAISE NOTICE '';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '  1. Go to /dashboard/clients to see your engagements';
  RAISE NOTICE '  2. Create specific engagements for each client (e.g., "Microsoft", "Signet Jewelers")';
  RAISE NOTICE '  3. Move brands from "Default Client Engagement" to the appropriate client engagement';
  RAISE NOTICE '  4. Use the engagement switcher in the sidebar to switch between clients';
  RAISE NOTICE '';

END $$;

