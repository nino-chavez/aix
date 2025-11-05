# Scheduled Reports

Automated report generation and email delivery system.

## Overview

The scheduled reports feature allows organizations to configure automated reports that are generated and emailed on a schedule (daily, weekly, or monthly). Reports aggregate analytics data and present it in professional HTML emails.

## Features

- **5 Pre-built Templates**: Executive Summary, Detailed Analytics, Competitive Intelligence, Content Performance, Cost Analysis
- **Flexible Scheduling**: Daily, weekly, or monthly with timezone support
- **Email Delivery**: Automatic email sending via Resend
- **Manual Execution**: "Run Now" button for immediate report generation
- **Execution Tracking**: Full history of report executions with metrics
- **Performance Monitoring**: Track generation time, delivery time, and recipient status

## Setup

### Required Environment Variables

```env
# Required for email delivery
RESEND_API_KEY=re_your_api_key_here

# Optional (with defaults)
RESEND_FROM_EMAIL=reports@yourdomain.com
RESEND_REPLY_TO_EMAIL=noreply@yourdomain.com

# Required for automated cron execution
CRON_SECRET=your_random_secret_here
```

### Vercel Configuration

The cron job is configured in `vercel.json` to run every hour:

```json
{
  "crons": [
    {
      "path": "/api/cron/reports",
      "schedule": "0 * * * *"
    }
  ]
}
```

### Setting up CRON_SECRET

1. Generate a random secret:
   ```bash
   openssl rand -base64 32
   ```

2. Add to Vercel environment variables:
   - Go to your Vercel project settings
   - Navigate to Environment Variables
   - Add `CRON_SECRET` with your generated value
   - Redeploy the application

## Usage

### Creating a Scheduled Report

1. Navigate to **Settings → Reports**
2. Click **"New Report"**
3. Fill out the form:
   - **Basic Info**: Name and description
   - **Configuration**: Template type, date range, format
   - **Schedule**: Frequency, time, and timezone
   - **Recipients**: Email addresses (comma or newline separated)
4. Click **"Create Report"**

### Managing Reports

- **Run Now**: Execute the report immediately
- **Pause/Resume**: Temporarily stop/start the schedule
- **Delete**: Remove the scheduled report

### Report Templates

#### Executive Summary
High-level overview with key metrics, trends, and recommendations.
- Summary statistics
- Citation trends
- Top performing queries
- Competitive position
- Key recommendations

#### Detailed Analytics
Comprehensive analytics with all metrics and breakdowns.
- Overview statistics
- Provider performance comparison
- Citation analysis
- Query performance
- Domain rankings
- Trend analysis

#### Competitive Intelligence
Focus on competitive positioning and market share.
- Market share overview
- Competitor analysis
- Citation opportunities
- Competitive trends
- Win/loss analysis

#### Content Performance
Track content effectiveness and ROI.
- Content summary
- Best performing content
- Content opportunities
- Topic analysis
- Recommended actions

#### Cost Analysis
Detailed cost tracking and optimization.
- Cost overview
- Cost trends
- Cost by provider
- Cost efficiency metrics
- Cost forecast
- Savings opportunities

## Architecture

### Database Tables

**report_templates**
- Pre-built and custom report templates
- Section configurations
- Default settings

**scheduled_reports**
- Report configurations
- Schedule settings (frequency, time, timezone)
- Recipients and format preferences
- Trigger calculates `next_scheduled_at` automatically

**report_executions**
- Execution history
- Generated report data
- Performance metrics (generation time, delivery time)
- Recipient tracking (sent/failed)

### Services

**ReportDataAggregator**
- Aggregates data from analytics tables
- Calculates metrics and statistics
- Generates trend data

**ReportGenerator**
- Renders HTML reports from aggregated data
- Professional email-friendly styling
- Section-based template system

**EmailService**
- Resend integration
- Per-recipient tracking
- Attachment support (PDF/CSV)

**ScheduledReportsService**
- CRUD operations for reports
- Report execution logic
- Status management

### API Endpoints

**POST /api/cron/reports** (Automated)
- Called by Vercel Cron every hour
- Executes all due reports
- Requires `CRON_SECRET` authentication

**GET /api/cron/reports/test** (Development Only)
- Manual test endpoint for local development
- No authentication required in dev mode
- Returns test execution results

## Testing

### Local Development

1. Create a test report with a future schedule
2. Test manual execution:
   ```bash
   curl http://localhost:3000/api/cron/reports/test
   ```

3. Or use the "Run Now" button in the UI

### Production

Monitor cron executions in Vercel dashboard:
1. Go to your project in Vercel
2. Navigate to **Deployments** → **Functions**
3. View cron execution logs

## Report Data Structure

Each report includes:

```typescript
{
  generated_at: string;
  date_range: {
    start_date: string;
    end_date: string;
    label: string;
  };
  organization: {
    id: string;
    name: string;
  };
  sections: [{
    type: string;
    title: string;
    data: object;
  }];
  summary: {
    total_queries: number;
    total_citations: number;
    avg_citation_rate: number;
    cost_total: number;
  };
}
```

## Performance Metrics

Each execution tracks:
- **Generation Time**: Time to aggregate data and render HTML
- **Delivery Time**: Time to send emails
- **Total Time**: End-to-end execution time
- **Recipients**: Successfully sent vs failed

## Troubleshooting

### Reports Not Sending

1. Check `RESEND_API_KEY` is configured
2. Verify email addresses are valid
3. Check execution history for error messages
4. Review Vercel function logs

### Cron Not Running

1. Verify `vercel.json` is committed
2. Check `CRON_SECRET` is set in Vercel
3. Ensure cron is enabled in Vercel project settings
4. Review cron execution logs in Vercel dashboard

### Wrong Schedule Time

1. Check timezone setting in report configuration
2. Verify `next_scheduled_at` in database
3. Remember: cron runs every hour, so reports execute on the hour they're due

## Future Enhancements

- [ ] PDF attachment generation
- [ ] CSV data exports
- [ ] Custom template builder
- [ ] Report preview before scheduling
- [ ] Execution history viewer in UI
- [ ] Advanced filtering options
- [ ] Report sharing/collaboration
- [ ] Slack/Teams integration
- [ ] Custom branding options
- [ ] A/B testing for report content

## Support

For issues or questions:
1. Check execution history in the UI
2. Review Vercel function logs
3. Check database `report_executions` table
4. Verify environment variables are set
