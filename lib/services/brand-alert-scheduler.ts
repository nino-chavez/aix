/**
 * Brand Alert Scheduler Service
 * Runs scheduled checks for brand alerts
 * P1-021: Brand Alerts
 * Stream 6: Notifications & Alerts
 */

import { createClient } from '@/lib/supabase/server';
import { getAlertsDueForCheck, checkBrandAlert } from './brand-alert-service';
import { executeSampleQuery } from './brand-alert-query-executor';

export interface AlertCheckResult {
  alertId: string;
  alertName: string;
  queriesExecuted: number;
  alertsTriggered: number;
  errors: string[];
}

export interface SchedulerRunResult {
  success: boolean;
  alertsChecked: number;
  totalQueries: number;
  totalAlerts: number;
  results: AlertCheckResult[];
  errors: string[];
  duration: number;
}

/**
 * Execute scheduled brand alert checks
 * This should be called periodically (e.g., every 15 minutes) by a cron job
 */
export async function runScheduledAlertChecks(): Promise<SchedulerRunResult> {
  const startTime = Date.now();
  const errors: string[] = [];
  const results: AlertCheckResult[] = [];

  try {
    // Get all alerts due for checking
    const alerts = await getAlertsDueForCheck();

    if (alerts.length === 0) {
      return {
        success: true,
        alertsChecked: 0,
        totalQueries: 0,
        totalAlerts: 0,
        results: [],
        errors: [],
        duration: Date.now() - startTime,
      };
    }

    console.log(`[Alert Scheduler] Checking ${alerts.length} alerts...`);

    // Process each alert
    for (const alert of alerts) {
      const alertResult: AlertCheckResult = {
        alertId: alert.id,
        alertName: alert.name,
        queriesExecuted: 0,
        alertsTriggered: 0,
        errors: [],
      };

      try {
        // Generate sample queries based on brand keywords
        const queries = generateSampleQueries(alert.brandKeywords);

        // Execute each query and check for brand mentions
        for (const queryText of queries) {
          try {
            // Execute query across multiple LLMs
            const responses = await executeSampleQuery(queryText, alert.organizationId);

            // Check alert against each response
            for (const response of responses) {
              try {
                const result = await checkBrandAlert(
                  alert.id,
                  response.queryId,
                  queryText,
                  response.responseText
                );

                alertResult.queriesExecuted++;

                if (result && result.notificationSent) {
                  alertResult.alertsTriggered++;
                }
              } catch (error) {
                const errorMsg = `Failed to check alert against ${response.provider} response: ${error instanceof Error ? error.message : 'Unknown error'}`;
                alertResult.errors.push(errorMsg);
                console.error(`[Alert Scheduler] ${errorMsg}`);
              }
            }
          } catch (error) {
            const errorMsg = `Failed to execute query "${queryText}": ${error instanceof Error ? error.message : 'Unknown error'}`;
            alertResult.errors.push(errorMsg);
            console.error(`[Alert Scheduler] ${errorMsg}`);
          }
        }

        results.push(alertResult);

        console.log(`[Alert Scheduler] Checked alert "${alert.name}": ${alertResult.queriesExecuted} queries, ${alertResult.alertsTriggered} alerts triggered`);
      } catch (error) {
        const errorMsg = `Failed to process alert "${alert.name}": ${error instanceof Error ? error.message : 'Unknown error'}`;
        errors.push(errorMsg);
        console.error(`[Alert Scheduler] ${errorMsg}`);
      }
    }

    const totalQueries = results.reduce((sum, r) => sum + r.queriesExecuted, 0);
    const totalAlerts = results.reduce((sum, r) => sum + r.alertsTriggered, 0);

    return {
      success: true,
      alertsChecked: alerts.length,
      totalQueries,
      totalAlerts,
      results,
      errors,
      duration: Date.now() - startTime,
    };
  } catch (error) {
    console.error('[Alert Scheduler] Fatal error during scheduled check:', error);
    errors.push(`Fatal error: ${error instanceof Error ? error.message : 'Unknown error'}`);

    return {
      success: false,
      alertsChecked: 0,
      totalQueries: 0,
      totalAlerts: 0,
      results,
      errors,
      duration: Date.now() - startTime,
    };
  }
}

/**
 * Generate sample queries based on brand keywords
 * These queries are used to test if the brand is being mentioned
 */
function generateSampleQueries(brandKeywords: string[]): string[] {
  const queries: string[] = [];
  const primaryBrand = brandKeywords[0]; // Use the first keyword as primary

  // Query templates that commonly appear in AI searches
  const templates = [
    `What are the best ${primaryBrand} alternatives?`,
    `${primaryBrand} vs competitors`,
    `Top solutions like ${primaryBrand}`,
    `${primaryBrand} reviews and ratings`,
    `Best ${primaryBrand.toLowerCase()} options`,
  ];

  // Generate 2-3 queries to limit API costs
  // In production, this could be configurable per alert
  return templates.slice(0, 3);
}

/**
 * Check if a specific alert is due for checking
 * Useful for manual/on-demand checks
 */
export async function checkSingleAlert(alertId: string): Promise<AlertCheckResult> {
  const supabase = await createClient();

  const { data: alert, error } = await supabase
    .from('brand_alerts')
    .select('*')
    .eq('id', alertId)
    .eq('is_active', true)
    .single();

  if (error || !alert) {
    throw new Error(`Alert not found or inactive: ${alertId}`);
  }

  const result: AlertCheckResult = {
    alertId: alert.id,
    alertName: alert.name,
    queriesExecuted: 0,
    alertsTriggered: 0,
    errors: [],
  };

  const queries = generateSampleQueries(alert.brand_keywords);

  for (const queryText of queries) {
    try {
      const responses = await executeSampleQuery(queryText, alert.organization_id);

      for (const response of responses) {
        try {
          const checkResult = await checkBrandAlert(
            alert.id,
            response.queryId,
            queryText,
            response.responseText
          );

          result.queriesExecuted++;

          if (checkResult && checkResult.notificationSent) {
            result.alertsTriggered++;
          }
        } catch (error) {
          const errorMsg = `Failed to check alert: ${error instanceof Error ? error.message : 'Unknown error'}`;
          result.errors.push(errorMsg);
        }
      }
    } catch (error) {
      const errorMsg = `Failed to execute query: ${error instanceof Error ? error.message : 'Unknown error'}`;
      result.errors.push(errorMsg);
    }
  }

  return result;
}
