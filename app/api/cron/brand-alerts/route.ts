/**
 * Brand Alert Scheduler Cron Endpoint
 * Triggered by Vercel Cron or external cron service
 * P1-021: Brand Alerts
 * Stream 6: Notifications & Alerts
 */

import { NextRequest, NextResponse } from 'next/server';
import { runScheduledAlertChecks } from '@/lib/services/brand-alert-scheduler';

/**
 * POST /api/cron/brand-alerts
 * Run scheduled brand alert checks
 *
 * This endpoint should be called periodically (e.g., every 15 minutes) by:
 * - Vercel Cron (vercel.json configuration)
 * - External cron service (with CRON_SECRET authorization)
 * - Manual trigger for testing
 */
export async function POST(request: NextRequest) {
  try {
    // Verify authorization
    // Check for Vercel Cron secret or custom CRON_SECRET
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    // Allow Vercel Cron (internal) or requests with valid CRON_SECRET
    const isVercelCron = authHeader === `Bearer ${process.env.CRON_SECRET}`;
    const isValidSecret = cronSecret && authHeader === `Bearer ${cronSecret}`;

    if (!isVercelCron && !isValidSecret) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    console.log('[Cron] Starting scheduled brand alert checks...');

    // Run scheduled checks
    const result = await runScheduledAlertChecks();

    console.log('[Cron] Scheduled checks completed', {
      alerts_checked: result.alertsChecked,
      total_queries: result.totalQueries,
      total_alerts: result.totalAlerts,
      duration_ms: result.duration,
      errors: result.errors.length,
    });

    // Return success response
    return NextResponse.json({
      success: true,
      data: {
        alertsChecked: result.alertsChecked,
        totalQueries: result.totalQueries,
        totalAlerts: result.totalAlerts,
        duration: result.duration,
        results: result.results.map((r) => ({
          alertId: r.alertId,
          alertName: r.alertName,
          queriesExecuted: r.queriesExecuted,
          alertsTriggered: r.alertsTriggered,
          errorCount: r.errors.length,
        })),
      },
      errors: result.errors,
    });
  } catch (error) {
    console.error('[Cron] Fatal error during scheduled checks:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/cron/brand-alerts
 * Health check endpoint
 */
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'brand-alert-scheduler',
    timestamp: new Date().toISOString(),
  });
}
