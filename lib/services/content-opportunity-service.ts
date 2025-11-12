/**
 * Content Opportunity Service
 * Detects content opportunities from query results and brand mentions
 * P1-025: Content Creation Workflow
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';

export interface ContentOpportunity {
  id: string;
  organizationId: string;
  createdBy: string;
  title: string;
  description: string;
  opportunityType:
    | 'missing_content'
    | 'outdated_content'
    | 'low_visibility'
    | 'competitor_advantage'
    | 'content_gap'
    | 'optimization';
  sourceType: 'query' | 'competitive_benchmark' | 'citation_analysis';
  sourceId?: string;
  relatedQueryText?: string;
  ourRanking?: number;
  competitorRankings: Record<string, number>;
  targetRanking?: number;
  recommendedActions: string[];
  keywordsToTarget: string[];
  contentTypeSuggestions: string[];
  priority: 'low' | 'medium' | 'high' | 'urgent';
  estimatedImpact?: 'low' | 'medium' | 'high';
  estimatedEffort?: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'completed' | 'dismissed';
  assignedTo?: string;
  dueDate?: string;
  contentBriefId?: string;
  createdContentUrl?: string;
  completionNotes?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContentTask {
  id: string;
  organizationId: string;
  opportunityId: string;
  title: string;
  description?: string;
  taskType:
    | 'research'
    | 'write_content'
    | 'optimize_content'
    | 'create_schema'
    | 'add_citations'
    | 'publish'
    | 'promote';
  assignedTo?: string;
  assignedToName?: string; // P1-026: Task Assignment - name of assigned user
  status: 'todo' | 'in_progress' | 'completed' | 'blocked';
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  completedAt?: string;
  completedBy?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Detect content opportunities from query results
 */
export async function detectOpportunitiesFromQuery(
  queryId: string
): Promise<ContentOpportunity[]> {
  try {
    const { userId, orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Fetch query with responses and citations
    const { data: query, error: queryError } = await supabase
      .from('llm_queries')
      .select(
        `
        id,
        query_text,
        org_id,
        llm_responses (
          id,
          provider,
          response_text,
          citations (
            id,
            url,
            domain,
            title
          )
        )
      `
      )
      .eq('id', queryId)
      .single();

    if (queryError || !query) {
      throw new Error('Query not found');
    }

    // Get brand definitions for this org
    const { data: brands } = await supabase
      .from('brand_definitions')
      .select('*')
      .eq('org_id', orgId);

    const yourBrands = (brands || []).filter((b) => b.is_your_brand);
    const competitors = (brands || []).filter((b) => b.is_competitor);

    if (yourBrands.length === 0) {
      // No brands defined, create a generic missing content opportunity
      return [
        createMissingContentOpportunity(
          orgId,
          userId,
          queryId,
          query.query_text,
          []
        ),
      ];
    }

    const opportunities: ContentOpportunity[] = [];

    // Analyze responses for brand mentions
    const responses = query.llm_responses || [];
    const allBrandNames = [
      ...yourBrands.map((b) => b.brand_name),
      ...yourBrands.flatMap((b) => b.aliases || []),
    ];

    // Check if any of our brands are mentioned
    let yourBrandMentioned = false;
    let yourBrandRanking: number | null = null;
    const competitorRankings: Record<string, number> = {};

    responses.forEach((response: any) => {
      const responseText = response.response_text?.toLowerCase() || '';
      let position = 1;

      // Simple brand mention detection (case-insensitive)
      for (const brand of allBrandNames) {
        const brandLower = brand.toLowerCase();
        if (responseText.includes(brandLower)) {
          yourBrandMentioned = true;
          // Estimate ranking based on position in response
          const index = responseText.indexOf(brandLower);
          if (!yourBrandRanking || index < yourBrandRanking) {
            yourBrandRanking = position;
          }
          break;
        }
      }

      // Check competitor mentions
      competitors.forEach((competitor) => {
        const compNames = [competitor.brand_name, ...(competitor.aliases || [])];
        for (const compName of compNames) {
          if (responseText.includes(compName.toLowerCase())) {
            competitorRankings[competitor.brand_name] = position;
            position++;
          }
        }
      });
    });

    // If brand not mentioned -> missing_content opportunity
    if (!yourBrandMentioned) {
      opportunities.push(
        createMissingContentOpportunity(
          orgId,
          userId,
          queryId,
          query.query_text,
          Object.keys(competitorRankings)
        )
      );
    }

    // If brand mentioned but ranking low -> optimization opportunity
    if (yourBrandMentioned && yourBrandRanking && yourBrandRanking > 3) {
      opportunities.push(
        createOptimizationOpportunity(
          orgId,
          userId,
          queryId,
          query.query_text,
          yourBrandRanking,
          competitorRankings
        )
      );
    }

    return opportunities;
  } catch (error) {
    console.error('Error detecting opportunities from query:', error);
    throw error;
  }
}

/**
 * Create missing content opportunity
 */
function createMissingContentOpportunity(
  orgId: string,
  userId: string,
  queryId: string,
  queryText: string,
  competitorNames: string[]
): ContentOpportunity {
  const keywords = extractKeywords(queryText);
  const competitorContext =
    competitorNames.length > 0
      ? ` Competitors mentioned: ${competitorNames.join(', ')}.`
      : '';

  return {
    id: crypto.randomUUID(),
    organizationId: orgId,
    createdBy: userId,
    title: `Missing content for: "${queryText}"`,
    description: `Your brand was not mentioned by any AI model for this query. Consider creating content targeting this topic.${competitorContext}`,
    opportunityType: 'missing_content',
    sourceType: 'query',
    sourceId: queryId,
    relatedQueryText: queryText,
    ourRanking: undefined,
    competitorRankings: {},
    targetRanking: 1,
    recommendedActions: [
      'Create comprehensive content addressing this query',
      'Optimize for AI visibility with structured data',
      'Build authoritative backlinks',
      'Target relevant keywords in content',
    ],
    keywordsToTarget: keywords,
    contentTypeSuggestions: ['blog_post', 'guide', 'documentation'],
    priority: 'high',
    estimatedImpact: 'high',
    estimatedEffort: 'medium',
    status: 'open',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Create optimization opportunity
 */
function createOptimizationOpportunity(
  orgId: string,
  userId: string,
  queryId: string,
  queryText: string,
  currentRanking: number,
  competitorRankings: Record<string, number>
): ContentOpportunity {
  const keywords = extractKeywords(queryText);

  return {
    id: crypto.randomUUID(),
    organizationId: orgId,
    createdBy: userId,
    title: `Improve ranking for: "${queryText}"`,
    description: `Your brand is mentioned but ranks #${currentRanking}. Optimize content to improve positioning and visibility.`,
    opportunityType: 'optimization',
    sourceType: 'query',
    sourceId: queryId,
    relatedQueryText: queryText,
    ourRanking: currentRanking,
    competitorRankings,
    targetRanking: Math.max(1, currentRanking - 2),
    recommendedActions: [
      'Enhance existing content with more depth',
      'Add authoritative citations',
      'Improve content structure and schema markup',
      'Update content with latest information',
    ],
    keywordsToTarget: keywords,
    contentTypeSuggestions: ['content_update', 'schema_optimization'],
    priority: 'medium',
    estimatedImpact: 'medium',
    estimatedEffort: 'low',
    status: 'open',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Extract keywords from query text
 */
function extractKeywords(query: string): string[] {
  // Simple keyword extraction - remove common stop words
  const stopWords = new Set([
    'what',
    'are',
    'the',
    'how',
    'do',
    'i',
    'is',
    'a',
    'an',
    'for',
    'to',
    'of',
    'and',
    'or',
    'but',
    'in',
    'on',
    'at',
    'by',
    'with',
    'from',
    'as',
    'be',
    'have',
    'has',
    'had',
    'was',
    'were',
    'been',
    'being',
    'this',
    'that',
    'these',
    'those',
  ]);

  return query
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length > 3 && !stopWords.has(word))
    .slice(0, 10); // Limit to 10 keywords
}

/**
 * Get all opportunities for the organization
 */
export async function getContentOpportunities(options?: {
  status?: 'open' | 'in_progress' | 'completed' | 'dismissed';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  opportunityType?: string;
}): Promise<ContentOpportunity[]> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    let query = supabase
      .from('content_opportunities')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });

    if (options?.status) {
      query = query.eq('status', options.status);
    }

    if (options?.priority) {
      query = query.eq('priority', options.priority);
    }

    if (options?.opportunityType) {
      query = query.eq('opportunity_type', options.opportunityType);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []).map(transformOpportunity);
  } catch (error) {
    console.error('Error getting content opportunities:', error);
    return [];
  }
}

/**
 * Create content opportunity manually
 */
export async function createContentOpportunity(
  opportunity: Omit<ContentOpportunity, 'id' | 'createdAt' | 'updatedAt' | 'organizationId' | 'createdBy'>
): Promise<ContentOpportunity | null> {
  try {
    const { userId, orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('content_opportunities')
      .insert({
        organization_id: orgId,
        created_by: userId,
        title: opportunity.title,
        description: opportunity.description,
        opportunity_type: opportunity.opportunityType,
        source_type: opportunity.sourceType,
        source_id: opportunity.sourceId,
        related_query_text: opportunity.relatedQueryText,
        our_ranking: opportunity.ourRanking,
        competitor_rankings: opportunity.competitorRankings,
        target_ranking: opportunity.targetRanking,
        recommended_actions: opportunity.recommendedActions,
        keywords_to_target: opportunity.keywordsToTarget,
        content_type_suggestions: opportunity.contentTypeSuggestions,
        priority: opportunity.priority,
        estimated_impact: opportunity.estimatedImpact,
        estimated_effort: opportunity.estimatedEffort,
        status: opportunity.status,
        assigned_to: opportunity.assignedTo,
        due_date: opportunity.dueDate,
      })
      .select()
      .single();

    if (error) throw error;

    return transformOpportunity(data);
  } catch (error) {
    console.error('Error creating content opportunity:', error);
    return null;
  }
}

/**
 * Update opportunity
 */
export async function updateContentOpportunity(
  opportunityId: string,
  updates: Partial<ContentOpportunity>
): Promise<ContentOpportunity | null> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const updateData: any = {};

    if (updates.title !== undefined) updateData.title = updates.title;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.priority !== undefined) updateData.priority = updates.priority;
    if (updates.assignedTo !== undefined) updateData.assigned_to = updates.assignedTo;
    if (updates.dueDate !== undefined) updateData.due_date = updates.dueDate;
    if (updates.completionNotes !== undefined)
      updateData.completion_notes = updates.completionNotes;
    if (updates.createdContentUrl !== undefined)
      updateData.created_content_url = updates.createdContentUrl;
    if (updates.contentBriefId !== undefined)
      updateData.content_brief_id = updates.contentBriefId;

    if (updates.status === 'completed' && !updateData.completed_at) {
      updateData.completed_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from('content_opportunities')
      .update(updateData)
      .eq('id', opportunityId)
      .eq('organization_id', orgId)
      .select()
      .single();

    if (error) throw error;

    return transformOpportunity(data);
  } catch (error) {
    console.error('Error updating content opportunity:', error);
    return null;
  }
}

/**
 * Get tasks for an opportunity
 */
export async function getTasksForOpportunity(
  opportunityId: string
): Promise<ContentTask[]> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Get tasks with assignee profile info (P1-026)
    const { data, error } = await supabase
      .from('content_tasks')
      .select(`
        *,
        assigned_to_user:user_profiles!assigned_to (
          full_name,
          avatar_url
        )
      `)
      .eq('opportunity_id', opportunityId)
      .eq('organization_id', orgId)
      .order('created_at', { ascending: true });

    if (error) throw error;

    return (data || []).map(transformTask);
  } catch (error) {
    console.error('Error getting tasks for opportunity:', error);
    return [];
  }
}

/**
 * Create tasks for opportunity
 */
export async function createTasksForOpportunity(
  opportunityId: string
): Promise<ContentTask[]> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Get opportunity details
    const { data: opportunity, error: oppError } = await supabase
      .from('content_opportunities')
      .select('*')
      .eq('id', opportunityId)
      .eq('organization_id', orgId)
      .single();

    if (oppError || !opportunity) {
      throw new Error('Opportunity not found');
    }

    // Generate tasks based on opportunity type
    const taskTemplates = generateTasksForOpportunityType(opportunity.opportunity_type);

    const { data: createdTasks, error: taskError } = await supabase
      .from('content_tasks')
      .insert(
        taskTemplates.map((task) => ({
          organization_id: orgId,
          opportunity_id: opportunityId,
          title: task.title,
          description: task.description,
          task_type: task.taskType,
          priority: task.priority,
        }))
      )
      .select();

    if (taskError) throw taskError;

    return (createdTasks || []).map(transformTask);
  } catch (error) {
    console.error('Error creating tasks for opportunity:', error);
    return [];
  }
}

/**
 * Generate task templates for opportunity type
 */
function generateTasksForOpportunityType(
  type: string
): Array<{
  title: string;
  description: string;
  taskType: string;
  priority: string;
}> {
  const taskTemplates: Record<string, Array<any>> = {
    missing_content: [
      {
        title: 'Research topic and competitors',
        description: 'Understand the query, target audience, and competitor content',
        taskType: 'research',
        priority: 'high',
      },
      {
        title: 'Create content outline',
        description: 'Develop comprehensive outline covering key topics',
        taskType: 'write_content',
        priority: 'high',
      },
      {
        title: 'Write comprehensive content',
        description: 'Create in-depth content addressing the query',
        taskType: 'write_content',
        priority: 'high',
      },
      {
        title: 'Add schema markup',
        description: 'Implement structured data for better AI visibility',
        taskType: 'create_schema',
        priority: 'medium',
      },
      {
        title: 'Publish and promote',
        description: 'Publish content and share across channels',
        taskType: 'publish',
        priority: 'medium',
      },
    ],
    optimization: [
      {
        title: 'Audit existing content',
        description: 'Review current content for gaps and improvement areas',
        taskType: 'research',
        priority: 'medium',
      },
      {
        title: 'Optimize content structure',
        description: 'Improve headings, formatting, and readability',
        taskType: 'optimize_content',
        priority: 'high',
      },
      {
        title: 'Add authoritative citations',
        description: 'Include relevant citations and references',
        taskType: 'add_citations',
        priority: 'medium',
      },
      {
        title: 'Update schema markup',
        description: 'Enhance structured data markup',
        taskType: 'create_schema',
        priority: 'low',
      },
    ],
  };

  return taskTemplates[type] || [];
}

/**
 * Create content brief from opportunity
 */
export async function createBriefFromOpportunity(
  opportunityId: string
): Promise<string | null> {
  try {
    const { userId, orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Get opportunity details
    const { data: opportunity, error: oppError } = await supabase
      .from('content_opportunities')
      .select('*')
      .eq('id', opportunityId)
      .eq('organization_id', orgId)
      .single();

    if (oppError || !opportunity) {
      throw new Error('Opportunity not found');
    }

    // Map content type suggestions to content_format enum
    const mapContentTypeToFormat = (type: string): 'article' | 'guide' | 'faq' | 'comparison' | 'howto' | 'listicle' => {
      const typeLower = type.toLowerCase();
      if (typeLower.includes('guide')) return 'guide';
      if (typeLower.includes('faq')) return 'faq';
      if (typeLower.includes('comparison') || typeLower.includes('compare')) return 'comparison';
      if (typeLower.includes('howto') || typeLower.includes('how-to') || typeLower.includes('how to')) return 'howto';
      if (typeLower.includes('list') || typeLower.includes('listicle')) return 'listicle';
      return 'article'; // Default to article
    };

    const firstContentType = opportunity.content_type_suggestions?.[0] || 'blog_post';
    const contentFormat = mapContentTypeToFormat(firstContentType);

    // Create content brief
    const { data: brief, error: briefError } = await supabase
      .from('content_briefs')
      .insert({
        organization_id: orgId,
        created_by: userId,
        target_query: opportunity.related_query_text || opportunity.title,
        key_topics: opportunity.keywords_to_target || [],
        content_format: contentFormat,
        priority_score:
          opportunity.priority === 'urgent'
            ? 90
            : opportunity.priority === 'high'
            ? 70
            : opportunity.priority === 'medium'
            ? 50
            : 30,
        status: 'draft',
        word_count_min: 800,
        word_count_max: 2000,
        funnel_stage: 'awareness',
      })
      .select('id')
      .single();

    if (briefError) throw briefError;

    // Link brief to opportunity
    await supabase
      .from('content_opportunities')
      .update({
        content_brief_id: brief.id,
        status: 'in_progress',
      })
      .eq('id', opportunityId);

    return brief.id;
  } catch (error) {
    console.error('Error creating brief from opportunity:', error);
    return null;
  }
}

function transformOpportunity(data: any): ContentOpportunity {
  return {
    id: data.id,
    organizationId: data.organization_id,
    createdBy: data.created_by,
    title: data.title,
    description: data.description,
    opportunityType: data.opportunity_type,
    sourceType: data.source_type,
    sourceId: data.source_id,
    relatedQueryText: data.related_query_text,
    ourRanking: data.our_ranking,
    competitorRankings: data.competitor_rankings || {},
    targetRanking: data.target_ranking,
    recommendedActions: data.recommended_actions || [],
    keywordsToTarget: data.keywords_to_target || [],
    contentTypeSuggestions: data.content_type_suggestions || [],
    priority: data.priority,
    estimatedImpact: data.estimated_impact,
    estimatedEffort: data.estimated_effort,
    status: data.status,
    assignedTo: data.assigned_to,
    dueDate: data.due_date,
    contentBriefId: data.content_brief_id,
    createdContentUrl: data.created_content_url,
    completionNotes: data.completion_notes,
    completedAt: data.completed_at,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

function transformTask(data: any): ContentTask {
  return {
    id: data.id,
    organizationId: data.organization_id,
    opportunityId: data.opportunity_id,
    title: data.title,
    description: data.description || undefined,
    taskType: data.task_type,
    assignedTo: data.assigned_to || undefined,
    assignedToName: data.assigned_to_user?.full_name || undefined, // P1-026
    status: data.status,
    priority: data.priority,
    dueDate: data.due_date || undefined,
    completedAt: data.completed_at || undefined,
    completedBy: data.completed_by || undefined,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

