/**
 * Date Formatting Utilities
 * Relative date formatting and freshness indicators
 */

import { formatDistanceToNow, format } from 'date-fns';

export type DateFreshnessLevel = 'recent' | 'fresh' | 'normal' | 'old';

/**
 * Format a date as a relative timestamp
 * - Last 24 hours: "X hours ago"
 * - Last 7 days: "X days ago"
 * - Last 30 days: "X weeks ago"
 * - Older: "Nov 11, 2025" format
 */
export function formatRelativeDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - dateObj.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  const diffDays = diffHours / 24;
  const diffWeeks = diffDays / 7;

  // Last 24 hours: show hours
  if (diffHours < 24) {
    const hours = Math.floor(diffHours);
    if (hours === 0) return 'Just now';
    return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
  }

  // Last 7 days: show days
  if (diffDays < 7) {
    const days = Math.floor(diffDays);
    return `${days} day${days !== 1 ? 's' : ''} ago`;
  }

  // Last 30 days: show weeks
  if (diffDays < 30) {
    const weeks = Math.floor(diffWeeks);
    return `${weeks} week${weeks !== 1 ? 's' : ''} ago`;
  }

  // Older: show formatted date
  return format(dateObj, 'MMM d, yyyy');
}

/**
 * Get freshness level for styling purposes
 * - recent: Last 48 hours (blue dot indicator)
 * - fresh: Last 7 days (normal text)
 * - normal: Last 30 days (normal text)
 * - old: Older (muted text)
 */
export function getDateFreshnessLevel(date: Date | string): DateFreshnessLevel {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - dateObj.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  const diffDays = diffHours / 24;

  if (diffHours < 48) return 'recent';
  if (diffDays < 7) return 'fresh';
  if (diffDays < 30) return 'normal';
  return 'old';
}

/**
 * Format full date for tooltip display
 */
export function formatFullDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return format(dateObj, 'MMMM d, yyyy');
}

