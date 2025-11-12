/**
 * Server actions for content opportunities
 * P1-025: Content Creation Workflow
 */

'use server';

import {
  detectOpportunitiesFromQuery,
  getContentOpportunities,
  createContentOpportunity,
  updateContentOpportunity,
  getTasksForOpportunity,
  createTasksForOpportunity,
  createBriefFromOpportunity,
  type ContentOpportunity,
  type ContentTask,
} from '@/lib/services/content-opportunity-service';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { createClient } from '@/lib/supabase/server';

/**
 * Detect opportunities from a query
 */
export async function detectOpportunities(queryId: string): Promise<{
  success: boolean;
  data?: ContentOpportunity[];
  error?: string;
}> {
  try {
    const opportunities = await detectOpportunitiesFromQuery(queryId);
    return {
      success: true,
      data: opportunities,
    };
  } catch (error) {
    console.error('Error detecting opportunities:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to detect opportunities',
    };
  }
}

/**
 * Get all opportunities
 */
export async function getAllOpportunities(options?: {
  status?: 'open' | 'in_progress' | 'completed' | 'dismissed';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  opportunityType?: string;
}): Promise<{
  success: boolean;
  data?: ContentOpportunity[];
  error?: string;
}> {
  try {
    const opportunities = await getContentOpportunities(options);
    return {
      success: true,
      data: opportunities,
    };
  } catch (error) {
    console.error('Error getting opportunities:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get opportunities',
    };
  }
}

/**
 * Create opportunity
 */
export async function createOpportunity(
  opportunity: Omit<ContentOpportunity, 'id' | 'createdAt' | 'updatedAt' | 'organizationId' | 'createdBy'>
): Promise<{
  success: boolean;
  data?: ContentOpportunity;
  error?: string;
}> {
  try {
    const result = await createContentOpportunity(opportunity);
    if (!result) {
      return {
        success: false,
        error: 'Failed to create opportunity',
      };
    }
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('Error creating opportunity:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create opportunity',
    };
  }
}

/**
 * Update opportunity
 */
export async function updateOpportunity(
  opportunityId: string,
  updates: Partial<ContentOpportunity>
): Promise<{
  success: boolean;
  data?: ContentOpportunity;
  error?: string;
}> {
  try {
    const result = await updateContentOpportunity(opportunityId, updates);
    if (!result) {
      return {
        success: false,
        error: 'Failed to update opportunity',
      };
    }
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('Error updating opportunity:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update opportunity',
    };
  }
}

/**
 * Get tasks for opportunity
 */
export async function getOpportunityTasks(opportunityId: string): Promise<{
  success: boolean;
  data?: ContentTask[];
  error?: string;
}> {
  try {
    const tasks = await getTasksForOpportunity(opportunityId);
    return {
      success: true,
      data: tasks,
    };
  } catch (error) {
    console.error('Error getting tasks:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get tasks',
    };
  }
}

/**
 * Create tasks for opportunity
 */
export async function createOpportunityTasks(opportunityId: string): Promise<{
  success: boolean;
  data?: ContentTask[];
  error?: string;
}> {
  try {
    const tasks = await createTasksForOpportunity(opportunityId);
    return {
      success: true,
      data: tasks,
    };
  } catch (error) {
    console.error('Error creating tasks:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create tasks',
    };
  }
}

/**
 * Create brief from opportunity
 */
export async function createOpportunityBrief(opportunityId: string): Promise<{
  success: boolean;
  data?: string; // Brief ID
  error?: string;
}> {
  try {
    const briefId = await createBriefFromOpportunity(opportunityId);
    if (!briefId) {
      return {
        success: false,
        error: 'Failed to create brief',
      };
    }
    return {
      success: true,
      data: briefId,
    };
  } catch (error) {
    console.error('Error creating brief:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create brief',
    };
  }
}

/**
 * Assign or unassign a task to a user
 * P1-026: Task Assignment
 */
export async function assignTask(
  taskId: string,
  assignedTo: string | null
): Promise<{
  success: boolean;
  data?: ContentTask;
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Verify task exists and belongs to org
    const { data: task, error: taskError } = await supabase
      .from('content_tasks')
      .select('*')
      .eq('id', taskId)
      .eq('organization_id', orgId)
      .single();

    if (taskError || !task) {
      return {
        success: false,
        error: 'Task not found',
      };
    }

    // If assigning, verify user is in the organization
    if (assignedTo) {
      const { data: member, error: memberError } = await supabase
        .from('organization_members')
        .select('user_id')
        .eq('org_id', orgId)
        .eq('user_id', assignedTo)
        .single();

      if (memberError || !member) {
        return {
          success: false,
          error: 'User is not a member of this organization',
        };
      }
    }

    // Update task assignment
    const { data: updatedTask, error: updateError } = await supabase
      .from('content_tasks')
      .update({ assigned_to: assignedTo })
      .eq('id', taskId)
      .eq('organization_id', orgId)
      .select()
      .single();

    if (updateError) {
      return {
        success: false,
        error: updateError.message,
      };
    }

    // Fetch assignee name if assigned (P1-026)
    let assignedToName: string | undefined;
    if (updatedTask.assigned_to) {
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('full_name')
        .eq('id', updatedTask.assigned_to)
        .single();
      assignedToName = profile?.full_name || undefined;
    }

    return {
      success: true,
      data: {
        id: updatedTask.id,
        organizationId: updatedTask.organization_id,
        opportunityId: updatedTask.opportunity_id,
        title: updatedTask.title,
        description: updatedTask.description || undefined,
        taskType: updatedTask.task_type as any,
        assignedTo: updatedTask.assigned_to || undefined,
        assignedToName,
        status: updatedTask.status as any,
        priority: updatedTask.priority as any,
        dueDate: updatedTask.due_date || undefined,
        completedAt: updatedTask.completed_at || undefined,
        completedBy: updatedTask.completed_by || undefined,
        createdAt: updatedTask.created_at,
        updatedAt: updatedTask.updated_at,
      },
    };
  } catch (error) {
    console.error('Error assigning task:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to assign task',
    };
  }
}

/**
 * Get organization members for task assignment
 * P1-026: Task Assignment
 */
export async function getOrgMembersForAssignment(): Promise<{
  success: boolean;
  data?: Array<{ id: string; name: string; email?: string }>;
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('organization_members')
      .select(`
        user_id,
        user_profiles!user_id (
          full_name,
          avatar_url
        )
      `)
      .eq('org_id', orgId)
      .order('joined_at', { ascending: true });

    if (error) {
      return { success: false, error: error.message };
    }

    const members = (data || []).map((member: any) => ({
      id: member.user_id,
      name: member.user_profiles?.full_name || 'Unknown User',
      email: undefined, // Not accessible without admin
    }));

    return { success: true, data: members };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

