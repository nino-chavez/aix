/**
 * Brand Alert Service
 * Monitors brand mentions in AI responses and triggers notifications
 * P1-021: Brand Alerts
 * Stream 6: Notifications & Alerts
 */

import { createClient } from '@/lib/supabase/server';
import { createNotification } from './notification-service';

export interface BrandAlert {
  id: string;
  organizationId: string;
  createdBy: string;
  name: string;
  description?: string;
  brandKeywords: string[];
  competitorKeywords: string[];
  triggerOnMention: boolean;
  triggerOnRankingChange: boolean;
  triggerOnSentimentChange: boolean;
  minRankingChange: number;
  checkFrequency: string; // PostgreSQL interval
  lastCheckedAt?: string;
  nextCheckAt?: string;
  isActive: boolean;
  alertCount: number;
  lastAlertAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BrandAlertResult {
  id: string;
  alertId: string;
  organizationId: string;
  queryId?: string;
  queryText: string;
  brandMentioned: boolean;
  brandRanking?: number;
  competitorRankings: Record<string, number>;
  sentiment?: 'positive' | 'neutral' | 'negative';
  rankingChange?: number;
  newMention: boolean;
  notificationSent: boolean;
  notificationId?: string;
  checkedAt: string;
  createdAt: string;
}

/**
 * Create a new brand alert
 */
export async function createBrandAlert(params: {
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
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('brand_alerts')
    .insert({
      organization_id: params.organizationId,
      created_by: params.userId,
      name: params.name,
      description: params.description,
      brand_keywords: params.brandKeywords,
      competitor_keywords: params.competitorKeywords || [],
      trigger_on_mention: params.triggerOnMention ?? true,
      trigger_on_ranking_change: params.triggerOnRankingChange ?? true,
      trigger_on_sentiment_change: params.triggerOnSentimentChange ?? false,
      min_ranking_change: params.minRankingChange ?? 1,
      check_frequency: params.checkFrequency || '1 hour',
      next_check_at: new Date(),
    })
    .select()
    .single();

  if (error) throw error;

  return transformBrandAlert(data);
}

/**
 * Get brand alerts for an organization
 */
export async function getBrandAlerts(
  organizationId: string,
  options?: {
    activeOnly?: boolean;
  }
): Promise<BrandAlert[]> {
  const supabase = await createClient();

  let query = supabase
    .from('brand_alerts')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false });

  if (options?.activeOnly) {
    query = query.eq('is_active', true);
  }

  const { data, error } = await query;

  if (error) throw error;

  return data.map(transformBrandAlert);
}

/**
 * Get alerts due for checking
 */
export async function getAlertsDueForCheck(): Promise<BrandAlert[]> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('get_alerts_due_for_check');

  if (error) throw error;

  return data.map(transformBrandAlert);
}

/**
 * Update brand alert
 */
export async function updateBrandAlert(
  alertId: string,
  updates: Partial<Omit<BrandAlert, 'id' | 'organizationId' | 'createdBy' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const supabase = await createClient();

  await supabase
    .from('brand_alerts')
    .update({
      name: updates.name,
      description: updates.description,
      brand_keywords: updates.brandKeywords,
      competitor_keywords: updates.competitorKeywords,
      trigger_on_mention: updates.triggerOnMention,
      trigger_on_ranking_change: updates.triggerOnRankingChange,
      trigger_on_sentiment_change: updates.triggerOnSentimentChange,
      min_ranking_change: updates.minRankingChange,
      check_frequency: updates.checkFrequency,
      is_active: updates.isActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', alertId);
}

/**
 * Delete brand alert
 */
export async function deleteBrandAlert(alertId: string): Promise<void> {
  const supabase = await createClient();

  await supabase.from('brand_alerts').delete().eq('id', alertId);
}

/**
 * Check a brand alert against a query response
 */
export async function checkBrandAlert(
  alertId: string,
  queryId: string,
  queryText: string,
  responseText: string
): Promise<BrandAlertResult | null> {
  const supabase = await createClient();

  // Get the alert
  const { data: alert, error: alertError } = await supabase
    .from('brand_alerts')
    .select('*')
    .eq('id', alertId)
    .single();

  if (alertError || !alert) {
    console.error('Failed to get alert:', alertError);
    return null;
  }

  // Analyze the response for brand mentions
  const analysis = analyzeBrandMentions(
    responseText,
    alert.brand_keywords,
    alert.competitor_keywords
  );

  // Get previous result for comparison
  const { data: previousResults } = await supabase
    .from('brand_alert_results')
    .select('*')
    .eq('alert_id', alertId)
    .order('checked_at', { ascending: false })
    .limit(1);

  const previousResult = previousResults?.[0];

  // Calculate ranking change
  let rankingChange: number | undefined;
  let newMention = false;

  if (analysis.brandRanking) {
    if (previousResult?.brand_ranking) {
      rankingChange = previousResult.brand_ranking - analysis.brandRanking;
    } else {
      newMention = true;
    }
  }

  // Create alert result
  const { data: result, error: resultError } = await supabase
    .from('brand_alert_results')
    .insert({
      alert_id: alertId,
      organization_id: alert.organization_id,
      query_id: queryId,
      query_text: queryText,
      brand_mentioned: analysis.brandMentioned,
      brand_ranking: analysis.brandRanking,
      competitor_rankings: analysis.competitorRankings,
      sentiment: analysis.sentiment,
      ranking_change: rankingChange,
      new_mention: newMention,
    })
    .select()
    .single();

  if (resultError) {
    console.error('Failed to create alert result:', resultError);
    return null;
  }

  // Check if we should send a notification
  let shouldNotify = false;
  let notificationTitle = '';
  let notificationMessage = '';

  if (alert.trigger_on_mention && newMention) {
    shouldNotify = true;
    notificationTitle = `New Brand Mention: ${alert.name}`;
    notificationMessage = `Your brand was mentioned for the first time in response to: "${queryText}"`;
  } else if (
    alert.trigger_on_ranking_change &&
    rankingChange !== undefined &&
    Math.abs(rankingChange) >= alert.min_ranking_change
  ) {
    shouldNotify = true;
    const direction = rankingChange > 0 ? 'improved' : 'declined';
    notificationTitle = `Brand Ranking ${direction}: ${alert.name}`;
    notificationMessage = `Your brand ranking ${direction} by ${Math.abs(rankingChange)} positions in response to: "${queryText}"`;
  }

  // Send notification if needed
  if (shouldNotify) {
    try {
      const notification = await createNotification({
        organizationId: alert.organization_id,
        userId: alert.created_by,
        type: 'brand_mention',
        title: notificationTitle,
        message: notificationMessage,
        priority: newMention || Math.abs(rankingChange || 0) >= 3 ? 'high' : 'medium',
        relatedEntityType: 'brand_alert',
        relatedEntityId: alertId,
        actionUrl: `/dashboard/brands?alert=${alertId}`,
        metadata: {
          alertId,
          queryId,
          brandRanking: analysis.brandRanking,
          rankingChange,
          newMention,
        },
      });

      // Update result with notification ID
      await supabase
        .from('brand_alert_results')
        .update({
          notification_sent: true,
          notification_id: notification.id,
        })
        .eq('id', result.id);

      // Increment alert count
      await supabase.rpc('increment_alert_count', { p_alert_id: alertId });
    } catch (error) {
      console.error('Failed to create notification:', error);
    }
  }

  // Update alert next check time
  await supabase.rpc('update_alert_next_check', {
    p_alert_id: alertId,
    p_frequency: alert.check_frequency,
  });

  return transformBrandAlertResult(result);
}

/**
 * Get alert results for an alert
 */
export async function getAlertResults(
  alertId: string,
  options?: {
    limit?: number;
    offset?: number;
  }
): Promise<BrandAlertResult[]> {
  const supabase = await createClient();

  let query = supabase
    .from('brand_alert_results')
    .select('*')
    .eq('alert_id', alertId)
    .order('checked_at', { ascending: false });

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  if (options?.offset) {
    query = query.range(options.offset, options.offset + (options.limit || 20) - 1);
  }

  const { data, error } = await query;

  if (error) throw error;

  return data.map(transformBrandAlertResult);
}

/**
 * Get alert statistics
 */
export async function getAlertStatistics(alertId: string): Promise<{
  totalChecks: number;
  mentionsDetected: number;
  avgRanking: number | null;
  lastCheck: string | null;
}> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('get_alert_statistics', {
    p_alert_id: alertId,
  });

  if (error) throw error;

  return {
    totalChecks: data[0]?.total_checks || 0,
    mentionsDetected: data[0]?.mentions_detected || 0,
    avgRanking: data[0]?.avg_ranking || null,
    lastCheck: data[0]?.last_check || null,
  };
}

/**
 * Analyze brand mentions in response text
 */
function analyzeBrandMentions(
  responseText: string,
  brandKeywords: string[],
  competitorKeywords: string[]
): {
  brandMentioned: boolean;
  brandRanking?: number;
  competitorRankings: Record<string, number>;
  sentiment?: 'positive' | 'neutral' | 'negative';
} {
  const lowerResponse = responseText.toLowerCase();

  // Find all mentions with their positions
  const mentions: Array<{ keyword: string; position: number; isBrand: boolean }> = [];

  // Check brand keywords
  for (const keyword of brandKeywords) {
    const lowerKeyword = keyword.toLowerCase();
    const index = lowerResponse.indexOf(lowerKeyword);
    if (index !== -1) {
      mentions.push({ keyword, position: index, isBrand: true });
    }
  }

  // Check competitor keywords
  for (const keyword of competitorKeywords) {
    const lowerKeyword = keyword.toLowerCase();
    const index = lowerResponse.indexOf(lowerKeyword);
    if (index !== -1) {
      mentions.push({ keyword, position: index, isBrand: false });
    }
  }

  // Sort by position
  mentions.sort((a, b) => a.position - b.position);

  // Calculate rankings
  let brandRanking: number | undefined;
  const competitorRankings: Record<string, number> = {};

  mentions.forEach((mention, index) => {
    const ranking = index + 1;
    if (mention.isBrand && !brandRanking) {
      brandRanking = ranking;
    } else if (!mention.isBrand) {
      competitorRankings[mention.keyword] = ranking;
    }
  });

  // Simple sentiment analysis (can be enhanced with NLP)
  const sentiment = detectSentiment(responseText, brandKeywords);

  return {
    brandMentioned: brandRanking !== undefined,
    brandRanking,
    competitorRankings,
    sentiment,
  };
}

/**
 * Simple sentiment detection
 */
function detectSentiment(
  text: string,
  brandKeywords: string[]
): 'positive' | 'neutral' | 'negative' {
  // Find sentences containing brand keywords
  const sentences = text.split(/[.!?]+/);
  const brandSentences = sentences.filter((sentence) =>
    brandKeywords.some((keyword) => sentence.toLowerCase().includes(keyword.toLowerCase()))
  );

  if (brandSentences.length === 0) return 'neutral';

  // Simple sentiment word lists
  const positiveWords = [
    'excellent',
    'great',
    'best',
    'outstanding',
    'superior',
    'leading',
    'innovative',
    'quality',
    'reliable',
    'trusted',
    'recommended',
  ];
  const negativeWords = [
    'poor',
    'bad',
    'worst',
    'inferior',
    'unreliable',
    'problematic',
    'disappointing',
    'inadequate',
  ];

  let positiveCount = 0;
  let negativeCount = 0;

  brandSentences.forEach((sentence) => {
    const lowerSentence = sentence.toLowerCase();
    positiveWords.forEach((word) => {
      if (lowerSentence.includes(word)) positiveCount++;
    });
    negativeWords.forEach((word) => {
      if (lowerSentence.includes(word)) negativeCount++;
    });
  });

  if (positiveCount > negativeCount) return 'positive';
  if (negativeCount > positiveCount) return 'negative';
  return 'neutral';
}

function transformBrandAlert(data: any): BrandAlert {
  return {
    id: data.id,
    organizationId: data.organization_id,
    createdBy: data.created_by,
    name: data.name,
    description: data.description,
    brandKeywords: data.brand_keywords,
    competitorKeywords: data.competitor_keywords,
    triggerOnMention: data.trigger_on_mention,
    triggerOnRankingChange: data.trigger_on_ranking_change,
    triggerOnSentimentChange: data.trigger_on_sentiment_change,
    minRankingChange: data.min_ranking_change,
    checkFrequency: data.check_frequency,
    lastCheckedAt: data.last_checked_at,
    nextCheckAt: data.next_check_at,
    isActive: data.is_active,
    alertCount: data.alert_count,
    lastAlertAt: data.last_alert_at,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

function transformBrandAlertResult(data: any): BrandAlertResult {
  return {
    id: data.id,
    alertId: data.alert_id,
    organizationId: data.organization_id,
    queryId: data.query_id,
    queryText: data.query_text,
    brandMentioned: data.brand_mentioned,
    brandRanking: data.brand_ranking,
    competitorRankings: data.competitor_rankings || {},
    sentiment: data.sentiment,
    rankingChange: data.ranking_change,
    newMention: data.new_mention,
    notificationSent: data.notification_sent,
    notificationId: data.notification_id,
    checkedAt: data.checked_at,
    createdAt: data.created_at,
  };
}
