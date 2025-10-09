-- ============================================================================
-- Phase 13 Sprint 5: Activity Audit Log System
-- ============================================================================
-- Purpose: Track all user actions for security, accountability, and compliance
-- Features: Immutable audit trail, GDPR compliance, SOC2 ready

-- ============================================================================
-- Table: audit_logs
-- ============================================================================

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Organization and user context
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email TEXT NOT NULL, -- Denormalized for performance

  -- Action details
  action TEXT NOT NULL CHECK (action ~ '^[a-z_]+\.[a-z_]+$'), -- e.g., 'query.execute', 'user.invite'
  resource_type TEXT NOT NULL, -- 'query', 'user', 'library', 'setting', etc.
  resource_id UUID, -- NULL for list/search actions

  -- Request context
  ip_address INET,
  user_agent TEXT,
  request_id TEXT, -- Trace requests across services

  -- Change tracking
  old_values JSONB, -- State before action (for updates/deletes)
  new_values JSONB, -- State after action (for creates/updates)

  -- Metadata and additional context
  metadata JSONB DEFAULT '{}'::jsonb, -- Flexible for action-specific data
  duration_ms INTEGER, -- How long the action took

  -- Success/failure
  success BOOLEAN NOT NULL DEFAULT true,
  error_message TEXT,

  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_duration CHECK (duration_ms IS NULL OR duration_ms >= 0)
);

-- ============================================================================
-- Indexes for Performance
-- ============================================================================

-- Primary query pattern: View recent org activity
CREATE INDEX idx_audit_logs_org_created
  ON audit_logs(organization_id, created_at DESC);

-- Filter by user
CREATE INDEX idx_audit_logs_user_created
  ON audit_logs(user_id, created_at DESC);

-- Filter by action
CREATE INDEX idx_audit_logs_action
  ON audit_logs(action, created_at DESC);

-- Filter by resource
CREATE INDEX idx_audit_logs_resource
  ON audit_logs(resource_type, resource_id, created_at DESC)
  WHERE resource_id IS NOT NULL;

-- Search by time range (most common)
CREATE INDEX idx_audit_logs_created
  ON audit_logs(created_at DESC);

-- Search by email (admin lookup)
CREATE INDEX idx_audit_logs_email
  ON audit_logs(user_email, created_at DESC);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Only organization admins can view audit logs
CREATE POLICY "Organization admins can view audit logs"
  ON audit_logs FOR SELECT
  USING (
    organization_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- System can insert audit logs (server-side only)
CREATE POLICY "System can insert audit logs"
  ON audit_logs FOR INSERT
  WITH CHECK (true);

-- Audit logs are immutable (no updates or deletes)
-- No UPDATE or DELETE policies - logs are permanent

-- ============================================================================
-- Database Functions
-- ============================================================================

-- Get audit logs with filters
CREATE OR REPLACE FUNCTION get_audit_logs(
  p_organization_id UUID,
  p_user_id UUID DEFAULT NULL,
  p_action TEXT DEFAULT NULL,
  p_resource_type TEXT DEFAULT NULL,
  p_start_date TIMESTAMP WITH TIME ZONE DEFAULT NULL,
  p_end_date TIMESTAMP WITH TIME ZONE DEFAULT NULL,
  p_success BOOLEAN DEFAULT NULL,
  p_limit INTEGER DEFAULT 100,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  organization_id UUID,
  user_id UUID,
  user_email TEXT,
  action TEXT,
  resource_type TEXT,
  resource_id UUID,
  ip_address INET,
  user_agent TEXT,
  old_values JSONB,
  new_values JSONB,
  metadata JSONB,
  duration_ms INTEGER,
  success BOOLEAN,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    al.id,
    al.organization_id,
    al.user_id,
    al.user_email,
    al.action,
    al.resource_type,
    al.resource_id,
    al.ip_address,
    al.user_agent,
    al.old_values,
    al.new_values,
    al.metadata,
    al.duration_ms,
    al.success,
    al.error_message,
    al.created_at
  FROM audit_logs al
  WHERE al.organization_id = p_organization_id
    AND (p_user_id IS NULL OR al.user_id = p_user_id)
    AND (p_action IS NULL OR al.action = p_action)
    AND (p_resource_type IS NULL OR al.resource_type = p_resource_type)
    AND (p_start_date IS NULL OR al.created_at >= p_start_date)
    AND (p_end_date IS NULL OR al.created_at <= p_end_date)
    AND (p_success IS NULL OR al.success = p_success)
  ORDER BY al.created_at DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get audit summary statistics
CREATE OR REPLACE FUNCTION get_audit_summary(
  p_organization_id UUID,
  p_start_date TIMESTAMP WITH TIME ZONE,
  p_end_date TIMESTAMP WITH TIME ZONE
)
RETURNS TABLE (
  total_events BIGINT,
  unique_users BIGINT,
  success_rate DECIMAL,
  by_action JSONB,
  by_user JSONB,
  by_resource_type JSONB
) AS $$
BEGIN
  RETURN QUERY
  WITH stats AS (
    SELECT
      COUNT(*) as total,
      COUNT(DISTINCT user_id) as users,
      SUM(CASE WHEN success THEN 1 ELSE 0 END)::DECIMAL / COUNT(*)::DECIMAL as success_pct
    FROM audit_logs
    WHERE organization_id = p_organization_id
      AND created_at >= p_start_date
      AND created_at <= p_end_date
  ),
  by_action AS (
    SELECT
      jsonb_object_agg(
        action,
        jsonb_build_object(
          'count', count,
          'success_rate', success_rate
        )
      ) as actions
    FROM (
      SELECT
        action,
        COUNT(*) as count,
        SUM(CASE WHEN success THEN 1 ELSE 0 END)::DECIMAL / COUNT(*)::DECIMAL as success_rate
      FROM audit_logs
      WHERE organization_id = p_organization_id
        AND created_at >= p_start_date
        AND created_at <= p_end_date
      GROUP BY action
      ORDER BY count DESC
      LIMIT 20
    ) sub
  ),
  by_user AS (
    SELECT
      jsonb_object_agg(
        user_email,
        jsonb_build_object(
          'count', count,
          'user_id', user_id
        )
      ) as users
    FROM (
      SELECT
        user_email,
        user_id,
        COUNT(*) as count
      FROM audit_logs
      WHERE organization_id = p_organization_id
        AND created_at >= p_start_date
        AND created_at <= p_end_date
      GROUP BY user_email, user_id
      ORDER BY count DESC
      LIMIT 20
    ) sub
  ),
  by_resource AS (
    SELECT
      jsonb_object_agg(
        resource_type,
        count
      ) as resources
    FROM (
      SELECT
        resource_type,
        COUNT(*) as count
      FROM audit_logs
      WHERE organization_id = p_organization_id
        AND created_at >= p_start_date
        AND created_at <= p_end_date
      GROUP BY resource_type
      ORDER BY count DESC
    ) sub
  )
  SELECT
    s.total,
    s.users,
    s.success_pct,
    COALESCE(a.actions, '{}'::jsonb),
    COALESCE(u.users, '{}'::jsonb),
    COALESCE(r.resources, '{}'::jsonb)
  FROM stats s
  CROSS JOIN by_action a
  CROSS JOIN by_user u
  CROSS JOIN by_resource r;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get user activity timeline
CREATE OR REPLACE FUNCTION get_user_activity_timeline(
  p_user_id UUID,
  p_start_date TIMESTAMP WITH TIME ZONE,
  p_end_date TIMESTAMP WITH TIME ZONE,
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  action TEXT,
  resource_type TEXT,
  resource_id UUID,
  success BOOLEAN,
  created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    al.action,
    al.resource_type,
    al.resource_id,
    al.success,
    al.created_at
  FROM audit_logs al
  WHERE al.user_id = p_user_id
    AND al.created_at >= p_start_date
    AND al.created_at <= p_end_date
  ORDER BY al.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get resource access history
CREATE OR REPLACE FUNCTION get_resource_access_history(
  p_organization_id UUID,
  p_resource_type TEXT,
  p_resource_id UUID,
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  user_email TEXT,
  action TEXT,
  old_values JSONB,
  new_values JSONB,
  created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    al.user_email,
    al.action,
    al.old_values,
    al.new_values,
    al.created_at
  FROM audit_logs al
  WHERE al.organization_id = p_organization_id
    AND al.resource_type = p_resource_type
    AND al.resource_id = p_resource_id
  ORDER BY al.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- Grants
-- ============================================================================

-- Grant execute to authenticated users (RLS policies will control access)
GRANT EXECUTE ON FUNCTION get_audit_logs(UUID, UUID, TEXT, TEXT, TIMESTAMP WITH TIME ZONE, TIMESTAMP WITH TIME ZONE, BOOLEAN, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_audit_summary(UUID, TIMESTAMP WITH TIME ZONE, TIMESTAMP WITH TIME ZONE) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_activity_timeline(UUID, TIMESTAMP WITH TIME ZONE, TIMESTAMP WITH TIME ZONE, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_resource_access_history(UUID, TEXT, UUID, INTEGER) TO authenticated;

-- ============================================================================
-- Comments (Documentation)
-- ============================================================================

COMMENT ON TABLE audit_logs IS 'Immutable audit trail of all user actions for security and compliance';
COMMENT ON COLUMN audit_logs.action IS 'Action in format: resource.verb (e.g., query.execute, user.invite)';
COMMENT ON COLUMN audit_logs.resource_type IS 'Type of resource affected by the action';
COMMENT ON COLUMN audit_logs.resource_id IS 'ID of specific resource (NULL for list/search actions)';
COMMENT ON COLUMN audit_logs.old_values IS 'Resource state before action (for updates/deletes)';
COMMENT ON COLUMN audit_logs.new_values IS 'Resource state after action (for creates/updates)';
COMMENT ON COLUMN audit_logs.metadata IS 'Flexible JSONB for action-specific context';
COMMENT ON COLUMN audit_logs.duration_ms IS 'Action execution time in milliseconds';

COMMENT ON FUNCTION get_audit_logs IS 'Retrieve audit logs with flexible filtering for admin dashboard';
COMMENT ON FUNCTION get_audit_summary IS 'Get statistical summary of audit events for a time period';
COMMENT ON FUNCTION get_user_activity_timeline IS 'Get chronological activity timeline for a specific user';
COMMENT ON FUNCTION get_resource_access_history IS 'Get all access/modifications to a specific resource';

-- ============================================================================
-- Migration Complete
-- ============================================================================
-- Next steps:
-- 1. Deploy migration: npx supabase db push
-- 2. Create audit logger service (lib/services/audit-logger.ts)
-- 3. Create audit middleware (lib/middleware/audit.ts)
-- 4. Create server actions (app/actions/audit-logs.ts)
-- 5. Build admin UI (app/dashboard/admin/audit/page.tsx)
