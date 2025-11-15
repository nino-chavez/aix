/**
 * Rate Limiting Utilities
 *
 * Provides database-backed rate limiting for sensitive operations.
 * Uses PostgreSQL function for atomic check-and-record operations.
 *
 * Usage:
 * ```typescript
 * import { checkRateLimit, RateLimitAction } from '@/lib/database/rate-limit';
 *
 * const result = await checkRateLimit(userId, 'org_creation');
 *
 * if (!result.allowed) {
 *   throw new Error(`Rate limit exceeded. Try again in ${result.retryAfterSeconds} seconds.`);
 * }
 * ```
 */

import { createClient } from '@/lib/supabase/server';

/**
 * Rate-limited actions
 */
export type RateLimitAction = 'org_creation' | 'api_key_creation' | 'query_execution' | 'sse_connection';

/**
 * Rate limit configuration for different actions
 */
export const RATE_LIMIT_CONFIG: Record<
  RateLimitAction,
  { hourlyLimit: number; dailyLimit: number }
> = {
  org_creation: {
    hourlyLimit: 3, // 3 organizations per hour
    dailyLimit: 10, // 10 organizations per day
  },
  api_key_creation: {
    hourlyLimit: 5, // 5 API keys per hour
    dailyLimit: 20, // 20 API keys per day
  },
  query_execution: {
    hourlyLimit: 100, // 100 queries per hour
    dailyLimit: 1000, // 1000 queries per day
  },
  sse_connection: {
    hourlyLimit: 200, // 200 SSE connections per hour
    dailyLimit: 2000, // 2000 SSE connections per day
  },
};

/**
 * Rate limit check result
 */
export interface RateLimitResult {
  allowed: boolean;
  currentHourlyCount: number;
  currentDailyCount: number;
  retryAfterSeconds: number;
}

/**
 * Check rate limit for a user action
 *
 * @param userId - User ID to check rate limit for
 * @param action - Action being rate limited
 * @param ipAddress - Optional IP address for additional tracking
 * @param userAgent - Optional user agent for bot detection
 * @returns Rate limit check result
 *
 * @example
 * ```typescript
 * const result = await checkRateLimit(user.id, 'org_creation');
 *
 * if (!result.allowed) {
 *   const minutes = Math.ceil(result.retryAfterSeconds / 60);
 *   throw new Error(
 *     `Rate limit exceeded. You've created ${result.currentHourlyCount} organizations in the last hour. ` +
 *     `Please try again in ${minutes} minutes.`
 *   );
 * }
 * ```
 */
export async function checkRateLimit(
  userId: string,
  action: RateLimitAction,
  ipAddress?: string,
  userAgent?: string
): Promise<RateLimitResult> {
  const supabase = await createClient();
  const config = RATE_LIMIT_CONFIG[action];

  const { data, error } = await supabase.rpc('check_rate_limit', {
    p_user_id: userId,
    p_action: action,
    p_hourly_limit: config.hourlyLimit,
    p_daily_limit: config.dailyLimit,
    p_ip_address: ipAddress || null,
    p_user_agent: userAgent || null,
  });

  if (error) {
    console.error('Rate limit check error:', error);
    throw new Error(`Rate limit check failed: ${error.message}`);
  }

  // PostgreSQL returns array of rows
  const result = Array.isArray(data) ? data[0] : data;

  return {
    allowed: result.allowed,
    currentHourlyCount: result.current_hourly_count,
    currentDailyCount: result.current_daily_count,
    retryAfterSeconds: result.retry_after_seconds,
  };
}

/**
 * Format rate limit error message
 *
 * @param result - Rate limit check result
 * @param action - Action being rate limited
 * @returns Human-readable error message
 */
export function formatRateLimitError(
  result: RateLimitResult,
  action: RateLimitAction
): string {
  const config = RATE_LIMIT_CONFIG[action];
  const minutes = Math.ceil(result.retryAfterSeconds / 60);
  const hours = Math.ceil(result.retryAfterSeconds / 3600);

  // Determine which limit was exceeded
  const exceededHourly = result.currentHourlyCount >= config.hourlyLimit;
  const exceededDaily = result.currentDailyCount >= config.dailyLimit;

  if (exceededHourly) {
    return (
      `Rate limit exceeded. You've performed this action ${result.currentHourlyCount} times in the last hour ` +
      `(limit: ${config.hourlyLimit}/hour). Please try again in ${minutes} minute${minutes !== 1 ? 's' : ''}.`
    );
  }

  if (exceededDaily) {
    return (
      `Daily rate limit exceeded. You've performed this action ${result.currentDailyCount} times in the last 24 hours ` +
      `(limit: ${config.dailyLimit}/day). Please try again in ${hours} hour${hours !== 1 ? 's' : ''}.`
    );
  }

  return 'Rate limit exceeded. Please try again later.';
}

/**
 * Get rate limit status for a user (without recording an attempt)
 *
 * @param userId - User ID to check
 * @param action - Action to check limits for
 * @returns Current usage counts
 *
 * @example
 * ```typescript
 * const status = await getRateLimitStatus(user.id, 'org_creation');
 * console.log(`You've created ${status.hourlyCount} organizations in the last hour.`);
 * ```
 */
export async function getRateLimitStatus(
  userId: string,
  action: RateLimitAction
): Promise<{ hourlyCount: number; dailyCount: number }> {
  const supabase = await createClient();

  // Count hourly attempts
  const { count: hourlyCount } = await supabase
    .from('rate_limit_log')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('action', action)
    .gte('created_at', new Date(Date.now() - 3600000).toISOString());

  // Count daily attempts
  const { count: dailyCount } = await supabase
    .from('rate_limit_log')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('action', action)
    .gte('created_at', new Date(Date.now() - 86400000).toISOString());

  return {
    hourlyCount: hourlyCount || 0,
    dailyCount: dailyCount || 0,
  };
}

/**
 * Cleanup old rate limit logs (admin only)
 *
 * @param retentionDays - Number of days to retain logs (default: 7)
 * @returns Number of logs deleted
 */
export async function cleanupRateLimitLogs(retentionDays: number = 7): Promise<number> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('cleanup_old_rate_limit_logs', {
    retention_days: retentionDays,
  });

  if (error) {
    console.error('Rate limit cleanup error:', error);
    throw new Error(`Rate limit cleanup failed: ${error.message}`);
  }

  return data || 0;
}
