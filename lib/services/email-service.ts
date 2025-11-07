/**
 * Email Service
 * Handles sending transactional emails using Resend
 */

import { Resend } from 'resend';
import type { ReportEmailOptions, EmailDeliveryResult } from '@/lib/types/scheduled-reports';

export interface NotificationEmailOptions {
  to: string;
  subject: string;
  title: string;
  message: string;
  actionUrl?: string;
  actionText?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  metadata?: Record<string, any>;
}

// ============================================================================
// Configuration
// ============================================================================

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'reports@clear-cite.com';
const REPLY_TO_EMAIL = process.env.RESEND_REPLY_TO_EMAIL || 'noreply@clear-cite.com';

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
   * Send a notification email
   */
  async sendNotification(options: NotificationEmailOptions): Promise<{ success: boolean; error?: string }> {
    if (!this.isConfigured()) {
      console.warn('RESEND_API_KEY not configured - email sending is disabled');
      return {
        success: false,
        error: 'Email service not configured',
      };
    }

    try {
      const html = this.generateNotificationHTML(options);

      await this.resend!.emails.send({
        from: FROM_EMAIL,
        to: [options.to],
        replyTo: REPLY_TO_EMAIL,
        subject: options.subject,
        html,
      });

      console.log(`✉️ Notification email sent to ${options.to}: ${options.subject}`);

      return { success: true };
    } catch (error) {
      console.error('Failed to send notification email:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Generate HTML for notification emails
   */
  private generateNotificationHTML(options: NotificationEmailOptions): string {
    const priorityColors = {
      low: '#6B7280',
      medium: '#3B82F6',
      high: '#F59E0B',
      urgent: '#EF4444',
    };

    const priorityColor = priorityColors[options.priority || 'medium'];

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${options.subject}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background-color: #f9fafb;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 32px 24px;
      text-align: center;
    }
    .logo {
      color: #ffffff;
      font-size: 24px;
      font-weight: 700;
      margin: 0;
    }
    .content {
      padding: 32px 24px;
    }
    .priority-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      margin-bottom: 16px;
      background-color: ${priorityColor}20;
      color: ${priorityColor};
    }
    .title {
      font-size: 24px;
      font-weight: 700;
      color: #111827;
      margin: 0 0 16px 0;
      line-height: 1.3;
    }
    .message {
      font-size: 16px;
      color: #4b5563;
      line-height: 1.6;
      margin: 0 0 24px 0;
      white-space: pre-line;
    }
    .button {
      display: inline-block;
      padding: 12px 24px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: #ffffff;
      text-decoration: none;
      border-radius: 8px;
      font-weight: 600;
      font-size: 14px;
    }
    .footer {
      padding: 24px;
      text-align: center;
      border-top: 1px solid #e5e7eb;
      background-color: #f9fafb;
    }
    .footer-text {
      font-size: 14px;
      color: #6b7280;
      margin: 0 0 8px 0;
    }
    .footer-link {
      color: #667eea;
      text-decoration: none;
    }
    .metadata {
      margin-top: 24px;
      padding: 16px;
      background-color: #f9fafb;
      border-radius: 8px;
      border-left: 4px solid ${priorityColor};
    }
    .metadata-item {
      font-size: 14px;
      color: #6b7280;
      margin: 4px 0;
    }
    .metadata-label {
      font-weight: 600;
      color: #374151;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 class="logo">AIQ</h1>
    </div>
    <div class="content">
      ${options.priority && options.priority !== 'medium' ? `
        <span class="priority-badge">${options.priority} Priority</span>
      ` : ''}
      <h2 class="title">${options.title}</h2>
      <p class="message">${options.message}</p>
      ${options.actionUrl ? `
        <a href="${options.actionUrl}" class="button">
          ${options.actionText || 'View Details'}
        </a>
      ` : ''}
      ${options.metadata && Object.keys(options.metadata).length > 0 ? `
        <div class="metadata">
          ${Object.entries(options.metadata)
            .map(
              ([key, value]) => `
            <div class="metadata-item">
              <span class="metadata-label">${this.formatMetadataKey(key)}:</span> ${value}
            </div>
          `
            )
            .join('')}
        </div>
      ` : ''}
    </div>
    <div class="footer">
      <p class="footer-text">
        You're receiving this email because you have notifications enabled for your AIQ account.
      </p>
      <p class="footer-text">
        <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://aiq.signalx.studio'}/dashboard/settings" class="footer-link">
          Manage notification preferences
        </a>
      </p>
      <p class="footer-text" style="margin-top: 16px; color: #9ca3af; font-size: 12px;">
        © ${new Date().getFullYear()} AIQ - Answer Intelligence Platform
      </p>
    </div>
  </div>
</body>
</html>
    `.trim();
  }

  /**
   * Format metadata key for display
   */
  private formatMetadataKey(key: string): string {
    return key
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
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
        subject: 'Test Email from Clear Cite',
        html: `
          <h1>Test Email</h1>
          <p>This is a test email from Clear Cite reporting system.</p>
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
  <title>Clear Cite Report</title>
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
        <h1>Clear Cite</h1>
      </div>
      <div class="email-body">
        ${content}
      </div>
      <div class="email-footer">
        <p>This is an automated report from Clear Cite.</p>
        <p>Please do not reply to this email.</p>
        <p style="margin-top: 10px;">
          &copy; ${new Date().getFullYear()} Clear Cite. All rights reserved.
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
