-- Rate Limit Monitoring Queries
-- Use these queries to monitor rate limit usage and identify issues

-- ============================================================================
-- 1. Current Rate Limit Usage (Last Hour)
-- ============================================================================
-- Shows current hourly usage for all users across all actions
-- Use this to identify users approaching limits

SELECT
  action,
  COUNT(*) as attempts,
  COUNT(DISTINCT user_id) as unique_users,
  MAX(created_at) as last_attempt
FROM rate_limit_log
WHERE created_at > NOW() - INTERVAL '1 hour'
GROUP BY action
ORDER BY attempts DESC;


-- ============================================================================
-- 2. Top Rate Limit Users (Last 24 Hours)
-- ============================================================================
-- Identifies users with highest activity in last 24 hours

SELECT
  rl.user_id,
  u.email,
  rl.action,
  COUNT(*) as attempt_count,
  MIN(rl.created_at) as first_attempt,
  MAX(rl.created_at) as last_attempt
FROM rate_limit_log rl
LEFT JOIN auth.users u ON rl.user_id = u.id
WHERE rl.created_at > NOW() - INTERVAL '24 hours'
GROUP BY rl.user_id, u.email, rl.action
HAVING COUNT(*) > 10  -- Adjust threshold as needed
ORDER BY attempt_count DESC
LIMIT 20;


-- ============================================================================
-- 3. Rate Limit Violations (Users Exceeding Limits)
-- ============================================================================
-- Shows users who have exceeded rate limits in the last hour

WITH rate_limit_config AS (
  SELECT 'org_creation' as action, 3 as hourly_limit, 10 as daily_limit
  UNION ALL SELECT 'api_key_creation', 5, 20
  UNION ALL SELECT 'query_execution', 100, 1000
),
hourly_counts AS (
  SELECT
    user_id,
    action,
    COUNT(*) as count
  FROM rate_limit_log
  WHERE created_at > NOW() - INTERVAL '1 hour'
  GROUP BY user_id, action
)
SELECT
  hc.user_id,
  u.email,
  hc.action,
  hc.count as attempts,
  rlc.hourly_limit as limit,
  ROUND((hc.count::numeric / rlc.hourly_limit::numeric) * 100, 1) as usage_percent
FROM hourly_counts hc
JOIN rate_limit_config rlc ON hc.action = rlc.action
LEFT JOIN auth.users u ON hc.user_id = u.id
WHERE hc.count >= rlc.hourly_limit
ORDER BY hc.count DESC;


-- ============================================================================
-- 4. Rate Limit Activity Timeline (Last 24 Hours)
-- ============================================================================
-- Shows rate limit activity broken down by hour

SELECT
  DATE_TRUNC('hour', created_at) as hour,
  action,
  COUNT(*) as attempts,
  COUNT(DISTINCT user_id) as unique_users
FROM rate_limit_log
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY DATE_TRUNC('hour', created_at), action
ORDER BY hour DESC, attempts DESC;


-- ============================================================================
-- 5. Suspicious Activity (Potential Abuse)
-- ============================================================================
-- Identifies users with unusual patterns (high frequency from same IP)

SELECT
  user_id,
  ip_address,
  action,
  COUNT(*) as attempts,
  COUNT(DISTINCT DATE_TRUNC('minute', created_at)) as unique_minutes,
  MIN(created_at) as first_attempt,
  MAX(created_at) as last_attempt
FROM rate_limit_log
WHERE created_at > NOW() - INTERVAL '1 hour'
GROUP BY user_id, ip_address, action
HAVING COUNT(*) > 20  -- More than 20 attempts in 1 hour
   AND COUNT(DISTINCT DATE_TRUNC('minute', created_at)) < 5  -- Concentrated in < 5 minutes
ORDER BY attempts DESC;


-- ============================================================================
-- 6. Rate Limit Log Size & Cleanup Status
-- ============================================================================
-- Shows log table size and how many records can be cleaned up

SELECT
  'Total records' as metric,
  COUNT(*) as count
FROM rate_limit_log
UNION ALL
SELECT
  'Records > 7 days old (can be cleaned)',
  COUNT(*)
FROM rate_limit_log
WHERE created_at < NOW() - INTERVAL '7 days'
UNION ALL
SELECT
  'Records > 30 days old',
  COUNT(*)
FROM rate_limit_log
WHERE created_at < NOW() - INTERVAL '30 days';


-- ============================================================================
-- 7. Per-Action Statistics (Last 7 Days)
-- ============================================================================
-- Summary statistics for each rate-limited action

SELECT
  action,
  COUNT(*) as total_attempts,
  COUNT(DISTINCT user_id) as unique_users,
  COUNT(DISTINCT DATE_TRUNC('day', created_at)) as active_days,
  ROUND(AVG(attempts_per_user), 1) as avg_per_user,
  MAX(attempts_per_user) as max_per_user
FROM (
  SELECT
    action,
    user_id,
    COUNT(*) as attempts_per_user
  FROM rate_limit_log
  WHERE created_at > NOW() - INTERVAL '7 days'
  GROUP BY action, user_id
) subquery
GROUP BY action
ORDER BY total_attempts DESC;


-- ============================================================================
-- 8. Failed Operations Due to Rate Limiting
-- ============================================================================
-- This would require application-level logging to track
-- Placeholder for future implementation
-- Shows when users were blocked (would need additional logging)


-- ============================================================================
-- RECOMMENDED ALERTS
-- ============================================================================
-- Set up these as alerts in your monitoring system (Sentry, DataDog, etc.)

-- ALERT 1: High rate limit usage (>80% of limit)
-- Trigger: Any user reaches 80% of hourly limit
-- SELECT * FROM [Query 3] WHERE usage_percent > 80;

-- ALERT 2: Suspicious activity detected
-- Trigger: Any result from Query 5
-- SELECT * FROM [Query 5];

-- ALERT 3: Large number of violations
-- Trigger: More than 10 violations in 1 hour
-- SELECT COUNT(*) FROM [Query 3] HAVING COUNT(*) > 10;


-- ============================================================================
-- MAINTENANCE QUERIES
-- ============================================================================

-- Cleanup old rate limit logs (run monthly)
-- SELECT cleanup_old_rate_limit_logs(7);  -- Delete logs older than 7 days

-- Check table size
SELECT pg_size_pretty(pg_total_relation_size('rate_limit_log')) as table_size;
