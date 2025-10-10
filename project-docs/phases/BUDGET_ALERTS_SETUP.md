# Budget Alerts Setup Guide

This guide explains how to configure email and Slack alerts for the budget management system.

## Table of Contents

- [Email Alerts (Resend)](#email-alerts-resend)
- [Slack Alerts](#slack-alerts)
- [Testing Alerts](#testing-alerts)
- [Troubleshooting](#troubleshooting)

---

## Email Alerts (Resend)

Budget alerts are sent via [Resend](https://resend.com), a modern email API.

### Prerequisites

- Resend account (free tier available)
- Verified domain (for production) or use Resend's test domain (for development)

### Setup Steps

#### 1. Create Resend Account

1. Go to https://resend.com
2. Sign up for a free account
3. Verify your email address

#### 2. Get API Key

1. Navigate to **API Keys** in the Resend dashboard
2. Click **Create API Key**
3. Give it a name (e.g., "AEO Geo Budget Alerts")
4. Select permissions: **Sending access**
5. Copy the API key (you won't be able to see it again!)

#### 3. Verify Domain (Production Only)

For production use, you need to verify your domain:

1. Go to **Domains** in Resend dashboard
2. Click **Add Domain**
3. Enter your domain (e.g., `yourdomain.com`)
4. Add the provided DNS records to your domain registrar:
   - SPF record
   - DKIM records
   - DMARC record (optional but recommended)
5. Wait for verification (usually 5-30 minutes)

**For Development:** You can use Resend's test domain (`onboarding@resend.dev`) without verification.

#### 4. Configure Environment Variables

Add these variables to your `.env.local` file:

```env
# Email (Resend)
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxx
RESEND_FROM_EMAIL=alerts@yourdomain.com
RESEND_ADMIN_EMAIL=admin@yourdomain.com
```

**Variables Explained:**
- `RESEND_API_KEY`: Your Resend API key from step 2
- `RESEND_FROM_EMAIL`: The "from" address for alerts (must be from your verified domain)
- `RESEND_ADMIN_EMAIL`: Where to send budget alerts (can be any email address)

**Development Mode:**
If `RESEND_API_KEY` is not set, alerts will be logged to the console instead of sent.

#### 5. Restart Application

```bash
npm run dev
```

#### 6. Test Email Delivery

Use the testing utility (see [Testing Alerts](#testing-alerts) section).

---

## Slack Alerts

Budget alerts can be sent to Slack channels via incoming webhooks.

### Prerequisites

- Slack workspace with admin permissions
- Channel where alerts should be posted

### Setup Steps

#### 1. Create Slack App

1. Go to https://api.slack.com/apps
2. Click **Create New App**
3. Choose **From scratch**
4. Enter app name: "Budget Alerts"
5. Select your workspace
6. Click **Create App**

#### 2. Enable Incoming Webhooks

1. In your app's settings, go to **Incoming Webhooks**
2. Toggle **Activate Incoming Webhooks** to **On**
3. Click **Add New Webhook to Workspace**
4. Select the channel where alerts should be posted (e.g., `#budget-alerts`)
5. Click **Allow**
6. Copy the webhook URL (looks like: `https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXX`)

#### 3. Configure Budget with Slack Webhook

You configure Slack webhooks per budget in the UI:

1. Go to **Admin Dashboard** → **Budgets**
2. Click **Create Budget** or edit an existing budget
3. Under **Notification Channels**, enable **Slack Alerts**
4. Paste your webhook URL in the **Slack Webhook URL** field
5. Save the budget

**Per-Budget Configuration:** Each budget can have its own Slack webhook, allowing you to send different budget alerts to different channels.

#### 4. Customize Alert Appearance (Optional)

You can customize the Slack app appearance:

1. In your app settings, go to **Basic Information**
2. Scroll to **Display Information**
3. Upload an app icon (e.g., 📊 or 💰 emoji)
4. Set app description: "Budget threshold alerts for cost management"
5. Set background color (e.g., `#3B82F6` for blue)

#### 5. Test Slack Delivery

Use the testing utility (see [Testing Alerts](#testing-alerts) section).

---

## Testing Alerts

A testing utility is provided to verify alert delivery without waiting for real budget thresholds to be crossed.

### Test Alert Script

Create a test budget and trigger an alert:

```bash
# Run the alert test utility
npx tsx scripts/test-budget-alert.ts
```

This script will:
1. Create a test budget
2. Simulate reaching a threshold
3. Trigger an alert
4. Send to configured channels
5. Clean up test data

### Manual Testing

You can also manually test by:

1. Creating a budget with a very low amount (e.g., $1.00)
2. Executing a few test queries to exceed the budget
3. Manually triggering alert check:

```typescript
import { checkAndTriggerAlerts } from '@/lib/services/budget-alert-trigger';

await checkAndTriggerAlerts('budget-id-here');
```

### Verify Delivery

**Email:**
- Check the inbox for `RESEND_ADMIN_EMAIL`
- Check Resend dashboard → **Logs** for delivery status
- Look for console logs: `✅ Email alert sent: [email-id]`

**Slack:**
- Check the configured Slack channel
- Look for a message with budget alert details
- Check console logs: `✅ Slack alert sent`

---

## Troubleshooting

### Email Alerts Not Sending

**Issue:** Email alerts are not being received

**Solutions:**

1. **Check API Key:**
   ```bash
   # Verify RESEND_API_KEY is set
   echo $RESEND_API_KEY
   ```
   - Make sure it starts with `re_`
   - Regenerate key if needed

2. **Check Domain Verification:**
   - Go to Resend dashboard → **Domains**
   - Ensure domain status is "Verified"
   - Re-verify DNS records if needed

3. **Check From Address:**
   - `RESEND_FROM_EMAIL` must use your verified domain
   - Example: `alerts@yourdomain.com` (not `alerts@gmail.com`)

4. **Check Resend Logs:**
   - Go to Resend dashboard → **Logs**
   - Look for failed sends and error messages
   - Common errors:
     - `Domain not verified` → Verify domain
     - `Invalid from address` → Update `RESEND_FROM_EMAIL`
     - `Rate limit exceeded` → Upgrade plan or wait

5. **Check Spam Folder:**
   - Budget alerts might be filtered as spam
   - Add sender to contacts/allowlist

6. **Check Console Logs:**
   ```
   ❌ Email alert error: [error message]
   ```

### Slack Alerts Not Sending

**Issue:** Slack alerts are not appearing in channel

**Solutions:**

1. **Check Webhook URL:**
   - Must start with `https://hooks.slack.com/services/`
   - Verify it's correctly saved in budget configuration
   - Regenerate webhook if needed

2. **Check Webhook Status:**
   - In Slack app settings → **Incoming Webhooks**
   - Ensure webhook is active (not revoked)
   - Test webhook with curl:
     ```bash
     curl -X POST -H 'Content-type: application/json' \
       --data '{"text":"Test message"}' \
       YOUR_WEBHOOK_URL
     ```

3. **Check Channel Permissions:**
   - Ensure the app has permission to post in the channel
   - Re-add webhook to channel if needed

4. **Check Response:**
   - Look for console logs: `❌ Slack alert error: [error]`
   - Common errors:
     - `invalid_payload` → Internal error (report bug)
     - `channel_not_found` → Channel was deleted
     - `invalid_token` → Webhook was revoked

5. **Webhook Per Budget:**
   - Remember: Each budget needs its own webhook configuration
   - Check that the specific budget has Slack alerts enabled
   - Verify webhook URL is saved for that budget

### Alerts Not Triggering

**Issue:** Budget thresholds are crossed but no alerts are sent

**Solutions:**

1. **Check Alert Thresholds:**
   - Ensure threshold checkboxes are enabled in budget config
   - At least one threshold must be enabled (50%, 80%, 90%, 100%)

2. **Check Budget Status:**
   - Budget must be `is_active: true`
   - Check database: `SELECT * FROM budgets WHERE id = 'budget-id';`

3. **Check Alert Channels:**
   - At least one channel must be enabled (`email_alerts` or `slack_alerts`)
   - Both channels can be enabled simultaneously

4. **Check Alert Deduplication:**
   - Alerts are only sent once per threshold per period
   - Check database: `SELECT * FROM budget_alerts WHERE budget_id = 'budget-id';`
   - If alert already sent, it won't trigger again until next period

5. **Manually Trigger Check:**
   ```typescript
   import { checkAndTriggerAlerts } from '@/lib/services/budget-alert-trigger';

   const result = await checkAndTriggerAlerts('budget-id');
   console.log(result);
   // { success: true, alertsTriggered: 1, errors: [] }
   ```

6. **Check Automatic Triggering:**
   - Alerts should trigger automatically after cost tracking
   - Verify `checkAllBudgetsForAlerts()` is called in cost tracking flow
   - Check `app/actions/cost-tracking.ts` for integration

### Development Mode Issues

**Issue:** Alerts work in production but not in development

**Solutions:**

1. **Missing Environment Variables:**
   - Copy `.env.example` to `.env.local`
   - Set all required variables
   - Restart dev server: `npm run dev`

2. **Console-Only Mode:**
   - Without `RESEND_API_KEY`, emails are logged to console only
   - This is expected behavior for development
   - Check terminal output for: `📧 Email Alert (Development Mode):`

3. **Database Connection:**
   - Ensure Supabase is running: `supabase status`
   - Check database connection: `psql $DATABASE_URL`
   - Run migrations: `supabase db reset`

---

## Best Practices

### Email

- ✅ **Verify your domain** for production use
- ✅ **Use descriptive from addresses** (e.g., `budget-alerts@company.com`)
- ✅ **Monitor Resend dashboard** for delivery rates
- ✅ **Set up SPF, DKIM, and DMARC** for better deliverability
- ❌ **Don't use free email providers** (Gmail, Yahoo) as from addresses

### Slack

- ✅ **Use dedicated channels** for alerts (e.g., `#budget-alerts`)
- ✅ **Set up multiple webhooks** for different teams/budgets
- ✅ **Customize app appearance** for easy identification
- ✅ **Document webhook URLs** in team password manager
- ❌ **Don't share webhook URLs** publicly (they're secret!)

### Security

- ✅ **Store API keys in environment variables** (never in code)
- ✅ **Use different keys** for development and production
- ✅ **Rotate keys periodically** (every 90 days)
- ✅ **Restrict API key permissions** to minimum required
- ❌ **Don't commit `.env.local`** to version control

---

## Support

### Resend Support

- Documentation: https://resend.com/docs
- Status Page: https://status.resend.com
- Support: support@resend.com

### Slack Support

- API Documentation: https://api.slack.com/messaging/webhooks
- Community: https://community.slack.com
- Support: https://slack.com/help

### Application Support

For issues with the budget alert system itself:

1. Check application logs
2. Review error messages in console
3. Check database state
4. Run test utility
5. Report bugs via GitHub issues
