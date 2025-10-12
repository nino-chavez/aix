-- Fix RLS policies for query_sets to include WITH CHECK clause
-- This allows INSERT operations to succeed

-- Drop existing policies
DROP POLICY IF EXISTS "users_manage_org_query_sets" ON query_sets;

-- Recreate with proper WITH CHECK clause for INSERTs
CREATE POLICY "users_manage_org_query_sets"
  ON query_sets FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Also fix saved_queries policy
DROP POLICY IF EXISTS "users_manage_org_saved_queries" ON saved_queries;

CREATE POLICY "users_manage_org_saved_queries"
  ON saved_queries FOR ALL
  USING (
    query_set_id IN (
      SELECT id FROM query_sets
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    query_set_id IN (
      SELECT id FROM query_sets
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- Fix query_set_tags policy
DROP POLICY IF EXISTS "users_manage_org_query_set_tags" ON query_set_tags;

CREATE POLICY "users_manage_org_query_set_tags"
  ON query_set_tags FOR ALL
  USING (
    query_set_id IN (
      SELECT id FROM query_sets
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    query_set_id IN (
      SELECT id FROM query_sets
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

COMMENT ON POLICY "users_manage_org_query_sets" ON query_sets IS 'Users can manage query sets in their organization with WITH CHECK for inserts';
