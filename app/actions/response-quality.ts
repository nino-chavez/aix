/**
 * Server actions for response quality scoring
 * P1-018: Response Quality Scoring
 */

'use server';

import { requireAuth } from '@/lib/auth/server-auth';
import {
  calculateResponseQuality,
  calculateBulkResponseQuality,
  type ResponseQualityScore,
} from '@/lib/services/response-quality-service';

// Re-export type for components
export type { ResponseQualityScore };

/**
 * Get response quality score for a single response
 */
export async function getResponseQuality(responseId: string): Promise<{
  success: boolean;
  data?: ResponseQualityScore;
  error?: string;
}> {
  try {
    await requireAuth();
    const quality = await calculateResponseQuality(responseId);
    return {
      success: true,
      data: quality,
    };
  } catch (error) {
    console.error('Get response quality error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to calculate response quality',
    };
  }
}

/**
 * Get quality scores for multiple responses
 */
export async function getBulkResponseQuality(responseIds: string[]): Promise<{
  success: boolean;
  data?: Record<string, ResponseQualityScore>; // Record for serialization
  error?: string;
}> {
  try {
    await requireAuth();

    if (!responseIds || responseIds.length === 0) {
      return {
        success: true,
        data: {},
      };
    }

    const qualityScores = await calculateBulkResponseQuality(responseIds);
    // Convert Map to plain object for serialization
    const data: Record<string, ResponseQualityScore> = {};
    qualityScores.forEach((score, id) => {
      data[id] = score;
    });
    
    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error('Get bulk response quality error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to calculate response quality',
    };
  }
}

