-- ============================================================================
-- Migration: Fix organization_members deleted_at Reference
-- Date: 2025-12-15
-- Purpose: Remove deleted_at check from security definer functions since
--          organization_members table does not have a deleted_at column
-- ============================================================================
-- Issue: The security hardening migration (20251114000000) added deleted_at
--        checks to is_org_member and is_org_admin functions, but
--        organization_members table was never created with a deleted_at column.
--        This causes errors when RLS policies use these functions.
-- ============================================================================

-- Fix is_org_member function - remove deleted_at check
CREATE OR REPLACE FUNCTION is_org_member(check_org_id UUID, check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM organization_members
    WHERE org_id = check_org_id
      AND user_id = check_user_id
      -- Note: organization_members does not have deleted_at column
      -- If soft delete is needed in the future, add the column first
  );
END;
$$;

COMMENT ON FUNCTION is_org_member IS
  'Security definer function to check org membership without RLS recursion.';

-- Fix is_org_admin function - remove deleted_at check
CREATE OR REPLACE FUNCTION is_org_admin(check_org_id UUID, check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM organization_members
    WHERE org_id = check_org_id
      AND user_id = check_user_id
      AND role = 'admin'
      -- Note: organization_members does not have deleted_at column
      -- If soft delete is needed in the future, add the column first
  );
END;
$$;

COMMENT ON FUNCTION is_org_admin IS
  'Security definer function to check admin status without RLS recursion.';

