/**
 * Citation Change Alert Service
 * Sends email and Slack alerts for significant citation changes
 */

import { Resend } from 'resend';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import type { CitationChange, Severity } from './citation-change-detector';

// ============================================================================
// Types
// ============================================================================

export interface CitationChangeAlert {
  queryId: string;
  queryText: string;
  provider: LLMProvider;
  changes: CitationChange[];
  totalChanges: number;
  significantChanges: number;
  criticalChanges: number;
}

export interface AlertDeliveryResult {
  success: boolean;
  emailSent?: boolean;
  slackSent?: boolean;
  emailError?: string;
  slackError?: string;
}

// ============================================================================
// Email Alert Service
// ============================================================================

export class CitationChangeEmailService {
  private resend: Resend | null = null;

  constructor() {
    const apiKey = process.env.RESEND_API_KEY;
    if (apiKey) {
      this.resend = new Resend(apiKey);
    }
  }

  /**
   * Send citation change alert via email
   */
  async sendAlert(alert: CitationChangeAlert): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Check if Resend is configured
      if (!this.resend) {
        console.log('Email alert (Resend not configured):', alert);
        return { success: true }; // Fail gracefully
      }

      const fromEmail = process.env.RESEND_FROM_EMAIL || 'alerts@example.com';
      const adminEmail = process.env.RESEND_ADMIN_EMAIL || 'admin@example.com';

      // Generate email HTML
      const html = this.generateEmailHTML(alert);
      const subject = this.generateEmailSubject(alert);

      // Send email
      const result = await this.resend.emails.send({
        from: fromEmail,
        to: adminEmail,
        subject,
        html,
      });

      if (!result || !result.data) {
        throw new Error('Failed to send email');
      }

      return { success: true };
    } catch (error) {
      console.error('Send citation change email error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send email',
      };
    }
  }

  /**
   * Generate email subject line
   */
  private generateEmailSubject(alert: CitationChangeAlert): string {
    const severity = this.getOverallSeverity(alert);
    const emoji = this.getSeverityEmoji(severity);

    if (alert.criticalChanges > 0) {
      return `${emoji} Critical Citation Changes Detected - ${alert.queryText}`;
    } else if (alert.significantChanges > 0) {
      return `${emoji} Significant Citation Changes - ${alert.queryText}`;
    } else {
      return `${emoji} Citation Changes Detected - ${alert.queryText}`;
    }
  }

  /**
   * Generate HTML email content
   */
  private generateEmailHTML(alert: CitationChangeAlert): string {
    const severity = this.getOverallSeverity(alert);
    const severityColor = this.getSeverityColor(severity);

    // Group changes by type
    const gained = alert.changes.filter((c) => c.changeType === 'gained');
    const lost = alert.changes.filter((c) => c.changeType === 'lost');
    const rankChanges = alert.changes.filter(
      (c) => c.changeType === 'rank_up' || c.changeType === 'rank_down'
    );

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Citation Changes Detected</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
  <div style="max-width: 600px; margin: 40px auto; background-color: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">

    <!-- Header -->
    <div style="background: linear-gradient(135deg, ${severityColor} 0%, ${this.darkenColor(severityColor)} 100%); padding: 32px 24px; text-align: center;">
      <h1 style="margin: 0; color: white; font-size: 24px; font-weight: 600;">
        Citation Changes Detected
      </h1>
      <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.9); font-size: 16px;">
        ${alert.queryText}
      </p>
    </div>

    <!-- Summary Metrics -->
    <div style="padding: 24px; background-color: #fafafa; border-bottom: 1px solid #e5e5e5;">
      <div style="display: flex; justify-content: space-around; flex-wrap: wrap;">
        <div style="text-align: center; padding: 12px;">
          <div style="font-size: 32px; font-weight: bold; color: #333;">${alert.totalChanges}</div>
          <div style="font-size: 14px; color: #666; margin-top: 4px;">Total Changes</div>
        </div>
        <div style="text-align: center; padding: 12px;">
          <div style="font-size: 32px; font-weight: bold; color: #f59e0b;">${alert.significantChanges}</div>
          <div style="font-size: 14px; color: #666; margin-top: 4px;">Significant</div>
        </div>
        <div style="text-align: center; padding: 12px;">
          <div style="font-size: 32px; font-weight: bold; color: #ef4444;">${alert.criticalChanges}</div>
          <div style="font-size: 14px; color: #666; margin-top: 4px;">Critical</div>
        </div>
      </div>
    </div>

    <!-- Changes Breakdown -->
    <div style="padding: 24px;">

      ${gained.length > 0 ? `
      <div style="margin-bottom: 24px;">
        <h2 style="margin: 0 0 16px 0; font-size: 18px; color: #059669; display: flex; align-items: center;">
          <span style="margin-right: 8px;">✅</span> Citations Gained (${gained.length})
        </h2>
        <div style="background-color: #f0fdf4; border-left: 4px solid #059669; padding: 16px; border-radius: 4px;">
          ${gained.slice(0, 5).map((change) => this.renderChangeItem(change)).join('')}
          ${gained.length > 5 ? `<p style="margin: 12px 0 0 0; color: #666; font-size: 14px;">+ ${gained.length - 5} more...</p>` : ''}
        </div>
      </div>
      ` : ''}

      ${lost.length > 0 ? `
      <div style="margin-bottom: 24px;">
        <h2 style="margin: 0 0 16px 0; font-size: 18px; color: #dc2626; display: flex; align-items: center;">
          <span style="margin-right: 8px;">❌</span> Citations Lost (${lost.length})
        </h2>
        <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 16px; border-radius: 4px;">
          ${lost.slice(0, 5).map((change) => this.renderChangeItem(change)).join('')}
          ${lost.length > 5 ? `<p style="margin: 12px 0 0 0; color: #666; font-size: 14px;">+ ${lost.length - 5} more...</p>` : ''}
        </div>
      </div>
      ` : ''}

      ${rankChanges.length > 0 ? `
      <div style="margin-bottom: 24px;">
        <h2 style="margin: 0 0 16px 0; font-size: 18px; color: #2563eb; display: flex; align-items: center;">
          <span style="margin-right: 8px;">📊</span> Rank Changes (${rankChanges.length})
        </h2>
        <div style="background-color: #eff6ff; border-left: 4px solid #2563eb; padding: 16px; border-radius: 4px;">
          ${rankChanges.slice(0, 5).map((change) => this.renderChangeItem(change)).join('')}
          ${rankChanges.length > 5 ? `<p style="margin: 12px 0 0 0; color: #666; font-size: 14px;">+ ${rankChanges.length - 5} more...</p>` : ''}
        </div>
      </div>
      ` : ''}

    </div>

    <!-- Footer -->
    <div style="padding: 24px; background-color: #fafafa; border-top: 1px solid #e5e5e5; text-align: center;">
      <p style="margin: 0; color: #666; font-size: 14px;">
        Provider: <strong>${alert.provider.toUpperCase()}</strong>
      </p>
      <p style="margin: 12px 0 0 0; color: #999; font-size: 12px;">
        This is an automated alert from the Clear Cite Citation Tracking System
      </p>
    </div>

  </div>
</body>
</html>
    `;
  }

  /**
   * Render individual change item
   */
  private renderChangeItem(change: CitationChange): string {
    const severityBadge = this.getSeverityBadge(change.severity);

    if (change.changeType === 'gained') {
      return `
        <div style="margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px solid rgba(0,0,0,0.05);">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 4px;">
            <strong style="color: #333;">${change.domain}</strong>
            ${severityBadge}
          </div>
          <div style="color: #666; font-size: 14px;">Position: #${change.newPosition || '?'}</div>
          ${change.potentialCauses && change.potentialCauses.length > 0 ? `
            <div style="margin-top: 8px; font-size: 13px; color: #777;">
              <em>Possible cause: ${change.potentialCauses[0]}</em>
            </div>
          ` : ''}
        </div>
      `;
    } else if (change.changeType === 'lost') {
      return `
        <div style="margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px solid rgba(0,0,0,0.05);">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 4px;">
            <strong style="color: #333;">${change.domain}</strong>
            ${severityBadge}
          </div>
          <div style="color: #666; font-size: 14px;">Was at position: #${change.oldPosition || '?'}</div>
          ${change.potentialCauses && change.potentialCauses.length > 0 ? `
            <div style="margin-top: 8px; font-size: 13px; color: #777;">
              <em>Possible cause: ${change.potentialCauses[0]}</em>
            </div>
          ` : ''}
        </div>
      `;
    } else {
      const direction = change.changeType === 'rank_up' ? '↑' : '↓';
      const directionColor = change.changeType === 'rank_up' ? '#059669' : '#dc2626';
      return `
        <div style="margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px solid rgba(0,0,0,0.05);">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 4px;">
            <strong style="color: #333;">${change.domain}</strong>
            ${severityBadge}
          </div>
          <div style="color: #666; font-size: 14px;">
            #${change.oldPosition} → #${change.newPosition}
            <span style="color: ${directionColor}; font-weight: bold; margin-left: 8px;">${direction} ${Math.abs(change.positionChange || 0)}</span>
          </div>
        </div>
      `;
    }
  }

  /**
   * Get severity badge HTML
   */
  private getSeverityBadge(severity: Severity): string {
    const colors = {
      minor: '#6b7280',
      moderate: '#f59e0b',
      significant: '#f97316',
      critical: '#ef4444',
    };

    return `<span style="background-color: ${colors[severity]}; color: white; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; text-transform: uppercase;">${severity}</span>`;
  }

  /**
   * Get overall severity of alert
   */
  private getOverallSeverity(alert: CitationChangeAlert): Severity {
    if (alert.criticalChanges > 0) return 'critical';
    if (alert.significantChanges > 0) return 'significant';
    if (alert.changes.some((c) => c.severity === 'moderate')) return 'moderate';
    return 'minor';
  }

  /**
   * Get severity emoji
   */
  private getSeverityEmoji(severity: Severity): string {
    const emojis = {
      minor: 'ℹ️',
      moderate: '⚠️',
      significant: '🔴',
      critical: '🚨',
    };
    return emojis[severity];
  }

  /**
   * Get severity color
   */
  private getSeverityColor(severity: Severity): string {
    const colors = {
      minor: '#3b82f6',
      moderate: '#f59e0b',
      significant: '#f97316',
      critical: '#ef4444',
    };
    return colors[severity];
  }

  /**
   * Darken color for gradient
   */
  private darkenColor(hex: string): string {
    // Simple darkening by reducing RGB values
    const num = parseInt(hex.slice(1), 16);
    const r = Math.max(0, ((num >> 16) & 255) - 40);
    const g = Math.max(0, ((num >> 8) & 255) - 40);
    const b = Math.max(0, (num & 255) - 40);
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
  }
}

// ============================================================================
// Slack Alert Service
// ============================================================================

export class CitationChangeSlackService {
  /**
   * Send citation change alert via Slack
   */
  async sendAlert(
    webhookUrl: string,
    alert: CitationChangeAlert
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const payload = this.generateSlackPayload(alert);

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Slack API error: ${response.statusText}`);
      }

      return { success: true };
    } catch (error) {
      console.error('Send citation change Slack alert error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send Slack alert',
      };
    }
  }

  /**
   * Generate Slack message payload
   */
  private generateSlackPayload(alert: CitationChangeAlert) {
    const severity = this.getOverallSeverity(alert);
    const emoji = this.getSeverityEmoji(severity);
    const color = this.getSeverityColor(severity);

    // Group changes
    const gained = alert.changes.filter((c) => c.changeType === 'gained');
    const lost = alert.changes.filter((c) => c.changeType === 'lost');
    const rankChanges = alert.changes.filter(
      (c) => c.changeType === 'rank_up' || c.changeType === 'rank_down'
    );

    const blocks = [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: `${emoji} Citation Changes Detected`,
          emoji: true,
        },
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Query:* ${alert.queryText}\n*Provider:* ${alert.provider.toUpperCase()}`,
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Total Changes:*\n${alert.totalChanges}`,
          },
          {
            type: 'mrkdwn',
            text: `*Significant:*\n${alert.significantChanges}`,
          },
          {
            type: 'mrkdwn',
            text: `*Critical:*\n${alert.criticalChanges}`,
          },
          {
            type: 'mrkdwn',
            text: `*Severity:*\n${severity.toUpperCase()}`,
          },
        ],
      },
      {
        type: 'divider',
      },
    ];

    // Add gained citations
    if (gained.length > 0) {
      blocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*✅ Citations Gained (${gained.length})*\n${gained
            .slice(0, 3)
            .map((c) => `• ${c.domain} (#${c.newPosition}) - _${c.severity}_`)
            .join('\n')}${gained.length > 3 ? `\n_+ ${gained.length - 3} more..._` : ''}`,
        },
      });
    }

    // Add lost citations
    if (lost.length > 0) {
      blocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*❌ Citations Lost (${lost.length})*\n${lost
            .slice(0, 3)
            .map((c) => `• ${c.domain} (was #${c.oldPosition}) - _${c.severity}_`)
            .join('\n')}${lost.length > 3 ? `\n_+ ${lost.length - 3} more..._` : ''}`,
        },
      });
    }

    // Add rank changes
    if (rankChanges.length > 0) {
      blocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*📊 Rank Changes (${rankChanges.length})*\n${rankChanges
            .slice(0, 3)
            .map((c) => {
              const arrow = c.changeType === 'rank_up' ? '↑' : '↓';
              return `• ${c.domain} #${c.oldPosition} → #${c.newPosition} ${arrow}${Math.abs(c.positionChange || 0)}`;
            })
            .join('\n')}${rankChanges.length > 3 ? `\n_+ ${rankChanges.length - 3} more..._` : ''}`,
        },
      });
    }

    return {
      blocks,
      attachments: [
        {
          color,
          text: 'Citation tracking system detected changes in search results',
        },
      ],
    };
  }

  /**
   * Get overall severity
   */
  private getOverallSeverity(alert: CitationChangeAlert): Severity {
    if (alert.criticalChanges > 0) return 'critical';
    if (alert.significantChanges > 0) return 'significant';
    if (alert.changes.some((c) => c.severity === 'moderate')) return 'moderate';
    return 'minor';
  }

  /**
   * Get severity emoji
   */
  private getSeverityEmoji(severity: Severity): string {
    const emojis = {
      minor: ':information_source:',
      moderate: ':warning:',
      significant: ':red_circle:',
      critical: ':rotating_light:',
    };
    return emojis[severity];
  }

  /**
   * Get severity color for Slack
   */
  private getSeverityColor(severity: Severity): string {
    const colors = {
      minor: '#3b82f6',
      moderate: '#f59e0b',
      significant: '#f97316',
      critical: '#ef4444',
    };
    return colors[severity];
  }
}

// ============================================================================
// Main Alert Service
// ============================================================================

export class CitationChangeAlertService {
  private emailService: CitationChangeEmailService;
  private slackService: CitationChangeSlackService;

  constructor() {
    this.emailService = new CitationChangeEmailService();
    this.slackService = new CitationChangeSlackService();
  }

  /**
   * Send citation change alert via configured channels
   */
  async sendAlert(
    alert: CitationChangeAlert,
    options: {
      sendEmail?: boolean;
      sendSlack?: boolean;
      slackWebhook?: string;
    }
  ): Promise<AlertDeliveryResult> {
    const result: AlertDeliveryResult = {
      success: true,
      emailSent: false,
      slackSent: false,
    };

    // Send email
    if (options.sendEmail) {
      const emailResult = await this.emailService.sendAlert(alert);
      result.emailSent = emailResult.success;
      if (!emailResult.success) {
        result.emailError = emailResult.error;
        result.success = false;
      }
    }

    // Send Slack
    if (options.sendSlack && options.slackWebhook) {
      const slackResult = await this.slackService.sendAlert(
        options.slackWebhook,
        alert
      );
      result.slackSent = slackResult.success;
      if (!slackResult.success) {
        result.slackError = slackResult.error;
        result.success = false;
      }
    }

    return result;
  }
}
