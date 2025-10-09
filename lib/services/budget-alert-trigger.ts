/**
 * Budget Alert Trigger Service
 * Checks thresholds and triggers alerts when crossed
 */

import { getServerSupabase } from '@/lib/supabase/server-client';
import { AlertService, type BudgetAlertData } from './alert-service';

// ============================================================================
// Alert Triggering Logic
// ============================================================================

/**
 * Check if budget threshold crossed and trigger alert if needed
 */
export async function checkAndTriggerAlerts(budgetId: string): Promise<{
  success: boolean;
  alertsTriggered: number;
  errors?: string[];
}> {
  try {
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

    // Get current consumption
    const { data: periodData, error: periodError } = await supabase.rpc(
      'get_period_boundaries',
      { period_type: budget.period }
    );

    if (periodError || !periodData || periodData.length === 0) {
      throw new Error('Failed to get period boundaries');
    }

    const { period_start, period_end } = periodData[0];

    // Calculate current spend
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
    const percentageConsumed = (currentSpend / Number(budget.amount_usd)) * 100;

    // Check each threshold
    const thresholds: Array<50 | 80 | 90 | 100> = [];
    if (budget.alert_at_50 && percentageConsumed >= 50) thresholds.push(50);
    if (budget.alert_at_80 && percentageConsumed >= 80) thresholds.push(80);
    if (budget.alert_at_90 && percentageConsumed >= 90) thresholds.push(90);
    if (budget.alert_at_100 && percentageConsumed >= 100) thresholds.push(100);

    const errors: string[] = [];
    let alertsTriggered = 0;

    for (const threshold of thresholds) {
      // Check if alert already sent for this threshold in this period
      const { data: existingAlert } = await supabase
        .from('budget_alerts')
        .select('id')
        .eq('budget_id', budgetId)
        .eq('threshold_percentage', threshold)
        .eq('period_start', period_start)
        .eq('status', 'sent')
        .maybeSingle();

      if (existingAlert) {
        continue; // Already sent, skip
      }

      // Trigger alert
      try {
        await triggerAlert({
          budgetId: budget.id,
          budgetName: getBudgetName(budget),
          scope: budget.scope,
          scopeName: budget.scope_id,
          threshold,
          currentSpend,
          budgetAmount: Number(budget.amount_usd),
          percentageConsumed,
          period: budget.period,
          periodStart: period_start,
          periodEnd: period_end,
          enforcementMode: budget.enforcement_mode,
          emailAlerts: budget.email_alerts,
          slackAlerts: budget.slack_alerts,
          slackWebhookUrl: budget.slack_webhook_url,
        });

        alertsTriggered++;
      } catch (error) {
        errors.push(
          `Failed to trigger ${threshold}% alert: ${
            error instanceof Error ? error.message : 'Unknown error'
          }`
        );
      }
    }

    return {
      success: true,
      alertsTriggered,
      errors: errors.length > 0 ? errors : undefined,
    };
  } catch (error) {
    console.error('Check and trigger alerts error:', error);
    return {
      success: false,
      alertsTriggered: 0,
      errors: [error instanceof Error ? error.message : 'Unknown error'],
    };
  }
}

/**
 * Trigger a specific budget alert
 */
async function triggerAlert(params: {
  budgetId: string;
  budgetName: string;
  scope: string;
  scopeName?: string;
  threshold: 50 | 80 | 90 | 100;
  currentSpend: number;
  budgetAmount: number;
  percentageConsumed: number;
  period: string;
  periodStart: string;
  periodEnd: string;
  enforcementMode: 'hard' | 'soft';
  emailAlerts: boolean;
  slackAlerts: boolean;
  slackWebhookUrl?: string;
}): Promise<void> {
  const supabase = getServerSupabase();

  // Calculate additional metrics
  const now = new Date();
  const periodEndDate = new Date(params.periodEnd);
  const daysRemaining = Math.ceil(
    (periodEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  );

  const periodStartDate = new Date(params.periodStart);
  const daysElapsed = Math.ceil(
    (now.getTime() - periodStartDate.getTime()) / (1000 * 60 * 60 * 24)
  );
  const burnRate = daysElapsed > 0 ? params.currentSpend / daysElapsed : 0;

  // Prepare alert data
  const alertData: BudgetAlertData = {
    budgetId: params.budgetId,
    budgetName: params.budgetName,
    scope: params.scope,
    scopeName: params.scopeName,
    threshold: params.threshold,
    currentSpend: params.currentSpend,
    budgetAmount: params.budgetAmount,
    percentageConsumed: params.percentageConsumed,
    period: params.period,
    periodStart: params.periodStart,
    periodEnd: params.periodEnd,
    enforcementMode: params.enforcementMode,
    estimatedDaysRemaining: daysRemaining > 0 ? daysRemaining : undefined,
    burnRate: burnRate > 0 ? burnRate : undefined,
  };

  // Send alerts via configured channels
  const alertService = new AlertService();
  const result = await alertService.sendBudgetAlert(alertData, {
    email: params.emailAlerts,
    slack: params.slackAlerts,
    slackWebhookUrl: params.slackWebhookUrl,
  });

  // Record alert in database
  const { error } = await supabase.from('budget_alerts').insert({
    budget_id: params.budgetId,
    threshold_percentage: params.threshold,
    current_spend: params.currentSpend,
    budget_amount: params.budgetAmount,
    percentage_consumed: params.percentageConsumed,
    period_start: params.periodStart,
    period_end: params.periodEnd,
    status: result.success ? 'sent' : 'failed',
    channels_sent: result.channelsSent,
    email_sent_at: result.channelsSent.includes('email') ? new Date().toISOString() : null,
    slack_sent_at: result.channelsSent.includes('slack') ? new Date().toISOString() : null,
    error_message: Object.keys(result.errors).length > 0 ? JSON.stringify(result.errors) : null,
  });

  if (error) {
    throw new Error(`Failed to record alert: ${error.message}`);
  }
}

/**
 * Generate a human-readable budget name
 */
function getBudgetName(budget: {
  scope: string;
  provider?: string;
}): string {
  switch (budget.scope) {
    case 'organization':
      return `Organization Budget`;
    case 'workspace':
      return `Workspace Budget`;
    case 'user':
      return `User Budget`;
    case 'provider':
      return `${budget.provider ? budget.provider.charAt(0).toUpperCase() + budget.provider.slice(1) : 'Unknown'} Provider Budget`;
    default:
      return 'Budget';
  }
}

/**
 * Check all active budgets and trigger alerts as needed
 * This should be called periodically (e.g., after each cost tracking)
 */
export async function checkAllBudgetsForAlerts(): Promise<{
  success: boolean;
  budgetsChecked: number;
  totalAlertsTriggered: number;
  errors?: string[];
}> {
  try {
    const supabase = getServerSupabase();

    // Get all active budgets
    const { data: budgets, error } = await supabase
      .from('budgets')
      .select('id')
      .eq('is_active', true);

    if (error) {
      throw new Error(`Failed to get budgets: ${error.message}`);
    }

    if (!budgets || budgets.length === 0) {
      return {
        success: true,
        budgetsChecked: 0,
        totalAlertsTriggered: 0,
      };
    }

    const errors: string[] = [];
    let totalAlertsTriggered = 0;

    // Check each budget
    for (const budget of budgets) {
      const result = await checkAndTriggerAlerts(budget.id);
      if (result.success) {
        totalAlertsTriggered += result.alertsTriggered;
      }
      if (result.errors) {
        errors.push(...result.errors);
      }
    }

    return {
      success: true,
      budgetsChecked: budgets.length,
      totalAlertsTriggered,
      errors: errors.length > 0 ? errors : undefined,
    };
  } catch (error) {
    console.error('Check all budgets error:', error);
    return {
      success: false,
      budgetsChecked: 0,
      totalAlertsTriggered: 0,
      errors: [error instanceof Error ? error.message : 'Unknown error'],
    };
  }
}
