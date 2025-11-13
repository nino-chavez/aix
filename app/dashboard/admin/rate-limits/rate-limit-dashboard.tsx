'use client';

import { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Activity, Users, ShieldAlert } from 'lucide-react';
import type {
  RateLimitStats,
  RateLimitActivity,
  RateLimitTopUser,
} from '@/app/actions/rate-limit-analytics';

interface RateLimitDashboardProps {
  stats: RateLimitStats[];
  activity: RateLimitActivity[];
  topUsers: RateLimitTopUser[];
  violations: Array<{
    user_id: string;
    user_email?: string;
    action: string;
    attempt_count: number;
    limit_exceeded: 'hourly' | 'daily';
    limit_value: number;
  }>;
}

export function RateLimitDashboard({
  stats,
  activity,
  topUsers,
  violations,
}: RateLimitDashboardProps) {
  const [timeWindow, setTimeWindow] = useState<'hourly' | 'daily'>('hourly');

  const formatActionName = (action: string) => {
    return action
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusColor = (percentage: number) => {
    if (percentage >= 90) return 'text-red-600 dark:text-red-400';
    if (percentage >= 70) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-green-600 dark:text-green-400';
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-600';
    if (percentage >= 70) return 'bg-yellow-600';
    return 'bg-green-600';
  };

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <Activity className="h-8 w-8 text-brand-500" />
            <div>
              <div className="text-2xl font-bold">
                {stats.reduce((sum, s) => sum + (timeWindow === 'hourly' ? s.hourlyCount : s.dailyCount), 0)}
              </div>
              <p className="text-sm text-muted-foreground">
                Total {timeWindow === 'hourly' ? 'Hourly' : 'Daily'} Requests
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <Users className="h-8 w-8 text-blue-500" />
            <div>
              <div className="text-2xl font-bold">{topUsers.length}</div>
              <p className="text-sm text-muted-foreground">Active Users</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <ShieldAlert className="h-8 w-8 text-red-500" />
            <div>
              <div className="text-2xl font-bold">{violations.length}</div>
              <p className="text-sm text-muted-foreground">Violations (24h)</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <AlertCircle className="h-8 w-8 text-yellow-500" />
            <div>
              <div className="text-2xl font-bold">
                {stats.filter((s) =>
                  (timeWindow === 'hourly' ? s.hourlyPercentage : s.dailyPercentage) >= 70
                ).length}
              </div>
              <p className="text-sm text-muted-foreground">High Usage Actions</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rate Limit Stats by Action */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Rate Limit Usage by Action</CardTitle>
              <CardDescription>
                Current usage across all rate-limited actions
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setTimeWindow('hourly')}
                className={`px-3 py-1 text-sm rounded-md ${
                  timeWindow === 'hourly'
                    ? 'bg-brand-500 text-white'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                }`}
              >
                Hourly
              </button>
              <button
                onClick={() => setTimeWindow('daily')}
                className={`px-3 py-1 text-sm rounded-md ${
                  timeWindow === 'daily'
                    ? 'bg-brand-500 text-white'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                }`}
              >
                Daily
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.map((stat) => {
              const count = timeWindow === 'hourly' ? stat.hourlyCount : stat.dailyCount;
              const limit = timeWindow === 'hourly' ? stat.hourlyLimit : stat.dailyLimit;
              const percentage = timeWindow === 'hourly' ? stat.hourlyPercentage : stat.dailyPercentage;

              return (
                <div key={stat.action} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{formatActionName(stat.action)}</p>
                      <p className="text-sm text-muted-foreground">
                        {count} / {limit} requests
                      </p>
                    </div>
                    <span className={`text-sm font-medium ${getStatusColor(percentage)}`}>
                      {percentage.toFixed(1)}%
                    </span>
                  </div>
                  <div className="relative h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                    <div
                      className={`h-full transition-all ${getProgressColor(percentage)}`}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Top Users */}
      <Card>
        <CardHeader>
          <CardTitle>Top Users (Last 24 Hours)</CardTitle>
          <CardDescription>
            Users with the highest rate limit activity
          </CardDescription>
        </CardHeader>
        <CardContent>
          {topUsers.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">
              No activity in the last 24 hours
            </p>
          ) : (
            <div className="space-y-3">
              {topUsers.map((user, index) => (
                <div
                  key={user.user_id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-medium text-brand-700 dark:bg-brand-900 dark:text-brand-300">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium">{user.user_email || 'Unknown User'}</p>
                      <p className="text-sm text-muted-foreground">
                        {user.attempt_count} total requests
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {user.actions.map((action) => (
                      <Badge key={action.action} variant="secondary">
                        {formatActionName(action.action)}: {action.count}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Violations */}
      {violations.length > 0 && (
        <Card className="border-red-200 dark:border-red-900">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-red-500" />
              <CardTitle className="text-red-600 dark:text-red-400">
                Rate Limit Violations
              </CardTitle>
            </div>
            <CardDescription>
              Users who exceeded rate limits in the last 24 hours
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {violations.map((violation, index) => (
                <div
                  key={`${violation.user_id}-${violation.action}-${index}`}
                  className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950"
                >
                  <div className="space-y-1">
                    <p className="font-medium text-red-800 dark:text-red-200">
                      {violation.user_email || 'Unknown User'}
                    </p>
                    <p className="text-sm text-red-700 dark:text-red-300">
                      {formatActionName(violation.action)}:{' '}
                      {violation.attempt_count} / {violation.limit_value}{' '}
                      ({violation.limit_exceeded})
                    </p>
                  </div>
                  <Badge variant="destructive">
                    {violation.limit_exceeded} limit exceeded
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>
            Latest rate limit checks across all actions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activity.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">
              No recent activity
            </p>
          ) : (
            <div className="space-y-2">
              {activity.slice(0, 20).map((item, index) => (
                <div
                  key={`${item.user_id}-${item.created_at}-${index}`}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-medium">
                      {item.user_email || 'Unknown User'}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{formatActionName(item.action)}</span>
                      {item.ip_address && <span>• {item.ip_address}</span>}
                    </div>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {formatDate(item.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
