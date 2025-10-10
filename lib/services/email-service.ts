/**
 * Email Service
 * Handles sending transactional emails using Resend
 */

import { Resend } from 'resend';
import type { ReportEmailOptions, EmailDeliveryResult } from '@/lib/types/scheduled-reports';

// ============================================================================
// Configuration
// ============================================================================

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'reports@aeo-geo.com';
const REPLY_TO_EMAIL = process.env.RESEND_REPLY_TO_EMAIL || 'noreply@aeo-geo.com';

// ============================================================================
// Email Service Class
// ============================================================================

export class EmailService {
  private resend: Resend | null = null;

  constructor() {
    if (RESEND_API_KEY) {
      this.resend = new Resend(RESEND_API_KEY);
    } else {
      console.warn('RESEND_API_KEY not configured - email sending will be disabled');
    }
  }

  /**
   * Check if email service is configured
   */
  isConfigured(): boolean {
    return this.resend !== null;
  }

  /**
   * Send a scheduled report email
   */
  async sendReport(options: ReportEmailOptions): Promise<EmailDeliveryResult> {
    if (!this.isConfigured()) {
      console.error('Email service not configured - RESEND_API_KEY is missing');
      return {
        success: false,
        sent_to: [],
        failed_to: options.to,
        error: 'Email service not configured',
      };
    }

    const sentTo: string[] = [];
    const failedTo: string[] = [];
    let lastError: string | undefined;

    // Send to each recipient individually to track delivery status
    for (const recipient of options.to) {
      try {
        const attachments: any[] = [];

        // Add PDF attachment if provided
        if (options.pdf_attachment) {
          attachments.push({
            filename: options.pdf_attachment.filename,
            path: options.pdf_attachment.url,
          });
        }

        // Add CSV attachment if provided
        if (options.csv_attachment) {
          attachments.push({
            filename: options.csv_attachment.filename,
            path: options.csv_attachment.url,
          });
        }

        await this.resend!.emails.send({
          from: FROM_EMAIL,
          to: [recipient],
          cc: options.cc,
          replyTo: REPLY_TO_EMAIL,
          subject: options.subject,
          html: options.html_content,
          attachments: attachments.length > 0 ? attachments : undefined,
        });

        sentTo.push(recipient);
      } catch (error) {
        console.error(`Failed to send report to ${recipient}:`, error);
        failedTo.push(recipient);
        lastError = error instanceof Error ? error.message : 'Unknown error';
      }
    }

    const success = failedTo.length === 0;

    return {
      success,
      sent_to: sentTo,
      failed_to: failedTo,
      error: success ? undefined : lastError,
    };
  }

  /**
   * Send a test email to verify configuration
   */
  async sendTestEmail(to: string): Promise<{ success: boolean; error?: string }> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Email service not configured',
      };
    }

    try {
      await this.resend!.emails.send({
        from: FROM_EMAIL,
        to: [to],
        replyTo: REPLY_TO_EMAIL,
        subject: 'Test Email from AEO/GEO Analytics',
        html: `
          <h1>Test Email</h1>
          <p>This is a test email from AEO/GEO Analytics reporting system.</p>
          <p>If you received this email, your email configuration is working correctly.</p>
          <hr>
          <p style="color: #6b7280; font-size: 12px;">
            This is an automated test email. Please do not reply.
          </p>
        `,
      });

      return { success: true };
    } catch (error) {
      console.error('Failed to send test email:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Generate email subject for a report
   */
  generateSubject(reportName: string, dateRange: string): string {
    return `${reportName} - ${dateRange}`;
  }

  /**
   * Wrap HTML content with email-friendly template
   */
  wrapHtmlContent(content: string, preheader?: string): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  ${preheader ? `<meta name="description" content="${preheader}">` : ''}
  <title>AEO/GEO Analytics Report</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background-color: #f9fafb;
    }
    .email-wrapper {
      width: 100%;
      background-color: #f9fafb;
      padding: 20px 0;
    }
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }
    .email-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: #ffffff;
      padding: 30px;
      text-align: center;
    }
    .email-header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .email-body {
      padding: 20px 30px;
    }
    .email-footer {
      background-color: #f9fafb;
      padding: 20px 30px;
      text-align: center;
      color: #6b7280;
      font-size: 12px;
      border-top: 1px solid #e5e7eb;
    }
    .button {
      display: inline-block;
      padding: 12px 24px;
      background-color: #667eea;
      color: #ffffff !important;
      text-decoration: none;
      border-radius: 6px;
      margin: 10px 0;
    }
    @media only screen and (max-width: 600px) {
      .email-container {
        margin: 0 10px;
      }
      .email-header {
        padding: 20px;
      }
      .email-body {
        padding: 15px 20px;
      }
      .email-footer {
        padding: 15px 20px;
      }
    }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <div class="email-container">
      <div class="email-header">
        <h1>AEO/GEO Analytics</h1>
      </div>
      <div class="email-body">
        ${content}
      </div>
      <div class="email-footer">
        <p>This is an automated report from AEO/GEO Analytics.</p>
        <p>Please do not reply to this email.</p>
        <p style="margin-top: 10px;">
          &copy; ${new Date().getFullYear()} AEO/GEO Analytics. All rights reserved.
        </p>
      </div>
    </div>
  </div>
</body>
</html>
    `.trim();
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

export const emailService = new EmailService();
