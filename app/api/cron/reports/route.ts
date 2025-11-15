import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ReportGenerator } from '@/lib/services/report-generator';
import { emailService } from '@/lib/services/email-service';

/**
 * Vercel Cron endpoint for executing scheduled reports
 *
 * This endpoint is called by Vercel Cron every hour to check for
 * reports that need to be executed and sends them.
 *
 * Configure in vercel.json:
 * {
 *   "crons": [{
 *     "path": "/api/cron/reports",
 *     "schedule": "0 * * * *"
 *   }]
 * }
 */
export async function GET(request: Request) {
  try {
    // Verify this is a legitimate cron request
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      console.error('Unauthorized cron request');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = await createClient();
    const now = new Date();

    // Find all active reports that are due to run
    const { data: dueReports, error: fetchError } = await supabase
      .from('scheduled_reports')
      .select('*')
      .eq('is_active', true)
      .lte('next_scheduled_at', now.toISOString())
      .order('next_scheduled_at', { ascending: true });

    if (fetchError) {
      console.error('Error fetching due reports:', fetchError);
      return NextResponse.json({ error: 'Failed to fetch reports' }, { status: 500 });
    }

    if (!dueReports || dueReports.length === 0) {
      console.log('No reports due for execution');
      return NextResponse.json({
        success: true,
        message: 'No reports due',
        executed: 0
      });
    }

    console.log(`Found ${dueReports.length} reports due for execution`);

    const results = [];

    // Process each due report
    for (const report of dueReports) {
      const startTime = Date.now();
      let executionStatus: 'pending' | 'generating' | 'sending' | 'success' | 'failed' | 'partial' = 'generating';
      let errorMessage: string | null = null;
      let htmlContent: string | null = null;
      let reportData: Record<string, unknown> | null = null;
      let recipientsSent: string[] = [];
      let recipientsFailed: string[] = [];
      let deliveryTimeMs: number | null = null;

      try {
        // Generate report
        const generator = new ReportGenerator(report.org_id);
        const result = await generator.generateReport(
          report.template_type,
          report.date_range_type
        );

        htmlContent = result.html || null;
        reportData = result.data as unknown as Record<string, unknown>;
        executionStatus = 'success';

        // Send email
        if (htmlContent && report.recipients.length > 0) {
          executionStatus = 'sending';
          const deliveryStart = Date.now();

          try {
            if (!emailService.isConfigured()) {
              throw new Error('Email service not configured - RESEND_API_KEY missing');
            }

            const dateRangeLabel = (reportData?.date_range as { label?: string })?.label || 'Report';

            const emailResult = await emailService.sendReport({
              to: report.recipients,
              cc: report.cc_recipients?.length > 0 ? report.cc_recipients : undefined,
              subject: emailService.generateSubject(report.name, dateRangeLabel as string),
              html_content: htmlContent,
            });

            deliveryTimeMs = Date.now() - deliveryStart;
            recipientsSent = emailResult.sent_to;
            recipientsFailed = emailResult.failed_to;

            // Update status based on delivery result
            if (emailResult.success) {
              executionStatus = 'success';
            } else {
              executionStatus = recipientsSent.length > 0 ? 'partial' : 'failed';
              errorMessage = emailResult.error || 'Email delivery failed';
            }
          } catch (emailError) {
            console.error(`Error sending email for report ${report.id}:`, emailError);
            executionStatus = 'partial';
            errorMessage = emailError instanceof Error ? emailError.message : 'Email sending error';
            deliveryTimeMs = Date.now() - deliveryStart;
            recipientsFailed = report.recipients;
          }
        }
      } catch (genError) {
        console.error(`Error generating report ${report.id}:`, genError);
        executionStatus = 'failed';
        errorMessage = genError instanceof Error ? genError.message : 'Unknown generation error';
      }

      const generationTimeMs = Date.now() - startTime - (deliveryTimeMs || 0);
      const totalTimeMs = Date.now() - startTime;

      // Record execution
      const { error: insertError } = await supabase
        .from('report_executions')
        .insert({
          report_id: report.id,
          executed_at: now.toISOString(),
          status: executionStatus,
          report_data: reportData,
          html_content: htmlContent,
          error_message: errorMessage,
          recipients_sent: recipientsSent,
          recipients_failed: recipientsFailed,
          email_subject: emailService.generateSubject(
            report.name,
            ((reportData?.date_range as { label?: string })?.label || 'Report') as string
          ),
          generation_time_ms: generationTimeMs,
          delivery_time_ms: deliveryTimeMs,
          total_time_ms: totalTimeMs,
        });

      if (insertError) {
        console.error(`Error recording execution for report ${report.id}:`, insertError);
      }

      // Update last_sent_at if email was sent successfully
      if (recipientsSent.length > 0) {
        await supabase
          .from('scheduled_reports')
          .update({ last_sent_at: now.toISOString() })
          .eq('id', report.id);
      }

      results.push({
        reportId: report.id,
        reportName: report.name,
        status: executionStatus,
        recipientsSent: recipientsSent.length,
        recipientsFailed: recipientsFailed.length,
        executionTimeMs: totalTimeMs,
      });

      console.log(`Executed report ${report.id} (${report.name}): ${executionStatus}`);
    }

    return NextResponse.json({
      success: true,
      executed: results.length,
      results,
    });

  } catch (error) {
    console.error('Cron job error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Prevent Next.js from caching this route
export const dynamic = 'force-dynamic';
export const revalidate = 0;
