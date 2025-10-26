/**
 * Consultant Dashboard Service
 * Feature 9: Consultant Dashboard & Tools
 *
 * Manages multi-client dashboard, engagement tracking, and client summaries
 */

import { createClient } from '@supabase/supabase-js';
import type {
  ConsultantDashboard,
  ClientSummary,
  ServiceTier,
  EngagementUpdateInput,
} from '@/types/consultant-dashboard';
import { getLatestSnapshot } from './historical-trend-service';

// Initialize Supabase client for server-side operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/**
 * Calculate days since a date
 */
function daysSince(date: Date): number {
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

/**
 * Determine trend direction from snapshots
 */
function calculateScoreTrend(current: number, previous: number | null): 'up' | 'down' | 'stable' | 'unknown' {
  if (previous === null) {
    return 'unknown';
  }

  const threshold = 2; // 2 point threshold
  const change = current - previous;

  if (change > threshold) {
    return 'up';
  } else if (change < -threshold) {
    return 'down';
  } else {
    return 'stable';
  }
}

/**
 * Estimate service opportunity based on score and issues
 */
function estimateOpportunity(
  currentScore: number,
  criticalIssues: number,
  serviceTier: ServiceTier | null
): number {
  // Base opportunity on score gap to "excellent" (76+)
  const scoreGap = Math.max(0, 76 - currentScore);
  const baseOpportunity = scoreGap * 5000; // $5k per score point gap

  // Add for critical issues
  const issueOpportunity = criticalIssues * 25000; // $25k per critical issue

  // Apply tier multiplier
  let tierMultiplier = 1;
  if (serviceTier === 'enterprise') {
    tierMultiplier = 2.5;
  } else if (serviceTier === 'growth') {
    tierMultiplier = 1.5;
  }

  const total = (baseOpportunity + issueOpportunity) * tierMultiplier;

  // Cap at reasonable max
  return Math.min(total, 1500000); // Max $1.5M
}

/**
 * Fetch client engagement details
 */
async function fetchClientEngagements(consultantId: string) {
  const { data, error } = await supabase
    .from('client_engagements')
    .select(`
      *,
      organization:organizations(id, name, domain, created_at)
    `)
    .eq('consultant_id', consultantId)
    .order('last_activity_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch client engagements: ${error.message}`);
  }

  return data || [];
}

/**
 * Fetch previous month's AEO score for trend calculation
 */
async function getPreviousMonthScore(organizationId: string): Promise<number | null> {
  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

  const { data, error } = await supabase
    .from('aeo_score_snapshots')
    .select('overall')
    .eq('organization_id', organizationId)
    .lte('snapshot_date', oneMonthAgo.toISOString())
    .order('snapshot_date', { ascending: false })
    .limit(1)
    .single();

  if (error || !data) {
    return null;
  }

  return data.overall;
}

/**
 * Count assessment for organization
 */
async function countAssessments(organizationId: string): Promise<number> {
  const { count, error } = await supabase
    .from('aeo_score_snapshots')
    .select('*', { count: 'exact', head: true })
    .eq('organization_id', organizationId);

  if (error) {
    return 0;
  }

  return count || 0;
}

/**
 * Count critical issues and high-priority recommendations
 */
async function countIssuesAndRecommendations(organizationId: string): Promise<{
  criticalIssues: number;
  highPriorityRecommendations: number;
}> {
  // Count pending critical and high priority recommendations
  const { data, error } = await supabase
    .from('generated_recommendations')
    .select('priority')
    .eq('organization_id', organizationId)
    .in('status', ['pending', 'presented'])
    .in('priority', ['critical', 'high']);

  if (error || !data) {
    return { criticalIssues: 0, highPriorityRecommendations: 0 };
  }

  const criticalIssues = data.filter((r) => r.priority === 'critical').length;
  const highPriorityRecommendations = data.length;

  return { criticalIssues, highPriorityRecommendations };
}

/**
 * Build client summary from engagement data
 */
async function buildClientSummary(
  engagement: any,
  consultantId: string
): Promise<ClientSummary> {
  const organization = engagement.organization;

  // Get latest AEO score
  const latestSnapshot = await getLatestSnapshot(organization.id);

  let currentScore = null;
  let scoreTrend: 'up' | 'down' | 'stable' | 'unknown' = 'unknown';
  let monthOverMonthChange = 0;

  if (latestSnapshot) {
    currentScore = {
      overall: latestSnapshot.overall,
      visibility: latestSnapshot.visibility,
      contentReadiness: latestSnapshot.contentReadiness,
      dataQuality: latestSnapshot.dataQuality,
      aiOptimization: latestSnapshot.aiOptimization,
      status: latestSnapshot.status,
      lastAssessmentDate: latestSnapshot.snapshotDate,
    };

    // Get previous month score for trend
    const previousScore = await getPreviousMonthScore(organization.id);
    scoreTrend = calculateScoreTrend(latestSnapshot.overall, previousScore);
    monthOverMonthChange = previousScore !== null ? latestSnapshot.overall - previousScore : 0;
  }

  // Count assessments
  const assessmentCount = await countAssessments(organization.id);

  // Count issues and recommendations
  const { criticalIssues, highPriorityRecommendations } = await countIssuesAndRecommendations(organization.id);

  // Calculate days since last activity
  const lastActivityDate = new Date(engagement.last_activity_at);
  const daysSinceLastActivity = daysSince(lastActivityDate);

  // Estimate opportunity
  const estimatedOpportunity = currentScore
    ? estimateOpportunity(currentScore.overall, criticalIssues, engagement.service_tier)
    : 0;

  const summary: ClientSummary = {
    organizationId: organization.id,
    organizationName: organization.name,
    domain: organization.domain,
    consultantId,
    engagementStatus: engagement.engagement_status,
    serviceTier: engagement.service_tier,
    currentScore,
    scoreTrend,
    monthOverMonthChange,
    assessmentCount,
    lastActivityDate,
    daysSinceLastActivity,
    estimatedOpportunity,
    criticalIssuesCount: criticalIssues,
    highPriorityRecommendationsCount: highPriorityRecommendations,
    primaryContactName: engagement.primary_contact_name,
    primaryContactEmail: engagement.primary_contact_email,
    createdAt: new Date(engagement.created_at),
    updatedAt: new Date(engagement.updated_at),
  };

  return summary;
}

/**
 * Generate consultant dashboard
 *
 * @param consultantId User ID of the consultant
 * @returns Complete consultant dashboard with all client data
 */
export async function generateConsultantDashboard(consultantId: string): Promise<ConsultantDashboard> {
  // Get consultant user info
  const { data: consultantUser, error: userError } = await supabase.auth.admin.getUserById(consultantId);

  if (userError || !consultantUser) {
    throw new Error('Consultant not found');
  }

  // Fetch all client engagements
  const engagements = await fetchClientEngagements(consultantId);

  // Build client summaries
  const clientSummaries = await Promise.all(
    engagements.map((engagement) => buildClientSummary(engagement, consultantId))
  );

  // Calculate portfolio metrics
  const totalClients = clientSummaries.length;

  const clientsByStatus = {
    prospecting: clientSummaries.filter((c) => c.engagementStatus === 'prospecting').length,
    assessment: clientSummaries.filter((c) => c.engagementStatus === 'assessment').length,
    proposal: clientSummaries.filter((c) => c.engagementStatus === 'proposal').length,
    active: clientSummaries.filter((c) => c.engagementStatus === 'active').length,
    monitoring: clientSummaries.filter((c) => c.engagementStatus === 'monitoring').length,
    paused: clientSummaries.filter((c) => c.engagementStatus === 'paused').length,
    completed: clientSummaries.filter((c) => c.engagementStatus === 'completed').length,
    cancelled: clientSummaries.filter((c) => c.engagementStatus === 'cancelled').length,
  };

  const clientsByTier = {
    starter: clientSummaries.filter((c) => c.serviceTier === 'starter').length,
    growth: clientSummaries.filter((c) => c.serviceTier === 'growth').length,
    enterprise: clientSummaries.filter((c) => c.serviceTier === 'enterprise').length,
    unassigned: clientSummaries.filter((c) => c.serviceTier === null).length,
  };

  const totalPipelineValue = clientSummaries.reduce((sum, c) => sum + c.estimatedOpportunity, 0);

  const clientsWithScores = clientSummaries.filter((c) => c.currentScore !== null);
  const averageClientScore =
    clientsWithScores.length > 0
      ? clientsWithScores.reduce((sum, c) => sum + (c.currentScore?.overall || 0), 0) / clientsWithScores.length
      : 0;

  const clientsNeedingAttention = clientSummaries.filter((c) => c.daysSinceLastActivity >= 30).length;

  // Recent activity (last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recentAssessments = clientSummaries.filter(
    (c) => c.currentScore && c.currentScore.lastAssessmentDate >= sevenDaysAgo
  ).length;

  // Upcoming deadlines (placeholder - would need proposal/deadline tracking)
  const upcomingDeadlines = 0;

  const dashboard: ConsultantDashboard = {
    consultantId,
    consultantName: consultantUser.user.email || 'Unknown',
    consultantEmail: consultantUser.user.email || '',
    totalClients,
    clientsByStatus,
    clientsByTier,
    totalPipelineValue: Math.round(totalPipelineValue),
    averageClientScore: Math.round(averageClientScore),
    clientsNeedingAttention,
    recentAssessments,
    upcomingDeadlines,
    clients: clientSummaries,
    generatedAt: new Date(),
  };

  return dashboard;
}

/**
 * Update client engagement
 *
 * @param input Engagement update data
 * @returns Updated engagement
 */
export async function updateClientEngagement(input: EngagementUpdateInput) {
  const { organizationId, consultantId, status, serviceTier, primaryContactName, primaryContactEmail, notes } = input;

  // Build update object
  const updates: any = {
    updated_at: new Date().toISOString(),
    last_activity_at: new Date().toISOString(),
  };

  if (status) {
    updates.engagement_status = status;

    // Set engagement_started_at if moving to active
    if (status === 'active') {
      const { data: existing } = await supabase
        .from('client_engagements')
        .select('engagement_started_at')
        .eq('organization_id', organizationId)
        .single();

      if (existing && !existing.engagement_started_at) {
        updates.engagement_started_at = new Date().toISOString();
      }
    }
  }

  if (serviceTier !== undefined) {
    updates.service_tier = serviceTier;
  }

  if (primaryContactName !== undefined) {
    updates.primary_contact_name = primaryContactName;
  }

  if (primaryContactEmail !== undefined) {
    updates.primary_contact_email = primaryContactEmail;
  }

  if (notes !== undefined) {
    updates.consultant_notes = notes;
  }

  // Update engagement
  const { data, error } = await supabase
    .from('client_engagements')
    .update(updates)
    .eq('organization_id', organizationId)
    .eq('consultant_id', consultantId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update engagement: ${error.message}`);
  }

  return data;
}

/**
 * Assign consultant to organization (creates or updates engagement)
 *
 * @param organizationId Organization ID
 * @param consultantId User ID of consultant
 * @returns Created/updated engagement
 */
export async function assignConsultantToOrganization(organizationId: string, consultantId: string) {
  const { data, error } = await supabase
    .from('client_engagements')
    .upsert(
      {
        organization_id: organizationId,
        consultant_id: consultantId,
        engagement_status: 'prospecting',
        last_activity_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: 'organization_id',
      }
    )
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to assign consultant: ${error.message}`);
  }

  return data;
}
