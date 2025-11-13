-- Migration: Add Rate Limiting for Organization Creation
-- Implements database-backed rate limiting to prevent abuse
-- Part of Database Remediation Plan C3

-- ============================================================================
-- Rate Limit Log Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS rate_limit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL, -- e.g., 'org_creation'
  ip_address INET, -- Optional IP tracking
  user_agent TEXT, -- Optional user agent tracking
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Indexes for efficient querying
  CONSTRAINT valid_action CHECK (action IN ('org_creation', 'api_key_creation', 'query_execution'))
);

-- Index for rate limit lookups (user + action + time range)
CREATE INDEX IF NOT EXISTS idx_rate_limit_log_lookup
  ON rate_limit_log(user_id, action, created_at DESC);

-- Index for cleanup queries (old records)
CREATE INDEX IF NOT EXISTS idx_rate_limit_log_cleanup
  ON rate_limit_log(created_at);

-- Add comments
COMMENT ON TABLE rate_limit_log IS 'Tracks rate-limited actions for abuse prevention';
COMMENT ON COLUMN rate_limit_log.action IS 'Type of action being rate limited';
COMMENT ON COLUMN rate_limit_log.ip_address IS 'Optional IP address for additional tracking';
COMMENT ON COLUMN rate_limit_log.user_agent IS 'Optional user agent for bot detection';

-- ============================================================================
-- Rate Limit Check Function
-- ============================================================================

CREATE OR REPLACE FUNCTION check_rate_limit(
  p_user_id UUID,
  p_action TEXT,
  p_hourly_limit INTEGER DEFAULT 3,
  p_daily_limit INTEGER DEFAULT 10,
  p_ip_address INET DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL
)
RETURNS TABLE(
  allowed BOOLEAN,
  current_hourly_count INTEGER,
  current_daily_count INTEGER,
  retry_after_seconds INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_hourly_count INTEGER;
  v_daily_count INTEGER;
  v_oldest_attempt TIMESTAMPTZ;
  v_seconds_until_reset INTEGER;
BEGIN
  -- Count attempts in last hour
  SELECT COUNT(*) INTO v_hourly_count
  FROM rate_limit_log
  WHERE user_id = p_user_id
    AND action = p_action
    AND created_at > NOW() - INTERVAL '1 hour';

  -- Count attempts in last day
  SELECT COUNT(*) INTO v_daily_count
  FROM rate_limit_log
  WHERE user_id = p_user_id
    AND action = p_action
    AND created_at > NOW() - INTERVAL '24 hours';

  -- Check if limits exceeded
  IF v_hourly_count >= p_hourly_limit THEN
    -- Calculate when hourly limit resets
    SELECT EXTRACT(EPOCH FROM (created_at + INTERVAL '1 hour' - NOW()))::INTEGER
    INTO v_seconds_until_reset
    FROM rate_limit_log
    WHERE user_id = p_user_id
      AND action = p_action
      AND created_at > NOW() - INTERVAL '1 hour'
    ORDER BY created_at ASC
    LIMIT 1;

    RETURN QUERY SELECT FALSE, v_hourly_count, v_daily_count, GREATEST(v_seconds_until_reset, 0);
    RETURN;
  END IF;

  IF v_daily_count >= p_daily_limit THEN
    -- Calculate when daily limit resets
    SELECT EXTRACT(EPOCH FROM (created_at + INTERVAL '24 hours' - NOW()))::INTEGER
    INTO v_seconds_until_reset
    FROM rate_limit_log
    WHERE user_id = p_user_id
      AND action = p_action
      AND created_at > NOW() - INTERVAL '24 hours'
    ORDER BY created_at ASC
    LIMIT 1;

    RETURN QUERY SELECT FALSE, v_hourly_count, v_daily_count, GREATEST(v_seconds_until_reset, 0);
    RETURN;
  END IF;

  -- Limits not exceeded - record the attempt
  INSERT INTO rate_limit_log (user_id, action, ip_address, user_agent)
  VALUES (p_user_id, p_action, p_ip_address, p_user_agent);

  -- Return success
  RETURN QUERY SELECT TRUE, v_hourly_count + 1, v_daily_count + 1, 0;
END;
$$;

COMMENT ON FUNCTION check_rate_limit IS 'Checks rate limits and records allowed attempts. Returns allowed status, current counts, and retry_after in seconds.';

-- ============================================================================
-- Rate Limit Cleanup Function
-- ============================================================================

CREATE OR REPLACE FUNCTION cleanup_old_rate_limit_logs(
  retention_days INTEGER DEFAULT 7
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  rows_deleted INTEGER;
  cutoff_date TIMESTAMPTZ;
BEGIN
  cutoff_date := NOW() - (retention_days || ' days')::INTERVAL;

  DELETE FROM rate_limit_log
  WHERE created_at < cutoff_date;

  GET DIAGNOSTICS rows_deleted = ROW_COUNT;

  RETURN rows_deleted;
END;
$$;

COMMENT ON FUNCTION cleanup_old_rate_limit_logs IS 'Removes rate limit logs older than retention period (default 7 days)';

-- ============================================================================
-- Grant Permissions
-- ============================================================================

-- Grant execute on rate limit function to authenticated users
GRANT EXECUTE ON FUNCTION check_rate_limit(UUID, TEXT, INTEGER, INTEGER, INET, TEXT) TO authenticated;

-- Only service role can cleanup logs
GRANT EXECUTE ON FUNCTION cleanup_old_rate_limit_logs(INTEGER) TO service_role;

-- ============================================================================
-- Scheduled Cleanup (Optional - requires pg_cron)
-- ============================================================================

-- Uncomment if pg_cron extension is available
-- This will run daily at 3:00 AM to clean up old rate limit logs

/*
SELECT cron.schedule(
  'cleanup-rate-limit-logs',
  '0 3 * * *',  -- Daily at 3:00 AM
  $$SELECT cleanup_old_rate_limit_logs(7)$$  -- Keep 7 days of logs
);
*/
