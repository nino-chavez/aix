'use server';

/**
 * Brand Management Actions
 *
 * Server actions for managing brand definitions and analyzing brand mentions.
 */

import { revalidatePath } from 'next/cache';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { createClient } from '@/lib/supabase/server';
import { getBrandMentionService } from '@/lib/services/brand-mention-service';

// =====================================================
// Types
// =====================================================

export interface CreateBrandInput {
  brand_name: string;
  aliases?: string[];
  is_your_brand?: boolean;
  is_competitor?: boolean;
  category?: string;
  domain?: string;
  description?: string;
}

export interface UpdateBrandInput {
  brand_name?: string;
  aliases?: string[];
  is_your_brand?: boolean;
  is_competitor?: boolean;
  category?: string;
  domain?: string;
  description?: string;
  client_engagement_id?: string | null; // Allow reassigning to different engagement
}

export interface BrandPerformanceMetric {
  brandId: string;
  brandName: string;
  isYourBrand: boolean;
  isCompetitor: boolean;
  mentionCount: number;
  mentionPrevious: number;
  mentionDelta: number;
  citationCount: number;
  citationPrevious: number;
  citationDelta: number;
  shareOfVoice: number;
  avgSentiment: number;
  alertsOpen: number;
}

// =====================================================
// Brand CRUD Actions
// =====================================================

/**
 * Get all brands for the organization
 * Optionally filter by client engagement
 */
export async function getBrands(options?: {
  clientEngagementId?: string | null;
}) {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    let query = supabase
      .from('brand_definitions')
      .select('*')
      .eq('org_id', orgId)
      .eq('is_active', true);

    // Filter by client engagement if provided
    if (options?.clientEngagementId) {
      query = query.eq('client_engagement_id', options.clientEngagementId);
    }

    const { data, error } = await query.order('brand_name', { ascending: true });

    if (error) throw error;

    return { success: true, data };
  } catch (error) {
    console.error('Error fetching brands:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch brands',
    };
  }
}

/**
 * Get a single brand by ID
 */
export async function getBrandById(brandId: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('brand_definitions')
      .select('*')
      .eq('id', brandId)
      .eq('org_id', orgId)
      .single();

    if (error) throw error;

    return { success: true, data };
  } catch (error) {
    console.error('Error fetching brand:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch brand',
    };
  }
}

/**
 * Create a new brand
 * Requires: admin or editor role
 */
export async function createBrand(input: CreateBrandInput) {
  try {
    const { userId, orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can create brands',
      };
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from('brand_definitions')
      .insert({
        org_id: orgId,
        brand_name: input.brand_name,
        aliases: input.aliases || [],
        is_your_brand: input.is_your_brand || false,
        is_competitor: input.is_competitor || false,
        category: input.category,
        domain: input.domain,
        description: input.description,
        created_by: userId,
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath('/dashboard/brands');

    return { success: true, data };
  } catch (error) {
    console.error('Error creating brand:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create brand',
    };
  }
}

/**
 * Update a brand
 * Requires: admin or editor role
 */
export async function updateBrand(brandId: string, input: UpdateBrandInput) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can update brands',
      };
    }

    const supabase = await createClient();

    // Build update object explicitly to handle client_engagement_id
    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    
    if (input.brand_name !== undefined) updateData.brand_name = input.brand_name;
    if (input.aliases !== undefined) updateData.aliases = input.aliases;
    if (input.is_your_brand !== undefined) updateData.is_your_brand = input.is_your_brand;
    if (input.is_competitor !== undefined) updateData.is_competitor = input.is_competitor;
    if (input.category !== undefined) updateData.category = input.category;
    if (input.domain !== undefined) updateData.domain = input.domain;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.client_engagement_id !== undefined) {
      updateData.client_engagement_id = input.client_engagement_id;
    }

    const { data, error } = await supabase
      .from('brand_definitions')
      .update(updateData)
      .eq('id', brandId)
      .eq('org_id', orgId)
      .select()
      .single();

    if (error) throw error;

    revalidatePath('/dashboard/brands');

    return { success: true, data };
  } catch (error) {
    console.error('Error updating brand:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update brand',
    };
  }
}

/**
 * Reassign one or more brands to a different client engagement
 * Requires: admin or editor role
 */
export async function reassignBrandsToEngagement(
  brandIds: string[],
  clientEngagementId: string | null
): Promise<{
  success: boolean;
  data?: { reassigned: number };
  error?: string;
}> {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can reassign brands',
      };
    }

    if (brandIds.length === 0) {
      return {
        success: false,
        error: 'No brands provided',
      };
    }

    const supabase = await createClient();

    // Verify engagement belongs to org (if not null)
    if (clientEngagementId) {
      const { data: engagement, error: engError } = await supabase
        .from('client_engagements')
        .select('id')
        .eq('id', clientEngagementId)
        .eq('org_id', orgId)
        .single();

      if (engError || !engagement) {
        return {
          success: false,
          error: 'Client engagement not found or access denied',
        };
      }
    }

    // Update brands
    const { data, error } = await supabase
      .from('brand_definitions')
      .update({ client_engagement_id: clientEngagementId })
      .in('id', brandIds)
      .eq('org_id', orgId)
      .select('id');

    if (error) throw error;

    revalidatePath('/dashboard/brands');
    revalidatePath('/dashboard/clients');

    return {
      success: true,
      data: { reassigned: data?.length || 0 },
    };
  } catch (error) {
    console.error('Error reassigning brands:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to reassign brands',
    };
  }
}

/**
 * Delete a brand
 * Requires: admin role
 */
export async function deleteBrand(brandId: string) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin') {
      return {
        success: false,
        error: 'Only admins can delete brands',
      };
    }

    const supabase = await createClient();

    const { error } = await supabase
      .from('brand_definitions')
      .delete()
      .eq('id', brandId)
      .eq('org_id', orgId);

    if (error) throw error;

    revalidatePath('/dashboard/brands');

    return { success: true };
  } catch (error) {
    console.error('Error deleting brand:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete brand',
    };
  }
}

// =====================================================
// Brand Analysis Actions
// =====================================================

/**
 * Get brand visibility score
 */
export async function getBrandVisibilityScore(
  brandId: string,
  startDate?: Date,
  endDate?: Date
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getBrandMentionService();

    const score = await service.getBrandVisibilityScore(
      brandId,
      orgId,
      startDate,
      endDate
    );

    return { success: true, data: score };
  } catch (error) {
    console.error('Error getting visibility score:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to get visibility score',
    };
  }
}

/**
 * Get brand mention trends
 */
export async function getBrandMentionTrends(
  brandId: string,
  interval: 'day' | 'week' | 'month' = 'day',
  startDate?: Date,
  endDate?: Date
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getBrandMentionService();

    const trends = await service.getMentionTrends(
      brandId,
      orgId,
      interval,
      startDate,
      endDate
    );

    return { success: true, data: trends };
  } catch (error) {
    console.error('Error getting mention trends:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to get mention trends',
    };
  }
}

/**
 * Get top brands by visibility
 */
export async function getTopBrands(
  limit = 10,
  startDate?: Date,
  endDate?: Date
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getBrandMentionService();

    const brands = await service.getTopBrands(orgId, limit, startDate, endDate);

    return { success: true, data: brands };
  } catch (error) {
    console.error('Error getting top brands:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to get top brands',
    };
  }
}

/**
 * Get brand mentions for a specific brand
 */
export async function getBrandMentions(
  brandId: string,
  limit = 50,
  offset = 0
) {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error, count } = await supabase
      .from('brand_mentions')
      .select('*, llm_responses(query_text, provider)', { count: 'exact' })
      .eq('org_id', orgId)
      .eq('brand_id', brandId)
      .order('extracted_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return { success: true, data, count: count || 0 };
  } catch (error) {
    console.error('Error fetching brand mentions:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to fetch mentions',
    };
  }
}

/**
 * Backfill brand mentions for existing responses
 * Requires: admin or editor role
 */
export async function backfillBrandMentions(limit = 100) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can backfill mentions',
      };
    }

    const service = getBrandMentionService();
    const processedCount = await service.backfillMentions(orgId, limit);

    revalidatePath('/dashboard/brands');

    return {
      success: true,
      data: { processed: processedCount },
    };
  } catch (error) {
    console.error('Error backfilling mentions:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to backfill mentions',
    };
  }
}

/**
 * Get brand statistics
 */
export async function getBrandStats() {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Get counts
    const [brandsResult, mentionsResult, yourBrandResult, competitorResult] =
      await Promise.all([
        supabase
          .from('brand_definitions')
          .select('id', { count: 'exact', head: true })
          .eq('org_id', orgId),
        supabase
          .from('brand_mentions')
          .select('id', { count: 'exact', head: true })
          .eq('org_id', orgId),
        supabase
          .from('brand_definitions')
          .select('id', { count: 'exact', head: true })
          .eq('org_id', orgId)
          .eq('is_your_brand', true),
        supabase
          .from('brand_definitions')
          .select('id', { count: 'exact', head: true })
          .eq('org_id', orgId)
          .eq('is_competitor', true),
      ]);

    // Get sentiment breakdown
    const { data: sentimentData } = await supabase
      .from('brand_mentions')
      .select('sentiment')
      .eq('org_id', orgId);

    const sentimentCounts = {
      positive: 0,
      neutral: 0,
      negative: 0,
      mixed: 0,
    };

    sentimentData?.forEach((item) => {
      if (item.sentiment in sentimentCounts) {
        sentimentCounts[item.sentiment as keyof typeof sentimentCounts]++;
      }
    });

    const { data: performanceData } = await supabase.rpc(
      'get_brand_performance_metrics',
      {
        p_org_id: orgId,
        p_limit: 100,
      }
    );

    const performance = Array.isArray(performanceData) ? performanceData : [];

    const totalCurrentMentions = performance.reduce(
      (sum, item: any) => sum + Number(item.mention_count || 0),
      0
    );
    const totalPreviousMentions = performance.reduce(
      (sum, item: any) => sum + Number(item.mention_previous || 0),
      0
    );
    const yourShareOfVoice = performance
      .filter((item: any) => item.is_your_brand)
      .reduce((sum, item: any) => sum + Number(item.share_of_voice || 0), 0);
    const competitorShareOfVoice = performance
      .filter((item: any) => item.is_competitor)
      .reduce((sum, item: any) => sum + Number(item.share_of_voice || 0), 0);
    const totalAlertsOpen = performance.reduce(
      (sum, item: any) => sum + Number(item.alerts_open || 0),
      0
    );

    return {
      success: true,
      data: {
        total_brands: brandsResult.count || 0,
        total_mentions: mentionsResult.count || 0,
        mentions_previous: totalPreviousMentions,
        your_brands: yourBrandResult.count || 0,
        competitors: competitorResult.count || 0,
        sentiment_breakdown: sentimentCounts,
        share_of_voice: {
          your_brands: Math.round(yourShareOfVoice * 100) / 100,
          competitors: Math.round(competitorShareOfVoice * 100) / 100,
        },
        alerts_open: totalAlertsOpen,
        performance_sample: performance.slice(0, 5),
        total_mentions_current_period: totalCurrentMentions,
      },
    };
  } catch (error) {
    console.error('Error fetching brand stats:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch stats',
    };
  }
}

/**
 * Get detailed brand performance metrics
 */
export async function getBrandPerformanceMetrics(
  limit = 10,
  startDate?: Date,
  endDate?: Date
): Promise<{ success: boolean; data?: BrandPerformanceMetric[]; error?: string }> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('get_brand_performance_metrics', {
      p_org_id: orgId,
      p_limit: limit,
      p_start_date: startDate ? startDate.toISOString() : undefined,
      p_end_date: endDate ? endDate.toISOString() : undefined,
    });

    if (error) {
      throw error;
    }

    const metrics: BrandPerformanceMetric[] = (data || []).map((item: any) => {
      const mentionCount = Number(item.mention_count || 0);
      const mentionPrevious = Number(item.mention_previous || 0);
      const citationCount = Number(item.citation_count || 0);
      const citationPrevious = Number(item.citation_previous || 0);

      const mentionDelta = mentionPrevious === 0
        ? (mentionCount > 0 ? 100 : 0)
        : ((mentionCount - mentionPrevious) / mentionPrevious) * 100;
      const citationDelta = citationPrevious === 0
        ? (citationCount > 0 ? 100 : 0)
        : ((citationCount - citationPrevious) / citationPrevious) * 100;

      return {
        brandId: item.brand_id,
        brandName: item.brand_name,
        isYourBrand: item.is_your_brand,
        isCompetitor: item.is_competitor,
        mentionCount,
        mentionPrevious,
        mentionDelta,
        citationCount,
        citationPrevious,
        citationDelta,
        shareOfVoice: Number(item.share_of_voice || 0),
        avgSentiment: Number(item.avg_sentiment || 0),
        alertsOpen: Number(item.alerts_open || 0),
      };
    });

    return { success: true, data: metrics };
  } catch (error) {
    console.error('Error fetching brand performance metrics:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to fetch brand performance metrics',
    };
  }
}
