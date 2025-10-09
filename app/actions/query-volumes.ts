/**
 * Server Actions for Query Volume Estimation
 */

'use server';

import { getQueryVolumeService } from '@/lib/services/query-volume-service';
import { getUserOrgContext } from '@/lib/auth/get-user-org';

/**
 * Track a query and update volume estimates
 */
export async function trackQuery(queryText: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getQueryVolumeService();

    const queryVolumeId = await service.trackQuery(queryText, orgId);

    return { success: true, data: queryVolumeId };
  } catch (error) {
    console.error('Error tracking query:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to track query',
    };
  }
}

/**
 * Get trending queries
 */
export async function getTrendingQueries(limit = 20, lookbackDays = 7) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getQueryVolumeService();

    const trending = await service.getTrendingQueries(orgId, limit, lookbackDays);

    return { success: true, data: trending };
  } catch (error) {
    console.error('Error getting trending queries:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get trending queries',
    };
  }
}

/**
 * Get top queries by estimated volume
 */
export async function getTopQuerysByVolume(
  category?: string,
  limit = 20,
  minConfidence = 0.5
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getQueryVolumeService();

    const topQueries = await service.getTopQuerysByVolume(
      orgId,
      category,
      limit,
      minConfidence
    );

    return { success: true, data: topQueries };
  } catch (error) {
    console.error('Error getting top queries:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get top queries',
    };
  }
}

/**
 * Get query volume trends
 */
export async function getQueryVolumeTrends(
  queryId?: string,
  interval: 'hour' | 'day' | 'week' | 'month' = 'day',
  startDate?: Date,
  endDate?: Date
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getQueryVolumeService();

    const trends = await service.getVolumeTrends(
      orgId,
      queryId,
      interval,
      startDate,
      endDate
    );

    return { success: true, data: trends };
  } catch (error) {
    console.error('Error getting volume trends:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get volume trends',
    };
  }
}

/**
 * Get query variations
 */
export async function getQueryVariations(queryId: string, minSimilarity = 0.7) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getQueryVolumeService();

    const variations = await service.getQueryVariations(queryId, orgId, minSimilarity);

    return { success: true, data: variations };
  } catch (error) {
    console.error('Error getting query variations:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get query variations',
    };
  }
}

/**
 * Get a specific query by ID
 */
export async function getQuery(queryId: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getQueryVolumeService();

    const query = await service.getQuery(queryId, orgId);

    if (!query) {
      return { success: false, error: 'Query not found' };
    }

    return { success: true, data: query };
  } catch (error) {
    console.error('Error getting query:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get query',
    };
  }
}

/**
 * Get all queries for the organization
 */
export async function getQueries(limit = 100, offset = 0) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getQueryVolumeService();

    const queries = await service.getQueries(orgId, limit, offset);

    return { success: true, data: queries };
  } catch (error) {
    console.error('Error getting queries:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get queries',
    };
  }
}

/**
 * Update trending status for queries
 */
export async function updateTrendingStatus(lookbackDays = 7) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getQueryVolumeService();

    await service.updateTrendingStatus(orgId, lookbackDays);

    return { success: true };
  } catch (error) {
    console.error('Error updating trending status:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update trending status',
    };
  }
}

/**
 * Backfill volume estimates for existing queries
 */
export async function backfillQueryVolumes(limit = 100) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getQueryVolumeService();

    const count = await service.backfillVolumes(orgId, limit);

    return { success: true, data: { processedCount: count } };
  } catch (error) {
    console.error('Error backfilling volumes:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to backfill volumes',
    };
  }
}
