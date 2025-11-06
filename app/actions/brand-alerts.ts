'use server';

/**
 * Server Actions for Brand Alert Operations
 * Wraps brand alert service functions for client component use
 * P1-021: Brand Alerts
 * Stream 6: Notifications & Alerts
 */

import { revalidatePath } from 'next/cache';
import {
  createBrandAlert,
  getBrandAlerts,
  updateBrandAlert,
  deleteBrandAlert,
  getAlertResults,
  getAlertStatistics,
  checkBrandAlert,
  type BrandAlert,
  type BrandAlertResult,
} from '@/lib/services/brand-alert-service';

export async function createBrandAlertAction(params: {
  organizationId: string;
  userId: string;
  name: string;
  description?: string;
  brandKeywords: string[];
  competitorKeywords?: string[];
  triggerOnMention?: boolean;
  triggerOnRankingChange?: boolean;
  triggerOnSentimentChange?: boolean;
  minRankingChange?: number;
  checkFrequency?: string;
}): Promise<BrandAlert> {
  const alert = await createBrandAlert(params);
  revalidatePath('/dashboard/brands');
  return alert;
}

export async function getBrandAlertsAction(
  organizationId: string,
  options?: {
    activeOnly?: boolean;
  }
): Promise<BrandAlert[]> {
  return await getBrandAlerts(organizationId, options);
}

export async function updateBrandAlertAction(
  alertId: string,
  updates: Partial<Omit<BrandAlert, 'id' | 'organizationId' | 'createdBy' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  await updateBrandAlert(alertId, updates);
  revalidatePath('/dashboard/brands');
}

export async function deleteBrandAlertAction(alertId: string): Promise<void> {
  await deleteBrandAlert(alertId);
  revalidatePath('/dashboard/brands');
}

export async function checkBrandAlertAction(
  alertId: string,
  queryId: string,
  queryText: string,
  responseText: string
): Promise<BrandAlertResult | null> {
  return await checkBrandAlert(alertId, queryId, queryText, responseText);
}

export async function getAlertResultsAction(
  alertId: string,
  options?: {
    limit?: number;
    offset?: number;
  }
): Promise<BrandAlertResult[]> {
  return await getAlertResults(alertId, options);
}

export async function getAlertStatisticsAction(alertId: string): Promise<{
  totalChecks: number;
  mentionsDetected: number;
  avgRanking: number | null;
  lastCheck: string | null;
}> {
  return await getAlertStatistics(alertId);
}
