/**
 * Alert Service - Multi-channel budget alert delivery
 * Supports email, Slack, and in-app notifications
 */

import { Resend } from 'resend';

// ============================================================================
// Types
// ============================================================================

export interface BudgetAlertData {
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
  estimatedDaysRemaining?: number;
  burnRate?: number; // Daily average spend
}

export interface AlertChannel {
  send(data: BudgetAlertData): Promise<{
    success: boolean;
    channelName: string;
    error?: string;
  }>;
}

// ============================================================================
// Email Alert Service
// ============================================================================

export class EmailAlertService implements AlertChannel {
  private resend: Resend | null = null;

  constructor() {
    // Initialize Resend if API key is available
    if (process.env.RESEND_API_KEY) {
      this.resend = new Resend(process.env.RESEND_API_KEY);
    }
  }

  async send(data: BudgetAlertData): Promise<{
    success: boolean;
    channelName: string;
    error?: string;
  }> {
    try {
      const emailContent = this.formatEmailContent(data);
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'alerts@yourdomain.com';
      const toEmail = process.env.RESEND_ADMIN_EMAIL || 'admin@yourdomain.com';

      // If Resend is not configured, log to console (development mode)
      if (!this.resend) {
        console.log('📧 Email Alert (Development Mode):', {
          from: fromEmail,
          to: toEmail,
          subject: emailContent.subject,
          html: emailContent.html.substring(0, 200) + '...',
        });

        return {
          success: true,
          channelName: 'email',
        };
      }

      // Send email via Resend
      const response = await this.resend.emails.send({
        from: fromEmail,
        to: toEmail,
        subject: emailContent.subject,
        html: emailContent.html,
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      console.log('✅ Email alert sent:', response.data?.id);

      return {
        success: true,
        channelName: 'email',
      };
    } catch (error) {
      console.error('❌ Email alert error:', error);
      return {
        success: false,
        channelName: 'email',
        error: error instanceof Error ? error.message : 'Failed to send email',
      };
    }
  }

  private formatEmailContent(data: BudgetAlertData): {
    subject: string;
    body: string;
    html: string;
  } {
    const severity = this.getSeverityLevel(data.threshold);
    const actionText = this.getActionText(data);

    const subject = `${severity} Budget Alert - ${data.percentageConsumed.toFixed(0)}% Consumed`;

    const body = `
Budget Alert - ${data.budgetName}

${severity} Threshold Reached: ${data.threshold}%

Current Status:
- Spent: $${data.currentSpend.toFixed(2)}
- Budget: $${data.budgetAmount.toFixed(2)}
- Consumed: ${data.percentageConsumed.toFixed(1)}%
- Period: ${data.period}
${data.estimatedDaysRemaining ? `- Days Remaining: ${data.estimatedDaysRemaining}` : ''}
${data.burnRate ? `- Daily Burn Rate: $${data.burnRate.toFixed(2)}` : ''}

${actionText}

View Details: [Dashboard Link]
Adjust Budget: [Budget Settings Link]
    `.trim();

    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: ${this.getSeverityColor(data.threshold)}; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 20px; border-radius: 0 0 8px 8px; }
    .metric { background: white; padding: 15px; margin: 10px 0; border-radius: 6px; border-left: 4px solid ${this.getSeverityColor(data.threshold)}; }
    .metric-label { font-size: 12px; color: #6b7280; text-transform: uppercase; }
    .metric-value { font-size: 24px; font-weight: bold; color: #111827; }
    .progress-bar { background: #e5e7eb; height: 24px; border-radius: 12px; overflow: hidden; margin: 15px 0; }
    .progress-fill { background: ${this.getSeverityColor(data.threshold)}; height: 100%; width: ${Math.min(data.percentageConsumed, 100)}%; }
    .action { background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 10px 5px; }
    .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0; font-size: 24px;">${severity} Budget Alert</h1>
      <p style="margin: 10px 0 0 0; opacity: 0.9;">${data.budgetName}</p>
    </div>
    <div class="content">
      <div class="progress-bar">
        <div class="progress-fill"></div>
      </div>

      <div class="metric">
        <div class="metric-label">Current Spend</div>
        <div class="metric-value">$${data.currentSpend.toFixed(2)}</div>
      </div>

      <div class="metric">
        <div class="metric-label">Budget Limit</div>
        <div class="metric-value">$${data.budgetAmount.toFixed(2)}</div>
      </div>

      <div class="metric">
        <div class="metric-label">Consumed</div>
        <div class="metric-value">${data.percentageConsumed.toFixed(1)}%</div>
      </div>

      ${data.estimatedDaysRemaining ? `
      <div class="metric">
        <div class="metric-label">Days Remaining in ${data.period}</div>
        <div class="metric-value">${data.estimatedDaysRemaining}</div>
      </div>
      ` : ''}

      ${data.burnRate ? `
      <div class="metric">
        <div class="metric-label">Daily Burn Rate</div>
        <div class="metric-value">$${data.burnRate.toFixed(2)}/day</div>
      </div>
      ` : ''}

      <p style="margin-top: 20px; padding: 15px; background: #fef3c7; border-radius: 6px;">
        ${actionText}
      </p>

      <div style="text-align: center; margin-top: 20px;">
        <a href="#" class="action">View Dashboard</a>
        <a href="#" class="action">Adjust Budget</a>
      </div>
    </div>
    <div class="footer">
      <p>This is an automated budget alert from your cost management system.</p>
    </div>
  </div>
</body>
</html>
    `.trim();

    return { subject, body, html };
  }

  private getSeverityLevel(threshold: number): string {
    switch (threshold) {
      case 50: return '⚠️ Warning';
      case 80: return '🚨 Caution';
      case 90: return '🔴 Critical';
      case 100: return '❌ Exceeded';
      default: return 'Alert';
    }
  }

  private getSeverityColor(threshold: number): string {
    switch (threshold) {
      case 50: return '#f59e0b'; // yellow-500
      case 80: return '#f97316'; // orange-500
      case 90: return '#ef4444'; // red-500
      case 100: return '#dc2626'; // red-600
      default: return '#6b7280';
    }
  }

  private getActionText(data: BudgetAlertData): string {
    if (data.threshold === 100) {
      return data.enforcementMode === 'hard'
        ? '⛔ Budget limit reached. New queries will be blocked until budget is increased or period resets.'
        : '⚠️ Budget limit reached. New queries will trigger overage warnings.';
    }

    if (data.estimatedDaysRemaining && data.burnRate) {
      const projectedOverage = data.burnRate * data.estimatedDaysRemaining - (data.budgetAmount - data.currentSpend);
      if (projectedOverage > 0) {
        return `📊 At your current burn rate ($${data.burnRate.toFixed(2)}/day), you'll exceed your budget by $${projectedOverage.toFixed(2)} before the period ends.`;
      }
    }

    return `📈 You've crossed the ${data.threshold}% threshold. Monitor your usage to avoid exceeding your budget.`;
  }
}

// ============================================================================
// Slack Alert Service
// ============================================================================

export class SlackAlertService implements AlertChannel {
  constructor(private webhookUrl?: string) {}

  async send(data: BudgetAlertData): Promise<{
    success: boolean;
    channelName: string;
    error?: string;
  }> {
    try {
      if (!this.webhookUrl) {
        return {
          success: false,
          channelName: 'slack',
          error: 'Slack webhook URL not configured',
        };
      }

      const slackMessage = this.formatSlackMessage(data);

      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(slackMessage),
      });

      if (!response.ok) {
        throw new Error(`Slack API error: ${response.statusText}`);
      }

      return {
        success: true,
        channelName: 'slack',
      };
    } catch (error) {
      console.error('Slack alert error:', error);
      return {
        success: false,
        channelName: 'slack',
        error: error instanceof Error ? error.message : 'Failed to send Slack message',
      };
    }
  }

  private formatSlackMessage(data: BudgetAlertData) {
    const emoji = this.getEmoji(data.threshold);
    const color = this.getSlackColor(data.threshold);
    const severity = this.getSeverityText(data.threshold);

    return {
      text: `${emoji} ${severity} Budget Alert - ${data.budgetName}`,
      blocks: [
        {
          type: 'header',
          text: {
            type: 'plain_text',
            text: `${emoji} ${severity} Budget Alert`,
          },
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*${data.budgetName}* (${data.scope})`,
          },
        },
        {
          type: 'section',
          fields: [
            {
              type: 'mrkdwn',
              text: `*Current Spend:*\n$${data.currentSpend.toFixed(2)}`,
            },
            {
              type: 'mrkdwn',
              text: `*Budget Limit:*\n$${data.budgetAmount.toFixed(2)}`,
            },
            {
              type: 'mrkdwn',
              text: `*Consumed:*\n${data.percentageConsumed.toFixed(1)}%`,
            },
            {
              type: 'mrkdwn',
              text: `*Period:*\n${data.period}`,
            },
          ],
        },
      ],
      attachments: [
        {
          color: color,
          blocks: [
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: this.getSlackActionText(data),
              },
            },
            {
              type: 'actions',
              elements: [
                {
                  type: 'button',
                  text: {
                    type: 'plain_text',
                    text: 'View Dashboard',
                  },
                  url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/admin/costs`,
                  style: 'primary',
                },
                {
                  type: 'button',
                  text: {
                    type: 'plain_text',
                    text: 'Adjust Budget',
                  },
                  url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/admin/budgets`,
                },
              ],
            },
          ],
        },
      ],
    };
  }

  private getEmoji(threshold: number): string {
    switch (threshold) {
      case 50: return '⚠️';
      case 80: return '🚨';
      case 90: return '🔴';
      case 100: return '❌';
      default: return '📊';
    }
  }

  private getSlackColor(threshold: number): string {
    switch (threshold) {
      case 50: return '#f59e0b';
      case 80: return '#f97316';
      case 90: return '#ef4444';
      case 100: return '#dc2626';
      default: return '#6b7280';
    }
  }

  private getSeverityText(threshold: number): string {
    switch (threshold) {
      case 50: return 'Warning';
      case 80: return 'Caution';
      case 90: return 'Critical';
      case 100: return 'Exceeded';
      default: return 'Alert';
    }
  }

  private getSlackActionText(data: BudgetAlertData): string {
    if (data.threshold === 100) {
      return data.enforcementMode === 'hard'
        ? '⛔ *Budget limit reached.* New queries will be blocked.'
        : '⚠️ *Budget limit reached.* New queries will trigger overage warnings.';
    }

    if (data.estimatedDaysRemaining && data.burnRate) {
      const projectedTotal = data.currentSpend + (data.burnRate * data.estimatedDaysRemaining);
      if (projectedTotal > data.budgetAmount) {
        return `📊 At current burn rate ($${data.burnRate.toFixed(2)}/day), you'll exceed budget in *${data.estimatedDaysRemaining} days*.`;
      }
    }

    return `You've crossed the *${data.threshold}% threshold*. Monitor usage to avoid exceeding budget.`;
  }
}

// ============================================================================
// Alert Service Orchestrator
// ============================================================================

export class AlertService {
  private emailService = new EmailAlertService();

  async sendBudgetAlert(
    data: BudgetAlertData,
    channels: {
      email?: boolean;
      slack?: boolean;
      slackWebhookUrl?: string;
    }
  ): Promise<{
    success: boolean;
    channelsSent: string[];
    errors: Record<string, string>;
  }> {
    const channelsSent: string[] = [];
    const errors: Record<string, string> = {};

    // Send email alert
    if (channels.email) {
      const result = await this.emailService.send(data);
      if (result.success) {
        channelsSent.push('email');
      } else if (result.error) {
        errors.email = result.error;
      }
    }

    // Send Slack alert
    if (channels.slack && channels.slackWebhookUrl) {
      const slackService = new SlackAlertService(channels.slackWebhookUrl);
      const result = await slackService.send(data);
      if (result.success) {
        channelsSent.push('slack');
      } else if (result.error) {
        errors.slack = result.error;
      }
    }

    return {
      success: channelsSent.length > 0,
      channelsSent,
      errors,
    };
  }
}
