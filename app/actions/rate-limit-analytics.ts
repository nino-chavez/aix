/**
 * Server actions for rate limit analytics and monitoring
 * Admin-only access for viewing rate limit usage across organization
 */

'use server';

import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { createClient } from '@/lib/supabase/server';
import { RATE_LIMIT_CONFIG, type RateLimitAction } from '@/lib/database/rate-limit';

export interface RateLimitStats {
  action: RateLimitAction;
  hourlyLimit: number;
  dailyLimit: number;
  hourlyCount: number;
  dailyCount: number;
  hourlyPercentage: number;
  dailyPercentage: number;
}

export interface RateLimitActivity {
  user_id: string;
  action: RateLimitAction;
  ip_address: string | null;
  created_at: string;
  user_email?: string;
}

export interface RateLimitTopUser {
  user_id: string;
  user_email?: string;
  attempt_count: number;
  actions: {
    action: RateLimitAction;
    count: number;
  }[];
}

/**
 * Get rate limit statistics for all actions
 * Admin only
 */
export async function getRateLimitStats(): Promise<{
  success: boolean;
  data?: RateLimitStats[];
  error?: string;
}> {
  try {
    const { role } = await getUserOrgContext();

    // Only admins can access rate limit analytics
    if (role !== 'admin') {
      return {
        success: false,
        error: 'Only administrators can view rate limit statistics',
      };
    }

    const supabase = await createClient();
    const stats: RateLimitStats[] = [];

    // Get statistics for each action type
    for (const [action, config] of Object.entries(RATE_LIMIT_CONFIG)) {
      const typedAction = action as RateLimitAction;

      // Count hourly attempts
      const { count: hourlyCount } = await supabase
        .from('rate_limit_log')
        .select('*', { count: 'exact', head: true })
        .eq('action', typedAction)
        .gte('created_at', new Date(Date.now() - 3600000).toISOString());

      // Count daily attempts
      const { count: dailyCount } = await supabase
        .from('rate_limit_log')
        .select('*', { count: 'exact', head: true })
        .eq('action', typedAction)
        .gte('created_at', new Date(Date.now() - 86400000).toISOString());

      stats.push({
        action: typedAction,
        hourlyLimit: config.hourlyLimit,
        dailyLimit: config.dailyLimit,
        hourlyCount: hourlyCount || 0,
        dailyCount: dailyCount || 0,
        hourlyPercentage: ((hourlyCount || 0) / config.hourlyLimit) * 100,
        dailyPercentage: ((dailyCount || 0) / config.dailyLimit) * 100,
      });
    }

    return { success: true, data: stats };
  } catch (error) {
    console.error('Get rate limit stats error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch rate limit statistics',
    };
  }
}

/**
 * Get recent rate limit activity
 * Admin only
 */
export async function getRateLimitActivity(
  limit: number = 50
): Promise<{
  success: boolean;
  data?: RateLimitActivity[];
  error?: string;
}> {
  try {
    const { role } = await getUserOrgContext();

    // Only admins can access rate limit analytics
    if (role !== 'admin') {
      return {
        success: false,
        error: 'Only administrators can view rate limit activity',
      };
    }

    const supabase = await createClient();

    // Get recent rate limit attempts with user info
    const { data, error } = await supabase
      .from('rate_limit_log')
      .select(`
        user_id,
        action,
        ip_address,
        created_at
      `)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to fetch rate limit activity: ${error.message}`);
    }

    // Get user emails
    const { data: users } = await supabase.auth.admin.listUsers();

    const userEmailMap = new Map(
      users?.users.map((user) => [user.id, user.email]) || []
    );

    const activityWithEmails = (data || []).map((item) => ({
      ...item,
      user_email: userEmailMap.get(item.user_id),
    }));

    return { success: true, data: activityWithEmails };
  } catch (error) {
    console.error('Get rate limit activity error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch rate limit activity',
    };
  }
}

/**
 * Get top users by rate limit usage
 * Admin only
 */
export async function getTopRateLimitUsers(
  limit: number = 10,
  timeWindowHours: number = 24
): Promise<{
  success: boolean;
  data?: RateLimitTopUser[];
  error?: string;
}> {
  try {
    const { role } = await getUserOrgContext();

    // Only admins can access rate limit analytics
    if (role !== 'admin') {
      return {
        success: false,
        error: 'Only administrators can view rate limit usage',
      };
    }

    const supabase = await createClient();

    // Get top users by attempt count
    const { data, error } = await supabase
      .from('rate_limit_log')
      .select('user_id, action')
      .gte('created_at', new Date(Date.now() - timeWindowHours * 3600000).toISOString());

    if (error) {
      throw new Error(`Failed to fetch top users: ${error.message}`);
    }

    // Group by user and count attempts
    const userStats = new Map<string, { count: number; actions: Map<RateLimitAction, number> }>();

    for (const item of data || []) {
      const userId = item.user_id;
      const action = item.action as RateLimitAction;

      if (!userStats.has(userId)) {
        userStats.set(userId, { count: 0, actions: new Map() });
      }

      const stats = userStats.get(userId)!;
      stats.count++;
      stats.actions.set(action, (stats.actions.get(action) || 0) + 1);
    }

    // Convert to array and sort by count
    const sortedUsers = Array.from(userStats.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, limit);

    // Get user emails
    const { data: users } = await supabase.auth.admin.listUsers();
    const userEmailMap = new Map(
      users?.users.map((user) => [user.id, user.email]) || []
    );

    const topUsers: RateLimitTopUser[] = sortedUsers.map(([userId, stats]) => ({
      user_id: userId,
      user_email: userEmailMap.get(userId),
      attempt_count: stats.count,
      actions: Array.from(stats.actions.entries()).map(([action, count]) => ({
        action,
        count,
      })),
    }));

    return { success: true, data: topUsers };
  } catch (error) {
    console.error('Get top rate limit users error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch top users',
    };
  }
}

/**
 * Get rate limit violations (users who exceeded limits)
 * Admin only
 */
export async function getRateLimitViolations(
  timeWindowHours: number = 24
): Promise<{
  success: boolean;
  data?: Array<{
    user_id: string;
    user_email?: string;
    action: RateLimitAction;
    attempt_count: number;
    limit_exceeded: 'hourly' | 'daily';
    limit_value: number;
  }>;
  error?: string;
}> {
  try {
    const { role } = await getUserOrgContext();

    // Only admins can access rate limit analytics
    if (role !== 'admin') {
      return {
        success: false,
        error: 'Only administrators can view rate limit violations',
      };
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from('rate_limit_log')
      .select('user_id, action, created_at')
      .gte('created_at', new Date(Date.now() - timeWindowHours * 3600000).toISOString());

    if (error) {
      throw new Error(`Failed to fetch violations: ${error.message}`);
    }

    // Group by user and action
    const userActionCounts = new Map<string, Map<RateLimitAction, number[]>>();

    for (const item of data || []) {
      const key = item.user_id;
      const action = item.action as RateLimitAction;
      const timestamp = new Date(item.created_at).getTime();

      if (!userActionCounts.has(key)) {
        userActionCounts.set(key, new Map());
      }

      const actionMap = userActionCounts.get(key)!;
      if (!actionMap.has(action)) {
        actionMap.set(action, []);
      }

      actionMap.get(action)!.push(timestamp);
    }

    // Find violations
    const violations: Array<{
      user_id: string;
      action: RateLimitAction;
      attempt_count: number;
      limit_exceeded: 'hourly' | 'daily';
      limit_value: number;
    }> = [];

    const now = Date.now();
    const oneHourAgo = now - 3600000;

    for (const [userId, actionMap] of userActionCounts.entries()) {
      for (const [action, timestamps] of actionMap.entries()) {
        const config = RATE_LIMIT_CONFIG[action];

        // Check hourly limit
        const hourlyCount = timestamps.filter((ts) => ts >= oneHourAgo).length;
        if (hourlyCount > config.hourlyLimit) {
          violations.push({
            user_id: userId,
            action,
            attempt_count: hourlyCount,
            limit_exceeded: 'hourly',
            limit_value: config.hourlyLimit,
          });
        }

        // Check daily limit
        const dailyCount = timestamps.length;
        if (dailyCount > config.dailyLimit) {
          violations.push({
            user_id: userId,
            action,
            attempt_count: dailyCount,
            limit_exceeded: 'daily',
            limit_value: config.dailyLimit,
          });
        }
      }
    }

    // Get user emails
    const { data: users } = await supabase.auth.admin.listUsers();
    const userEmailMap = new Map(
      users?.users.map((user) => [user.id, user.email]) || []
    );

    const violationsWithEmails = violations.map((v) => ({
      ...v,
      user_email: userEmailMap.get(v.user_id),
    }));

    return { success: true, data: violationsWithEmails };
  } catch (error) {
    console.error('Get rate limit violations error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch violations',
    };
  }
}
