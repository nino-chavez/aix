/**
 * Fix library version history function
 * Adds SECURITY DEFINER and organization_id filtering for proper RLS handling
 */

-- Update function to include SECURITY DEFINER and organization filtering
CREATE OR REPLACE FUNCTION get_library_item_version_history(
  p_item_type TEXT,
  p_item_id UUID,
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  version_id UUID,
  version_number INTEGER,
  is_current BOOLEAN,
  name TEXT,
  change_summary TEXT,
  changed_by UUID,
  change_type TEXT,
  created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    id,
    version_number,
    is_current,
    name,
    change_summary,
    changed_by,
    change_type,
    created_at
  FROM library_item_versions
  WHERE item_type = p_item_type AND item_id = p_item_id
    AND organization_id IN (
      SELECT organization_id FROM user_organizations
      WHERE user_id = auth.uid()
    )
  ORDER BY version_number DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_library_item_version_history IS 'Retrieves version history for a library item with proper RLS and organization filtering';

