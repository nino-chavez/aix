/**
 * Server Actions for Budget Management
 * Handles budget configuration, alerts, and enforcement
 */

'use server';

import type { LLMProvider } from '@/lib/api/llm-client-base';
import { getEnhancedServiceRoleClient } from '@/lib/supabase/enhanced-service-client';
import { getServerSupabase } from '@/lib/supabase/server-client';
import { requireAuth } from '@/lib/auth/server-auth';
import { checkAndTriggerAlerts, checkAllBudgetsForAlerts } from '@/lib/services/budget-alert-trigger';

// ============================================================================
// Types
// ============================================================================

export type BudgetScope = 'organization' | 'workspace' | 'user' | 'provider';
export type BudgetPeriod = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annual';
export type EnforcementMode = 'hard' | 'soft';

export interface Budget {
  id: string;
  scope: BudgetScope;
  scopeId?: string;
  provider?: LLMProvider;
  period: BudgetPeriod;
  amountUsd: number;
  enforcementMode: EnforcementMode;
  alertAt50: boolean;
  alertAt80: boolean;
  alertAt90: boolean;
  alertAt100: boolean;
  emailAlerts: boolean;
  slackAlerts: boolean;
  slackWebhookUrl?: string;
  isActive: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetConsumption {
  budgetId: string;
  currentSpend: number;
  budgetAmount: number;
  percentageConsumed: number;
  status: 'ok' | 'caution' | 'warning' | 'exceeded';
  periodStart: string;
  periodEnd: string;
}

export interface CreateBudgetParams {
  scope: BudgetScope;
  scopeId?: string;
  provider?: LLMProvider;
  period: BudgetPeriod;
  amountUsd: number;
  enforcementMode?: EnforcementMode;
  alertThresholds?: {
    at50?: boolean;
    at80?: boolean;
    at90?: boolean;
    at100?: boolean;
  };
  emailAlerts?: boolean;
  slackAlerts?: boolean;
  slackWebhookUrl?: string;
}

export interface UpdateBudgetParams {
  budgetId: string;
  amountUsd?: number;
  enforcementMode?: EnforcementMode;
  alertThresholds?: {
    at50?: boolean;
    at80?: boolean;
    at90?: boolean;
    at100?: boolean;
  };
  emailAlerts?: boolean;
  slackAlerts?: boolean;
  slackWebhookUrl?: string;
  isActive?: boolean;
}

// ============================================================================
// Server Actions
// ============================================================================

/**
 * Create a new budget
 */
export async function createBudget(
  params: CreateBudgetParams
): Promise<{
  success: boolean;
  budgetId?: string;
  error?: string;
}> {
  try {
    // Require authentication
    const user = await requireAuth();

    const supabase = getServerSupabase();

    // Validate scope-specific requirements
    if (params.scope === 'provider' && !params.provider) {
      return {
        success: false,
        error: 'Provider is required for provider-scoped budgets',
      };
    }

    if (params.scope !== 'provider' && !params.scopeId) {
      return {
        success: false,
        error: `Scope ID is required for ${params.scope}-scoped budgets`,
      };
    }

    // Insert budget
    const { data, error } = await supabase
      .from('budgets')
      .insert({
        scope: params.scope,
        scope_id: params.scopeId,
        provider: params.provider,
        period: params.period,
        amount_usd: params.amountUsd,
        enforcement_mode: params.enforcementMode || 'soft',
        alert_at_50: params.alertThresholds?.at50 ?? true,
        alert_at_80: params.alertThresholds?.at80 ?? true,
        alert_at_90: params.alertThresholds?.at90 ?? true,
        alert_at_100: params.alertThresholds?.at100 ?? true,
        email_alerts: params.emailAlerts ?? true,
        slack_alerts: params.slackAlerts ?? false,
        slack_webhook_url: params.slackWebhookUrl,
        created_by: user.id,
      })
      .select('id')
      .single();

    if (error) {
      throw new Error(`Database insert failed: ${error.message}`);
    }

    return {
      success: true,
      budgetId: data.id,
    };
  } catch (error) {
    console.error('Create budget error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create budget',
    };
  }
}

/**
 * Get all budgets with consumption data
 */
export async function getBudgets(params?: {
  scope?: BudgetScope;
  scopeId?: string;
  includeInactive?: boolean;
}): Promise<{
  success: boolean;
  budgets?: Array<Budget & { consumption: BudgetConsumption }>;
  error?: string;
}> {
  try {
    // Require authentication
    await requireAuth();

    const supabase = getServerSupabase();

    // Build query
    let query = supabase
      .from('budgets')
      .select('*')
      .order('created_at', { ascending: false });

    if (params?.scope) {
      query = query.eq('scope', params.scope);
    }

    if (params?.scopeId) {
      query = query.eq('scope_id', params.scopeId);
    }

    if (!params?.includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data: budgets, error } = await query;

    if (error) {
      throw new Error(`Database query failed: ${error.message}`);
    }

    if (!budgets || budgets.length === 0) {
      return {
        success: true,
        budgets: [],
      };
    }

    // Calculate consumption for each budget
    const budgetsWithConsumption = await Promise.all(
      budgets.map(async (budget) => {
        const consumption = await calculateBudgetConsumption(budget.id);

        return {
          id: budget.id,
          scope: budget.scope as BudgetScope,
          scopeId: budget.scope_id,
          provider: budget.provider as LLMProvider | undefined,
          period: budget.period as BudgetPeriod,
          amountUsd: Number(budget.amount_usd),
          enforcementMode: budget.enforcement_mode as EnforcementMode,
          alertAt50: budget.alert_at_50,
          alertAt80: budget.alert_at_80,
          alertAt90: budget.alert_at_90,
          alertAt100: budget.alert_at_100,
          emailAlerts: budget.email_alerts,
          slackAlerts: budget.slack_alerts,
          slackWebhookUrl: budget.slack_webhook_url,
          isActive: budget.is_active,
          createdBy: budget.created_by,
          createdAt: budget.created_at,
          updatedAt: budget.updated_at,
          consumption,
        };
      })
    );

    return {
      success: true,
      budgets: budgetsWithConsumption,
    };
  } catch (error) {
    console.error('Get budgets error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get budgets',
    };
  }
}

/**
 * Update an existing budget
 */
export async function updateBudget(
  params: UpdateBudgetParams
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    // Require authentication
    await requireAuth();

    const supabase = getServerSupabase();

    const updateData: Record<string, unknown> = {};

    if (params.amountUsd !== undefined) updateData.amount_usd = params.amountUsd;
    if (params.enforcementMode !== undefined)
      updateData.enforcement_mode = params.enforcementMode;
    if (params.alertThresholds?.at50 !== undefined)
      updateData.alert_at_50 = params.alertThresholds.at50;
    if (params.alertThresholds?.at80 !== undefined)
      updateData.alert_at_80 = params.alertThresholds.at80;
    if (params.alertThresholds?.at90 !== undefined)
      updateData.alert_at_90 = params.alertThresholds.at90;
    if (params.alertThresholds?.at100 !== undefined)
      updateData.alert_at_100 = params.alertThresholds.at100;
    if (params.emailAlerts !== undefined) updateData.email_alerts = params.emailAlerts;
    if (params.slackAlerts !== undefined) updateData.slack_alerts = params.slackAlerts;
    if (params.slackWebhookUrl !== undefined)
      updateData.slack_webhook_url = params.slackWebhookUrl;
    if (params.isActive !== undefined) updateData.is_active = params.isActive;

    const { error } = await supabase
      .from('budgets')
      .update(updateData)
      .eq('id', params.budgetId);

    if (error) {
      throw new Error(`Database update failed: ${error.message}`);
    }

    return {
      success: true,
    };
  } catch (error) {
    console.error('Update budget error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update budget',
    };
  }
}

/**
 * Delete a budget
 */
export async function deleteBudget(budgetId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    // Require authentication
    await requireAuth();

    const supabase = getServerSupabase();

    const { error } = await supabase.from('budgets').delete().eq('id', budgetId);

    if (error) {
      throw new Error(`Database delete failed: ${error.message}`);
    }

    return {
      success: true,
    };
  } catch (error) {
    console.error('Delete budget error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete budget',
    };
  }
}

/**
 * Calculate budget consumption for a specific budget
 */
async function calculateBudgetConsumption(budgetId: string): Promise<BudgetConsumption> {
  const supabase = getServerSupabase();

  // Get budget details
  const { data: budget, error: budgetError } = await supabase
    .from('budgets')
    .select('*')
    .eq('id', budgetId)
    .single();

  if (budgetError || !budget) {
    throw new Error('Budget not found');
  }

  // Get period boundaries
  const { data: periodData, error: periodError } = await supabase.rpc(
    'get_period_boundaries',
    {
      period_type: budget.period,
    }
  );

  if (periodError || !periodData || periodData.length === 0) {
    throw new Error('Failed to calculate period boundaries');
  }

  const { period_start, period_end } = periodData[0];

  // Calculate spend based on scope
  let query = supabase
    .from('cost_tracking')
    .select('cost_usd')
    .gte('created_at', period_start)
    .lt('created_at', period_end);

  switch (budget.scope) {
    case 'organization':
      query = query.eq('org_id', budget.scope_id);
      break;
    case 'workspace':
      query = query.eq('workspace_id', budget.scope_id);
      break;
    case 'user':
      query = query.eq('user_id', budget.scope_id);
      break;
    case 'provider':
      query = query.eq('provider', budget.provider);
      break;
  }

  const { data: costs, error: costsError } = await query;

  if (costsError) {
    throw new Error('Failed to calculate spend');
  }

  const currentSpend = costs?.reduce((sum, c) => sum + Number(c.cost_usd), 0) || 0;
  const budgetAmount = Number(budget.amount_usd);
  const percentageConsumed = budgetAmount > 0 ? (currentSpend / budgetAmount) * 100 : 0;

  const status: 'ok' | 'caution' | 'warning' | 'exceeded' =
    percentageConsumed >= 100
      ? 'exceeded'
      : percentageConsumed >= 90
      ? 'warning'
      : percentageConsumed >= 80
      ? 'caution'
      : 'ok';

  return {
    budgetId,
    currentSpend,
    budgetAmount,
    percentageConsumed,
    status,
    periodStart: period_start,
    periodEnd: period_end,
  };
}

/**
 * Check if a query would exceed budget limits
 */
export async function checkBudgetBeforeQuery(params: {
  estimatedCost: number;
  userId: string;
  provider: LLMProvider;
  workspaceId?: string;
  orgId?: string;
}): Promise<{
  allowed: boolean;
  warning?: string;
  exceededBudgets?: Array<{
    budgetId: string;
    scope: BudgetScope;
    enforcementMode: EnforcementMode;
    currentSpend: number;
    limit: number;
    estimatedTotal: number;
  }>;
}> {
  try {
    const supabase = getServerSupabase();

    // Get all active budgets that might apply
    const { data: budgets, error } = await supabase
      .from('budgets')
      .select('*')
      .eq('is_active', true);

    if (error || !budgets) {
      // If we can't check budgets, allow the query (fail open)
      return { allowed: true };
    }

    const exceededBudgets: Array<{
      budgetId: string;
      scope: BudgetScope;
      enforcementMode: EnforcementMode;
      currentSpend: number;
      limit: number;
      estimatedTotal: number;
    }> = [];

    let hasHardLimit = false;

    for (const budget of budgets) {
      // Check if budget applies to this query
      const applies =
        (budget.scope === 'user' && budget.scope_id === params.userId) ||
        (budget.scope === 'workspace' && budget.scope_id === params.workspaceId) ||
        (budget.scope === 'organization' && budget.scope_id === params.orgId) ||
        (budget.scope === 'provider' && budget.provider === params.provider);

      if (!applies) continue;

      // Get current consumption
      const consumption = await calculateBudgetConsumption(budget.id);
      const estimatedTotal = consumption.currentSpend + params.estimatedCost;

      // Check if would exceed
      if (estimatedTotal > consumption.budgetAmount) {
        exceededBudgets.push({
          budgetId: budget.id,
          scope: budget.scope as BudgetScope,
          enforcementMode: budget.enforcement_mode as EnforcementMode,
          currentSpend: consumption.currentSpend,
          limit: consumption.budgetAmount,
          estimatedTotal,
        });

        if (budget.enforcement_mode === 'hard') {
          hasHardLimit = true;
        }
      }
    }

    if (hasHardLimit) {
      return {
        allowed: false,
        warning: 'Budget limit exceeded. Query blocked by hard limit enforcement.',
        exceededBudgets,
      };
    }

    if (exceededBudgets.length > 0) {
      return {
        allowed: true,
        warning: 'Query would exceed budget limits. Proceeding with soft limit override.',
        exceededBudgets,
      };
    }

    return {
      allowed: true,
    };
  } catch (error) {
    console.error('Check budget error:', error);
    // Fail open - allow query if budget check fails
    return { allowed: true };
  }
}

/**
 * Manually trigger budget alert check for a specific budget
 */
export async function triggerBudgetAlertCheck(budgetId: string): Promise<{
  success: boolean;
  alertsTriggered: number;
  errors?: string[];
}> {
  try {
    // Require authentication
    await requireAuth();

    const result = await checkAndTriggerAlerts(budgetId);

    return result;
  } catch (error) {
    console.error('Trigger budget alert check error:', error);
    return {
      success: false,
      alertsTriggered: 0,
      errors: [error instanceof Error ? error.message : 'Failed to trigger alert check'],
    };
  }
}

/**
 * Check all budgets and trigger alerts as needed
 */
export async function triggerAllBudgetAlerts(): Promise<{
  success: boolean;
  budgetsChecked: number;
  totalAlertsTriggered: number;
  errors?: string[];
}> {
  try {
    // Require authentication
    await requireAuth();

    const result = await checkAllBudgetsForAlerts();

    return result;
  } catch (error) {
    console.error('Trigger all budget alerts error:', error);
    return {
      success: false,
      budgetsChecked: 0,
      totalAlertsTriggered: 0,
      errors: [error instanceof Error ? error.message : 'Failed to trigger alerts'],
    };
  }
}

/**
 * Get alert history for a budget
 */
export async function getBudgetAlerts(budgetId: string): Promise<{
  success: boolean;
  alerts?: Array<{
    id: string;
    threshold: number;
    currentSpend: number;
    budgetAmount: number;
    percentageConsumed: number;
    status: string;
    channelsSent: string[];
    createdAt: string;
  }>;
  error?: string;
}> {
  try {
    // Require authentication
    await requireAuth();

    const supabase = getServerSupabase();

    const { data, error } = await supabase
      .from('budget_alerts')
      .select('*')
      .eq('budget_id', budgetId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get alerts: ${error.message}`);
    }

    const alerts = data?.map((alert) => ({
      id: alert.id,
      threshold: alert.threshold_percentage,
      currentSpend: Number(alert.current_spend),
      budgetAmount: Number(alert.budget_amount),
      percentageConsumed: Number(alert.percentage_consumed),
      status: alert.status,
      channelsSent: alert.channels_sent || [],
      createdAt: alert.created_at,
    }));

    return {
      success: true,
      alerts,
    };
  } catch (error) {
    console.error('Get budget alerts error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get alerts',
    };
  }
}
