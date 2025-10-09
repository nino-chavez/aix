-- Migration: Fix Cost Tracking RLS Policies
-- Created: 2025-10-09
-- Purpose: Fix overly permissive RLS policies to enforce user isolation
--
-- SECURITY FIX: The previous policy allowed ANYONE to read ALL cost data
-- This migration implements proper user-scoped access control

-- ============================================================================
-- Drop Overly Permissive Policies
-- ============================================================================

-- Remove policy that allowed public read access to all cost data
DROP POLICY IF EXISTS "Allow public read access to cost_tracking" ON cost_tracking;

-- Remove overly permissive insert policy
DROP POLICY IF EXISTS "Authenticated users can insert cost records" ON cost_tracking;

-- ============================================================================
-- Create Secure User-Scoped Policies
-- ============================================================================

-- Policy 1: Users can only view their own cost records
CREATE POLICY "Users can view their own costs"
  ON cost_tracking
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy 2: Users can only insert costs for themselves
CREATE POLICY "Users can insert their own costs"
  ON cost_tracking
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Policy 3: Service role has full access (for admin operations and server actions)
CREATE POLICY "Service role has full access"
  ON cost_tracking
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- Update Materialized View Grants (if needed)
-- ============================================================================

-- The materialized view doesn't have RLS, but we restrict access at query time
-- Users will only see aggregated data for their own costs through server actions

-- ============================================================================
-- Update Function Grants (if needed)
-- ============================================================================

-- The get_cost_summary function will respect RLS automatically
-- when called by authenticated users (only sees their data)

-- Remove public access to get_cost_summary - only authenticated users should use it
REVOKE EXECUTE ON FUNCTION get_cost_summary(TIMESTAMP WITH TIME ZONE, TIMESTAMP WITH TIME ZONE) FROM anon;

-- Keep authenticated access (will respect RLS)
-- Already granted in previous migration: GRANT EXECUTE ON FUNCTION get_cost_summary(...) TO authenticated;

-- ============================================================================
-- Comments (Documentation)
-- ============================================================================

COMMENT ON POLICY "Users can view their own costs" ON cost_tracking IS
  'Users can only view cost records where they are the owner (user_id = auth.uid())';

COMMENT ON POLICY "Users can insert their own costs" ON cost_tracking IS
  'Users can only create cost records for themselves (enforces user_id = auth.uid())';

COMMENT ON POLICY "Service role has full access" ON cost_tracking IS
  'Service role (server actions with SUPABASE_SERVICE_ROLE_KEY) can access all data for admin operations';

-- ============================================================================
-- Migration Complete
-- ============================================================================
-- Security improvements:
-- ✅ Users can only see their own cost data
-- ✅ Users cannot see other users' costs
-- ✅ Service role can access all data for admin dashboards
-- ✅ Anonymous users have no access to cost data
-- ✅ Removed public access to cost functions
