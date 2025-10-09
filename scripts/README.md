# Scripts

Utility scripts for development, testing, and maintenance.

## Budget Alert Testing

### test-budget-alert.ts

Tests budget alert delivery via email and Slack without waiting for real budget thresholds.

**Usage:**

```bash
# Test both email and Slack (default: 80% threshold)
npx tsx scripts/test-budget-alert.ts

# Test specific threshold
npx tsx scripts/test-budget-alert.ts --threshold=50
npx tsx scripts/test-budget-alert.ts --threshold=80
npx tsx scripts/test-budget-alert.ts --threshold=90
npx tsx scripts/test-budget-alert.ts --threshold=100

# Test email only
npx tsx scripts/test-budget-alert.ts --email-only

# Test Slack only with custom webhook
npx tsx scripts/test-budget-alert.ts --slack-only --slack-webhook=https://hooks.slack.com/services/...

# Combined options
npx tsx scripts/test-budget-alert.ts --threshold=90 --email-only
```

**Options:**
- `--threshold=<50|80|90|100>` - Budget threshold percentage to test (default: 80)
- `--email-only` - Test email alerts only (skip Slack)
- `--slack-only` - Test Slack alerts only (skip email)
- `--slack-webhook=<url>` - Custom Slack webhook URL for testing

**Prerequisites:**

For email testing:
- `RESEND_API_KEY` set in `.env.local` (optional, will log to console without)
- `RESEND_FROM_EMAIL` set (defaults to alerts@yourdomain.com)
- `RESEND_ADMIN_EMAIL` set (defaults to admin@yourdomain.com)

For Slack testing:
- Slack webhook URL (pass via `--slack-webhook` or configure in budget)

**Example Output:**

```
🧪 Budget Alert Test Utility

Configuration:
  Threshold: 80%
  Email: ✅
  Slack: ✅

📤 Sending test alert...

📧 Email Alert (Development Mode): { ... }
✅ Slack alert sent

📊 Results:
  Success: ✅
  Channels Sent: email, slack

✅ Test complete!

Next steps:
  📧 Check inbox: admin@yourdomain.com
  📊 Check Resend dashboard: https://resend.com/emails
  💬 Check Slack channel for alert message
  ⚠️  Email sent in development mode (console only)
  ℹ️  Set RESEND_API_KEY in .env.local for real delivery
```

**Troubleshooting:**

See [docs/BUDGET_ALERTS_SETUP.md](../docs/BUDGET_ALERTS_SETUP.md) for detailed setup instructions and troubleshooting.

---

## Future Scripts

Additional scripts will be added here as needed:

- Database migrations
- Seed data generation
- Cost calculation reconciliation
- Performance benchmarking
- Report generation
