-- ============================================================================
-- Migration: Security Hardening Phase 1
-- Date: 2025-11-14
-- Purpose: Fix critical security vulnerabilities identified in security audit
-- ============================================================================
-- Changes:
-- 1. Tighten organization_members INSERT policy (defense-in-depth)
-- 2. Update security definer functions to filter soft deletes
-- ============================================================================

-- ============================================================================
-- Fix #1: Tighten organization_members INSERT Policy
-- ============================================================================
-- Previous policy allowed any authenticated user to insert any org_id
-- New policy: Users can only insert themselves (user_id must match auth.uid())

DROP POLICY IF EXISTS "users_insert_members" ON organization_members;

CREATE POLICY "users_insert_members"
  ON organization_members FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND user_id = auth.uid()  -- Can only insert self
  );

COMMENT ON POLICY "users_insert_members" ON organization_members IS
  'Users can only insert themselves as members. Application logic (invite system) controls org_id.';

-- ============================================================================
-- Fix #2: Update Security Definer Functions to Filter Soft Deletes
-- ============================================================================
-- Current functions don't check deleted_at, allowing soft-deleted members
-- to retain access. This violates the soft delete contract.

-- Fix is_org_member function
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
      AND deleted_at IS NULL  -- ✅ Filter soft deletes
  );
END;
$$;

COMMENT ON FUNCTION is_org_member IS
  'Security definer function to check org membership without RLS recursion. Filters soft-deleted members.';

-- Fix is_org_admin function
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
      AND deleted_at IS NULL  -- ✅ Filter soft deletes
  );
END;
$$;

COMMENT ON FUNCTION is_org_admin IS
  'Security definer function to check admin status without RLS recursion. Filters soft-deleted members.';

-- ============================================================================
-- Verification: Test that policies work correctly
-- ============================================================================
-- The following comments document expected behavior:
--
-- Test 1: User can insert themselves
-- INSERT INTO organization_members (org_id, user_id, role)
-- VALUES ('org-uuid', auth.uid(), 'viewer');
-- Expected: SUCCESS
--
-- Test 2: User cannot insert someone else
-- INSERT INTO organization_members (org_id, user_id, role)
-- VALUES ('org-uuid', 'other-user-uuid', 'viewer');
-- Expected: FAIL (RLS violation)
--
-- Test 3: Soft-deleted member cannot access resources
-- UPDATE organization_members SET deleted_at = NOW() WHERE user_id = 'user-uuid';
-- SELECT is_org_member('org-uuid', 'user-uuid');
-- Expected: FALSE

-- ============================================================================
-- Migration Complete
-- ============================================================================
