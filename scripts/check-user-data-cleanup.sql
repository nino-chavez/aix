-- ============================================================================
-- Check User Data Cleanup for Client Engagements
-- Run this in Supabase SQL Editor for user: abelino.chavez@gmail.com
-- ============================================================================

-- 1. Find the user
DO $$
DECLARE
  v_user_id UUID;
  v_org_id UUID;
  v_org_name TEXT;
  v_brands_without_engagement INTEGER;
  v_queries_without_engagement INTEGER;
  v_old_schema_exists BOOLEAN;
  v_new_schema_exists BOOLEAN;
BEGIN
  -- Get user ID
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = 'abelino.chavez@gmail.com'
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE NOTICE '❌ User not found: abelino.chavez@gmail.com';
    RETURN;
  END IF;

  RAISE NOTICE '✅ Found user: %', v_user_id;

  -- Get user's organization
  SELECT om.org_id, o.name INTO v_org_id, v_org_name
  FROM organization_members om
  JOIN organizations o ON o.id = om.org_id
  WHERE om.user_id = v_user_id
  LIMIT 1;

  IF v_org_id IS NULL THEN
    RAISE NOTICE '⚠️  User is not a member of any organization';
    RETURN;
  END IF;

  RAISE NOTICE '';
  RAISE NOTICE '📊 Organization: % (%)', v_org_name, v_org_id;
  RAISE NOTICE '';

  -- Check if old schema exists (organization_id column)
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'client_engagements'
    AND column_name = 'organization_id'
  ) INTO v_old_schema_exists;

  -- Check if new schema exists (org_id column)
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'client_engagements'
    AND column_name = 'org_id'
  ) INTO v_new_schema_exists;

  RAISE NOTICE '🔍 Schema Check:';
  RAISE NOTICE '   Old schema (organization_id): %', v_old_schema_exists;
  RAISE NOTICE '   New schema (org_id): %', v_new_schema_exists;
  RAISE NOTICE '';

  IF v_old_schema_exists AND NOT v_new_schema_exists THEN
    RAISE NOTICE '⚠️  SCHEMA CONFLICT DETECTED!';
    RAISE NOTICE '   The client_engagements table uses the OLD schema (consultant dashboard).';
    RAISE NOTICE '   The new multi-client workflow requires a different schema.';
    RAISE NOTICE '   ACTION: You may need to rename the old table or create a new one.';
    RAISE NOTICE '';
  ELSIF v_new_schema_exists THEN
    -- Check new engagements
    RAISE NOTICE '✅ Using new schema';
    RAISE NOTICE '';
    RAISE NOTICE '📋 Client Engagements:';
    
    FOR rec IN
      SELECT id, name, status, industry_category, created_at
      FROM client_engagements
      WHERE org_id = v_org_id
      ORDER BY created_at DESC
    LOOP
      RAISE NOTICE '   - % (%) - %', rec.name, rec.status, rec.id;
      IF rec.industry_category IS NOT NULL THEN
        RAISE NOTICE '     Industry: %', rec.industry_category;
      END IF;
    END LOOP;
    
    RAISE NOTICE '';
  ELSE
    RAISE NOTICE '⚠️  client_engagements table does not exist';
    RAISE NOTICE '   Run the migration: 20251222000000_create_client_engagements.sql';
    RAISE NOTICE '';
  END IF;

  -- Check brands
  SELECT COUNT(*) INTO v_brands_without_engagement
  FROM brand_definitions
  WHERE org_id = v_org_id
  AND (client_engagement_id IS NULL OR client_engagement_id = '00000000-0000-0000-0000-000000000000'::uuid);

  RAISE NOTICE '📦 Brands:';
  RAISE NOTICE '   Total: %', (SELECT COUNT(*) FROM brand_definitions WHERE org_id = v_org_id);
  RAISE NOTICE '   With engagement: %', (SELECT COUNT(*) FROM brand_definitions WHERE org_id = v_org_id AND client_engagement_id IS NOT NULL);
  RAISE NOTICE '   Without engagement: %', v_brands_without_engagement;
  RAISE NOTICE '';

  IF v_brands_without_engagement > 0 THEN
    RAISE NOTICE '   Brands needing assignment:';
    FOR rec IN
      SELECT id, brand_name
      FROM brand_definitions
      WHERE org_id = v_org_id
      AND (client_engagement_id IS NULL OR client_engagement_id = '00000000-0000-0000-0000-000000000000'::uuid)
    LOOP
      RAISE NOTICE '     - % (%)', rec.brand_name, rec.id;
    END LOOP;
    RAISE NOTICE '';
  END IF;

  -- Check queries
  SELECT COUNT(*) INTO v_queries_without_engagement
  FROM llm_queries
  WHERE org_id = v_org_id
  AND (client_engagement_id IS NULL OR client_engagement_id = '00000000-0000-0000-0000-000000000000'::uuid);

  RAISE NOTICE '🔍 Queries:';
  RAISE NOTICE '   Total: %', (SELECT COUNT(*) FROM llm_queries WHERE org_id = v_org_id);
  RAISE NOTICE '   With engagement: %', (SELECT COUNT(*) FROM llm_queries WHERE org_id = v_org_id AND client_engagement_id IS NOT NULL);
  RAISE NOTICE '   Without engagement: %', v_queries_without_engagement;
  RAISE NOTICE '';

  -- Summary
  RAISE NOTICE '📋 Summary:';
  IF v_brands_without_engagement = 0 AND v_queries_without_engagement = 0 AND v_new_schema_exists THEN
    RAISE NOTICE '✅ Your data looks good! All brands and queries are properly assigned.';
  ELSE
    IF v_brands_without_engagement > 0 THEN
      RAISE NOTICE '⚠️  ACTION: % brand(s) need engagement assignment', v_brands_without_engagement;
    END IF;
    IF v_queries_without_engagement > 0 THEN
      RAISE NOTICE '⚠️  ACTION: % query/queries need engagement assignment', v_queries_without_engagement;
    END IF;
    IF NOT v_new_schema_exists THEN
      RAISE NOTICE '⚠️  ACTION: Run the client_engagements migration';
    END IF;
  END IF;
  RAISE NOTICE '';
  RAISE NOTICE '💡 Next Steps:';
  RAISE NOTICE '   1. Review engagements at /dashboard/clients';
  RAISE NOTICE '   2. Create specific engagements for each client';
  RAISE NOTICE '   3. Assign brands to appropriate engagements';
  RAISE NOTICE '   4. Use the engagement switcher in the sidebar';
  RAISE NOTICE '';

END $$;

-- 2. Show detailed brand breakdown
SELECT 
  bd.id,
  bd.brand_name,
  bd.client_engagement_id,
  ce.name AS engagement_name,
  bd.is_your_brand,
  bd.is_competitor,
  bd.industry_category
FROM brand_definitions bd
LEFT JOIN client_engagements ce ON ce.id = bd.client_engagement_id
WHERE bd.org_id = (
  SELECT om.org_id
  FROM organization_members om
  JOIN auth.users u ON u.id = om.user_id
  WHERE u.email = 'abelino.chavez@gmail.com'
  LIMIT 1
)
ORDER BY bd.brand_name;

