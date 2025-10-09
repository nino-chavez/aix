/**
 * Budget Alert Testing Utility
 *
 * Tests email and Slack alert delivery without waiting for real budget thresholds.
 *
 * Usage:
 *   npx tsx scripts/test-budget-alert.ts
 *   npx tsx scripts/test-budget-alert.ts --threshold 80
 *   npx tsx scripts/test-budget-alert.ts --email-only
 *   npx tsx scripts/test-budget-alert.ts --slack-only
 */

import { AlertService, type BudgetAlertData } from '../lib/services/alert-service';

// Parse command line arguments
const args = process.argv.slice(2);
const flags = {
  threshold: parseInt(args.find(arg => arg.startsWith('--threshold='))?.split('=')[1] || '80') as 50 | 80 | 90 | 100,
  emailOnly: args.includes('--email-only'),
  slackOnly: args.includes('--slack-only'),
  slackWebhook: args.find(arg => arg.startsWith('--slack-webhook='))?.split('=')[1],
};

// Validate threshold
if (![50, 80, 90, 100].includes(flags.threshold)) {
  console.error('❌ Invalid threshold. Must be one of: 50, 80, 90, 100');
  process.exit(1);
}

// Validate channel selection
if (flags.emailOnly && flags.slackOnly) {
  console.error('❌ Cannot specify both --email-only and --slack-only');
  process.exit(1);
}

console.log('🧪 Budget Alert Test Utility\n');
console.log('Configuration:');
console.log(`  Threshold: ${flags.threshold}%`);
console.log(`  Email: ${!flags.slackOnly ? '✅' : '❌'}`);
console.log(`  Slack: ${!flags.emailOnly ? '✅' : '❌'}`);
if (flags.slackWebhook) {
  console.log(`  Slack Webhook: ${flags.slackWebhook.substring(0, 30)}...`);
}
console.log();

// Create test alert data
const testAlertData: BudgetAlertData = {
  budgetId: 'test-budget-id',
  budgetName: 'Test Budget',
  scope: 'organization',
  scopeName: 'Test Organization',
  threshold: flags.threshold,
  currentSpend: flags.threshold === 50 ? 500 : flags.threshold === 80 ? 800 : flags.threshold === 90 ? 900 : 1000,
  budgetAmount: 1000,
  percentageConsumed: flags.threshold,
  period: 'monthly',
  periodStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString(),
  periodEnd: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString(),
  enforcementMode: 'soft',
  estimatedDaysRemaining: 10,
  burnRate: 50,
};

async function runTest() {
  console.log('📤 Sending test alert...\n');

  try {
    const alertService = new AlertService();

    const result = await alertService.sendBudgetAlert(testAlertData, {
      email: !flags.slackOnly,
      slack: !flags.emailOnly,
      slackWebhookUrl: flags.slackWebhook,
    });

    console.log('\n📊 Results:');
    console.log(`  Success: ${result.success ? '✅' : '❌'}`);
    console.log(`  Channels Sent: ${result.channelsSent.join(', ') || 'none'}`);

    if (Object.keys(result.errors).length > 0) {
      console.log('\n❌ Errors:');
      for (const [channel, error] of Object.entries(result.errors)) {
        console.log(`  ${channel}: ${error}`);
      }
    }

    console.log('\n✅ Test complete!');
    console.log();

    // Show next steps
    if (result.success) {
      console.log('Next steps:');
      if (result.channelsSent.includes('email')) {
        console.log(`  📧 Check inbox: ${process.env.RESEND_ADMIN_EMAIL || 'admin@yourdomain.com'}`);
        console.log(`  📊 Check Resend dashboard: https://resend.com/emails`);
      }
      if (result.channelsSent.includes('slack')) {
        console.log(`  💬 Check Slack channel for alert message`);
      }
      if (!process.env.RESEND_API_KEY) {
        console.log(`  ⚠️  Email sent in development mode (console only)`);
        console.log(`  ℹ️  Set RESEND_API_KEY in .env.local for real delivery`);
      }
    } else {
      console.log('Troubleshooting:');
      console.log('  1. Check environment variables in .env.local');
      console.log('  2. Verify RESEND_API_KEY is set and valid');
      console.log('  3. Verify RESEND_FROM_EMAIL uses verified domain');
      console.log('  4. For Slack, verify webhook URL is correct');
      console.log('  5. Check logs above for specific errors');
      console.log();
      console.log('See docs/BUDGET_ALERTS_SETUP.md for detailed setup instructions.');
    }

    process.exit(result.success ? 0 : 1);
  } catch (error) {
    console.error('\n❌ Test failed:', error);
    console.error();
    console.error('Troubleshooting:');
    console.error('  1. Ensure all dependencies are installed: npm install');
    console.error('  2. Check environment variables in .env.local');
    console.error('  3. See docs/BUDGET_ALERTS_SETUP.md for setup guide');
    process.exit(1);
  }
}

// Run test
runTest();
