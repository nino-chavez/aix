/**
 * Server Actions for Query Recommendations
 */

'use server';

import { requireAuth } from '@/lib/auth/server-auth';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import {
  getQueryRecommendationService,
  type GenerateRecommendationsInput,
  type QueryRecommendation,
  type RecommendationStats,
  type UserRecommendationPreferences,
  type SimilarQuery,
} from '@/lib/services/query-recommendation-service';

// =====================================================
// Action Response Types
// =====================================================

interface ActionResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// =====================================================
// Recommendation Generation Actions
// =====================================================

/**
 * Generate personalized recommendations for the current user
 */
export async function generateRecommendations(
  input: GenerateRecommendationsInput
): Promise<ActionResponse<QueryRecommendation[]>> {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getQueryRecommendationService();

    const recommendations = await service.generateRecommendations(input, orgId, user.id);

    return { success: true, data: recommendations };
  } catch (error) {
    console.error('Error generating recommendations:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate recommendations',
    };
  }
}

/**
 * List active recommendations
 */
export async function listRecommendations(options?: {
  status?: string;
  type?: string;
  limit?: number;
  offset?: number;
}): Promise<ActionResponse<QueryRecommendation[]>> {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getQueryRecommendationService();

    const recommendations = await service.listRecommendations(orgId, user.id, options);

    return { success: true, data: recommendations };
  } catch (error) {
    console.error('Error listing recommendations:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list recommendations',
    };
  }
}

/**
 * Get similar high-performing queries
 */
export async function getSimilarQueries(
  queryId: string,
  limit?: number
): Promise<ActionResponse<SimilarQuery[]>> {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getQueryRecommendationService();

    const similarQueries = await service.getSimilarQueries(queryId, orgId, limit);

    return { success: true, data: similarQueries };
  } catch (error) {
    console.error('Error fetching similar queries:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch similar queries',
    };
  }
}

// =====================================================
// Interaction Tracking Actions
// =====================================================

/**
 * Record recommendation view
 */
export async function recordRecommendationView(
  recommendationId: string
): Promise<ActionResponse<void>> {
  try {
    await requireAuth();
    const service = getQueryRecommendationService();

    await service.recordInteraction(recommendationId, 'view');

    return { success: true };
  } catch (error) {
    console.error('Error recording view:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to record view',
    };
  }
}

/**
 * Record recommendation click
 */
export async function recordRecommendationClick(
  recommendationId: string
): Promise<ActionResponse<void>> {
  try {
    await requireAuth();
    const service = getQueryRecommendationService();

    await service.recordInteraction(recommendationId, 'click');

    return { success: true };
  } catch (error) {
    console.error('Error recording click:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to record click',
    };
  }
}

/**
 * Execute a recommendation (convert to actual query)
 */
export async function executeRecommendation(
  recommendationId: string
): Promise<ActionResponse<void>> {
  try {
    await requireAuth();
    const service = getQueryRecommendationService();

    await service.recordInteraction(recommendationId, 'execute');

    return { success: true };
  } catch (error) {
    console.error('Error executing recommendation:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to execute recommendation',
    };
  }
}

/**
 * Dismiss a recommendation
 */
export async function dismissRecommendation(
  recommendationId: string
): Promise<ActionResponse<void>> {
  try {
    await requireAuth();
    const service = getQueryRecommendationService();

    await service.recordInteraction(recommendationId, 'dismiss');

    return { success: true };
  } catch (error) {
    console.error('Error dismissing recommendation:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to dismiss recommendation',
    };
  }
}

// =====================================================
// Feedback Actions
// =====================================================

/**
 * Submit feedback on a recommendation
 */
export async function submitRecommendationFeedback(
  recommendationId: string,
  feedbackType: 'helpful' | 'not_helpful' | 'irrelevant' | 'already_tried',
  comment?: string
): Promise<ActionResponse<void>> {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getQueryRecommendationService();

    await service.submitFeedback(recommendationId, feedbackType, comment, orgId, user.id);

    return { success: true };
  } catch (error) {
    console.error('Error submitting feedback:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to submit feedback',
    };
  }
}

// =====================================================
// Statistics Actions
// =====================================================

/**
 * Get recommendation performance statistics
 */
export async function getRecommendationStats(
  days = 30
): Promise<ActionResponse<RecommendationStats>> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getQueryRecommendationService();

    const stats = await service.getRecommendationStats(orgId, days);

    return { success: true, data: stats };
  } catch (error) {
    console.error('Error fetching stats:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch statistics',
    };
  }
}

// =====================================================
// Preferences Actions
// =====================================================

/**
 * Get user recommendation preferences
 */
export async function getUserRecommendationPreferences(): Promise<
  ActionResponse<UserRecommendationPreferences | null>
> {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getQueryRecommendationService();

    const preferences = await service.getUserPreferences(user.id, orgId);

    return { success: true, data: preferences };
  } catch (error) {
    console.error('Error fetching preferences:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch preferences',
    };
  }
}

/**
 * Update user recommendation preferences
 */
export async function updateUserRecommendationPreferences(
  preferences: Partial<UserRecommendationPreferences>
): Promise<ActionResponse<UserRecommendationPreferences>> {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getQueryRecommendationService();

    const updated = await service.updateUserPreferences(user.id, orgId, preferences);

    return { success: true, data: updated };
  } catch (error) {
    console.error('Error updating preferences:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update preferences',
    };
  }
}

// =====================================================
// Maintenance Actions
// =====================================================

/**
 * Expire old recommendations
 * (This would typically run as a cron job)
 */
export async function expireOldRecommendations(): Promise<ActionResponse<number>> {
  try {
    await requireAuth();
    const service = getQueryRecommendationService();

    const expiredCount = await service.expireOldRecommendations();

    return { success: true, data: expiredCount };
  } catch (error) {
    console.error('Error expiring recommendations:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to expire recommendations',
    };
  }
}
