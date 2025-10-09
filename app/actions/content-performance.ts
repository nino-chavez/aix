'use server';

/**
 * Server Actions for Content Performance Tracking
 */

import { getUserOrgContext } from '@/lib/auth/get-user-org';
import {
  contentPerformanceTracker,
  type ContentType,
  type ContentAsset,
  type ContentPerformanceSummary,
  type ContentPerformanceDetail,
} from '@/lib/services/content-performance-tracker';

// Re-export types for use in components
export type { ContentType, ContentAsset, ContentPerformanceSummary, ContentPerformanceDetail };

// ============================================================================
// Content Registration
// ============================================================================

export async function registerContent(params: {
  orgId: string;
  url: string;
  title: string;
  description?: string;
  contentType: ContentType;
  publishedAt?: Date;
  authorId?: string;
  wordCount?: number;
  targetQueries?: string[];
  primaryTopic?: string;
  tags?: string[];
}): Promise<{ success: boolean; content?: ContentAsset; error?: string }> {
  await getUserOrgContext();
  return await contentPerformanceTracker.registerContent({
    org_id: params.orgId,
    url: params.url,
    title: params.title,
    description: params.description,
    content_type: params.contentType,
    published_at: params.publishedAt,
    author_id: params.authorId,
    word_count: params.wordCount,
    target_queries: params.targetQueries,
    primary_topic: params.primaryTopic,
    tags: params.tags,
  });
}

export async function updateContentTimestamp(
  contentId: string,
  lastUpdated: Date
): Promise<{ success: boolean; error?: string }> {
  await getUserOrgContext();
  return await contentPerformanceTracker.updateContentTimestamp(
    contentId,
    lastUpdated
  );
}

// ============================================================================
// Performance Snapshots
// ============================================================================

export async function createPerformanceSnapshot(params: {
  contentId: string;
  snapshotType: 'weekly' | 'monthly' | 'on_demand';
  periodStart?: Date;
  periodEnd?: Date;
}): Promise<{ success: boolean; snapshot?: any; error?: string }> {
  await getUserOrgContext();
  return await contentPerformanceTracker.createSnapshot({
    content_id: params.contentId,
    snapshot_type: params.snapshotType,
    period_start: params.periodStart,
    period_end: params.periodEnd,
  });
}

// ============================================================================
// Performance Analytics
// ============================================================================

export async function getContentPerformanceSummary(
  orgId: string,
  contentType?: ContentType
): Promise<{ success: boolean; summary?: ContentPerformanceSummary; error?: string }> {
  await getUserOrgContext();
  return await contentPerformanceTracker.getPerformanceSummary(
    orgId,
    contentType
  );
}

export async function getContentPerformance(params: {
  orgId: string;
  contentType?: ContentType;
  limit?: number;
  orderBy?: 'citations' | 'citation_rate' | 'trend';
}): Promise<{ success: boolean; content?: ContentPerformanceDetail[]; error?: string }> {
  await getUserOrgContext();
  return await contentPerformanceTracker.getContentPerformance(params.orgId, {
    content_type: params.contentType,
    limit: params.limit,
    order_by: params.orderBy,
  });
}

export async function getStaleContent(
  orgId: string,
  daysThreshold?: number
): Promise<{
  success: boolean;
  content?: Array<{
    content_id: string;
    title: string;
    url: string;
    days_since_update: number;
    reason: string;
  }>;
  error?: string
}> {
  await getUserOrgContext();
  return await contentPerformanceTracker.getStaleContent(
    orgId,
    daysThreshold
  );
}
