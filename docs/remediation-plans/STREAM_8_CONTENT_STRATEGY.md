# Stream 8: Content Strategy & Actionability

**Status:** Planning
**Priority:** P1 (High Priority)
**Estimated Duration:** 4-5 days
**Dependencies:** Requires existing content gap analysis features
**Assigned Agent:** Agent 8

## Overview

Stream 8 completes the content strategy workflow by connecting insights from AIQ to actionable content creation tasks, enabling users to turn competitive intelligence into content optimization actions.

## Features in Stream

### P1-025: Content Creation Workflow
- **Priority:** P1
- **Complexity:** High (10-15 hours)
- **Impact:** High - Limited actionability from insights
- **Note:** Builds on existing content gaps and briefs features

## Implementation Plan

### Day 1-2: Content Opportunities System

#### Database Schema
```sql
-- Content opportunities (derived from insights)
CREATE TABLE IF NOT EXISTS public.content_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Opportunity details
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  opportunity_type TEXT NOT NULL CHECK (opportunity_type IN (
    'missing_content',      -- No content for high-value query
    'outdated_content',     -- Existing content needs refresh
    'low_visibility',       -- Content exists but not visible to AI
    'competitor_advantage', -- Competitor outranking us
    'content_gap',          -- Missing topic coverage
    'optimization'          -- Content exists but needs optimization
  )),

  -- Source data
  source_type TEXT NOT NULL, -- 'query', 'competitive_benchmark', 'citation_analysis'
  source_id UUID,
  related_query_text TEXT,

  -- Competitive context
  our_ranking INTEGER,        -- Our current position (null if not mentioned)
  competitor_rankings JSONB,  -- {competitor: ranking}
  target_ranking INTEGER,     -- Desired ranking

  -- Recommended actions
  recommended_actions TEXT[] DEFAULT '{}',
  keywords_to_target TEXT[] DEFAULT '{}',
  content_type_suggestions TEXT[] DEFAULT '{}', -- 'blog_post', 'doc', 'guide', etc.

  -- Priority
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  estimated_impact TEXT, -- 'low', 'medium', 'high'
  estimated_effort TEXT, -- 'low', 'medium', 'high'

  -- Workflow
  status TEXT DEFAULT 'open' CHECK (status IN (
    'open',           -- Newly identified
    'in_progress',    -- Work in progress
    'completed',      -- Opportunity addressed
    'dismissed'       -- Marked as not relevant
  )),
  assigned_to UUID REFERENCES auth.users(id),
  due_date DATE,

  -- Tracking
  content_brief_id UUID REFERENCES public.content_briefs(id),
  created_content_url TEXT,
  completion_notes TEXT,
  completed_at TIMESTAMP WITH TIME ZONE,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Content tasks (action items for opportunities)
CREATE TABLE IF NOT EXISTS public.content_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  opportunity_id UUID NOT NULL REFERENCES public.content_opportunities(id) ON DELETE CASCADE,

  -- Task details
  title TEXT NOT NULL,
  description TEXT,
  task_type TEXT NOT NULL CHECK (task_type IN (
    'research',
    'write_content',
    'optimize_content',
    'create_schema',
    'add_citations',
    'publish',
    'promote'
  )),

  -- Assignment
  assigned_to UUID REFERENCES auth.users(id),
  status TEXT DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'completed', 'blocked')),
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),

  -- Tracking
  due_date DATE,
  completed_at TIMESTAMP WITH TIME ZONE,
  completed_by UUID REFERENCES auth.users(id),

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS policies
ALTER TABLE public.content_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own org opportunities"
  ON public.content_opportunities
  FOR SELECT
  USING (organization_id = current_setting('app.current_organization_id', true)::UUID);

CREATE POLICY "Users can manage own org opportunities"
  ON public.content_opportunities
  FOR ALL
  USING (organization_id = current_setting('app.current_organization_id', true)::UUID);

CREATE POLICY "Users can view own org tasks"
  ON public.content_tasks
  FOR SELECT
  USING (organization_id = current_setting('app.current_organization_id', true)::UUID);

CREATE POLICY "Users can manage own org tasks"
  ON public.content_tasks
  FOR ALL
  USING (organization_id = current_setting('app.current_organization_id', true)::UUID);

-- Indexes
CREATE INDEX idx_opportunities_org ON public.content_opportunities(organization_id);
CREATE INDEX idx_opportunities_status ON public.content_opportunities(status);
CREATE INDEX idx_opportunities_priority ON public.content_opportunities(priority);
CREATE INDEX idx_opportunities_assigned ON public.content_opportunities(assigned_to);
CREATE INDEX idx_tasks_opportunity ON public.content_tasks(opportunity_id);
CREATE INDEX idx_tasks_assigned ON public.content_tasks(assigned_to);
CREATE INDEX idx_tasks_status ON public.content_tasks(status);
```

#### Content Opportunity Service
```typescript
// lib/services/content-opportunity-service.ts
import { createClient } from '@/lib/supabase/server';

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
  estimatedImpact?: string;
  estimatedEffort?: string;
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
  taskType: 'research' | 'write_content' | 'optimize_content' | 'create_schema' | 'add_citations' | 'publish' | 'promote';
  assignedTo?: string;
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
  queryId: string,
  organizationId: string,
  userId: string
): Promise<ContentOpportunity[]> {
  const supabase = await createClient();

  // Fetch query with responses and citations
  const { data: query, error } = await supabase
    .from('llm_queries')
    .select(`
      id,
      query_text,
      llm_responses (
        provider,
        response_text,
        citations (url, domain, title)
      )
    `)
    .eq('id', queryId)
    .single();

  if (error || !query) {
    throw new Error('Query not found');
  }

  const opportunities: ContentOpportunity[] = [];

  // Analyze responses for brand mentions
  const brandMentions = analyzeBrandMentions(query.llm_responses);

  // If brand not mentioned -> missing_content opportunity
  if (!brandMentions.mentioned) {
    opportunities.push({
      id: crypto.randomUUID(),
      organizationId,
      createdBy: userId,
      title: `Missing content for: "${query.query_text}"`,
      description: `Your brand was not mentioned by any AI model for this query. Consider creating content targeting this topic.`,
      opportunityType: 'missing_content',
      sourceType: 'query',
      sourceId: queryId,
      relatedQueryText: query.query_text,
      ourRanking: null,
      competitorRankings: brandMentions.competitorRankings,
      targetRanking: 1,
      recommendedActions: [
        'Create comprehensive content addressing this query',
        'Optimize for AI visibility with structured data',
        'Build authoritative backlinks',
      ],
      keywordsToTarget: extractKeywords(query.query_text),
      contentTypeSuggestions: ['blog_post', 'guide', 'documentation'],
      priority: 'high',
      estimatedImpact: 'high',
      estimatedEffort: 'medium',
      status: 'open',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as ContentOpportunity);
  }

  // If brand mentioned but ranking low -> optimization opportunity
  if (brandMentions.mentioned && brandMentions.ranking > 3) {
    opportunities.push({
      id: crypto.randomUUID(),
      organizationId,
      createdBy: userId,
      title: `Improve ranking for: "${query.query_text}"`,
      description: `Your brand is mentioned but ranks #${brandMentions.ranking}. Optimize content to improve positioning.`,
      opportunityType: 'optimization',
      sourceType: 'query',
      sourceId: queryId,
      relatedQueryText: query.query_text,
      ourRanking: brandMentions.ranking,
      competitorRankings: brandMentions.competitorRankings,
      targetRanking: Math.max(1, brandMentions.ranking - 2),
      recommendedActions: [
        'Enhance existing content with more depth',
        'Add authoritative citations',
        'Improve content structure and schema markup',
      ],
      keywordsToTarget: extractKeywords(query.query_text),
      contentTypeSuggestions: ['content_update', 'schema_optimization'],
      priority: 'medium',
      estimatedImpact: 'medium',
      estimatedEffort: 'low',
      status: 'open',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as ContentOpportunity);
  }

  return opportunities;
}

/**
 * Create content opportunity manually
 */
export async function createContentOpportunity(
  opportunity: Omit<ContentOpportunity, 'id' | 'createdAt' | 'updatedAt'>
): Promise<ContentOpportunity> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('content_opportunities')
    .insert({
      organization_id: opportunity.organizationId,
      created_by: opportunity.createdBy,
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
}

/**
 * Create content brief from opportunity
 */
export async function createBriefFromOpportunity(
  opportunityId: string,
  userId: string
): Promise<string> {
  const supabase = await createClient();

  // Get opportunity details
  const { data: opportunity, error: oppError } = await supabase
    .from('content_opportunities')
    .select('*')
    .eq('id', opportunityId)
    .single();

  if (oppError || !opportunity) {
    throw new Error('Opportunity not found');
  }

  // Create content brief
  const { data: brief, error: briefError } = await supabase
    .from('content_briefs')
    .insert({
      organization_id: opportunity.organization_id,
      created_by: userId,
      title: opportunity.title,
      target_query: opportunity.related_query_text,
      key_topics: opportunity.keywords_to_target,
      content_type: opportunity.content_type_suggestions[0] || 'blog_post',
      priority: opportunity.priority,
      status: 'draft',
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
      updated_at: new Date().toISOString(),
    })
    .eq('id', opportunityId);

  return brief.id;
}

/**
 * Create tasks for opportunity
 */
export async function createTasksForOpportunity(
  opportunityId: string,
  organizationId: string
): Promise<ContentTask[]> {
  const supabase = await createClient();

  // Get opportunity details
  const { data: opportunity, error } = await supabase
    .from('content_opportunities')
    .select('*')
    .eq('id', opportunityId)
    .single();

  if (error || !opportunity) {
    throw new Error('Opportunity not found');
  }

  // Generate tasks based on opportunity type
  const tasks = generateTasksForOpportunityType(opportunity.opportunity_type);

  const { data: createdTasks, error: taskError } = await supabase
    .from('content_tasks')
    .insert(
      tasks.map(task => ({
        organization_id: organizationId,
        opportunity_id: opportunityId,
        title: task.title,
        description: task.description,
        task_type: task.taskType,
        priority: task.priority,
      }))
    )
    .select();

  if (taskError) throw taskError;

  return createdTasks.map(transformTask);
}

function analyzeBrandMentions(responses: any[]): {
  mentioned: boolean;
  ranking: number | null;
  competitorRankings: Record<string, number>;
} {
  // TODO: Implement proper brand mention analysis
  return {
    mentioned: false,
    ranking: null,
    competitorRankings: {},
  };
}

function extractKeywords(query: string): string[] {
  // Simple keyword extraction
  return query.split(' ').filter(word => word.length > 3);
}

function generateTasksForOpportunityType(type: string): Array<{
  title: string;
  description: string;
  taskType: string;
  priority: string;
}> {
  const taskTemplates: Record<string, Array<any>> = {
    missing_content: [
      { title: 'Research topic and competitors', taskType: 'research', priority: 'high' },
      { title: 'Create content outline', taskType: 'write_content', priority: 'high' },
      { title: 'Write comprehensive content', taskType: 'write_content', priority: 'high' },
      { title: 'Add schema markup', taskType: 'create_schema', priority: 'medium' },
      { title: 'Publish and promote', taskType: 'publish', priority: 'medium' },
    ],
    optimization: [
      { title: 'Audit existing content', taskType: 'research', priority: 'medium' },
      { title: 'Optimize content structure', taskType: 'optimize_content', priority: 'high' },
      { title: 'Add authoritative citations', taskType: 'add_citations', priority: 'medium' },
      { title: 'Update schema markup', taskType: 'create_schema', priority: 'low' },
    ],
  };

  return taskTemplates[type] || [];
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
    description: data.description,
    taskType: data.task_type,
    assignedTo: data.assigned_to,
    status: data.status,
    priority: data.priority,
    dueDate: data.due_date,
    completedAt: data.completed_at,
    completedBy: data.completed_by,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}
```

### Day 3-5: Content Workflow UI

#### Opportunities Dashboard
```typescript
// app/dashboard/content-opportunities/page.tsx
import { ContentOpportunitiesBoard } from '@/components/content-strategy/ContentOpportunitiesBoard';

export default async function ContentOpportunitiesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Content Opportunities</h1>
        <p className="text-muted-foreground mt-2">
          Turn AI insights into actionable content strategy
        </p>
      </div>

      <ContentOpportunitiesBoard />
    </div>
  );
}
```

#### Opportunity Board Component (Kanban-style)
```typescript
// components/content-strategy/ContentOpportunitiesBoard.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreVertical, Plus, FileText, CheckCircle } from 'lucide-react';
import type { ContentOpportunity } from '@/lib/services/content-opportunity-service';

const STATUS_COLUMNS = [
  { id: 'open', label: 'Open', icon: FileText },
  { id: 'in_progress', label: 'In Progress', icon: FileText },
  { id: 'completed', label: 'Completed', icon: CheckCircle },
] as const;

export function ContentOpportunitiesBoard() {
  const [opportunities, setOpportunities] = useState<ContentOpportunity[]>([]);
  const [loading, setLoading] = useState(true);

  // Load opportunities
  useEffect(() => {
    loadOpportunities();
  }, []);

  const loadOpportunities = async () => {
    // TODO: Fetch opportunities
    setLoading(false);
  };

  return (
    <div className="grid grid-cols-3 gap-6">
      {STATUS_COLUMNS.map(column => {
        const Icon = column.icon;
        const columnOpportunities = opportunities.filter(
          opp => opp.status === column.id
        );

        return (
          <div key={column.id} className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon className="h-5 w-5" />
                <h3 className="font-semibold">{column.label}</h3>
                <Badge variant="secondary">{columnOpportunities.length}</Badge>
              </div>
              {column.id === 'open' && (
                <Button size="sm" variant="ghost">
                  <Plus className="h-4 w-4" />
                </Button>
              )}
            </div>

            <div className="space-y-3">
              {columnOpportunities.map(opp => (
                <OpportunityCard key={opp.id} opportunity={opp} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function OpportunityCard({ opportunity }: { opportunity: ContentOpportunity }) {
  return (
    <Card className="cursor-pointer hover:border-primary transition-colors">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base line-clamp-2">
            {opportunity.title}
          </CardTitle>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Create Brief</DropdownMenuItem>
              <DropdownMenuItem>Assign</DropdownMenuItem>
              <DropdownMenuItem>Mark Complete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground line-clamp-2">
          {opportunity.description}
        </p>

        <div className="flex flex-wrap gap-2">
          <Badge variant={
            opportunity.priority === 'urgent' ? 'destructive' :
            opportunity.priority === 'high' ? 'default' :
            'secondary'
          }>
            {opportunity.priority}
          </Badge>
          {opportunity.ourRanking && (
            <Badge variant="outline">
              Rank #{opportunity.ourRanking}
            </Badge>
          )}
        </div>

        {opportunity.recommendedActions.length > 0 && (
          <div className="text-xs text-muted-foreground">
            {opportunity.recommendedActions.length} recommended actions
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

## Testing Requirements

### Content Opportunities Tests
- [ ] Opportunities detected from queries
- [ ] Manual opportunity creation works
- [ ] Opportunity status updates
- [ ] Task generation works correctly
- [ ] Brief creation from opportunity
- [ ] RLS policies enforce org isolation

### Workflow Tests
- [ ] Kanban board displays opportunities
- [ ] Drag-and-drop status changes
- [ ] Assignment functionality
- [ ] Task completion tracking
- [ ] Integration with content briefs

## Files Modified/Created

### Created
- `supabase/migrations/20251207040000_create_content_opportunities.sql`
- `lib/services/content-opportunity-service.ts`
- `app/dashboard/content-opportunities/page.tsx`
- `app/dashboard/content-opportunities/[id]/page.tsx`
- `components/content-strategy/ContentOpportunitiesBoard.tsx`
- `components/content-strategy/OpportunityCard.tsx`
- `components/content-strategy/CreateOpportunityDialog.tsx`
- `components/content-strategy/TaskList.tsx`

### Modified
- `components/dashboard/analytics/QueryDetailView.tsx` (add "Create Opportunity" button)
- `app/dashboard/layout.tsx` (add content opportunities nav link)

## Success Criteria

- [ ] Content opportunities auto-detected from queries
- [ ] Kanban board shows opportunities by status
- [ ] Users can create briefs from opportunities
- [ ] Task management for each opportunity
- [ ] Assignment and tracking functionality
- [ ] Integration with existing content features
- [ ] All tests pass
- [ ] Build succeeds with no errors

## Coordination Notes

**Dependencies:**
- Requires existing content gaps and briefs features (already implemented)

**Integration Points:**
- QueryDetailView: Add "Create Opportunity" action
- Content briefs: Link from opportunities

**No conflicts** with other streams:
- Stream 8 builds on existing content features
- Adds new workflow layer on top
