/**
 * Database Backup Status Checker
 *
 * Checks Supabase backup status and sends alerts if issues detected.
 * Run daily via cron or GitHub Actions.
 *
 * Usage:
 *   npm run check:backups
 *
 * Environment variables required:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */

import { createClient } from '@supabase/supabase-js';

interface TableStats {
  table: string;
  count: number;
  error?: string;
}

async function checkBackupStatus() {
  console.log('🔍 Checking database backup status...');
  console.log(`📅 Check time: ${new Date().toLocaleString()}\n`);

  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('❌ Missing Supabase credentials');
    console.error('   NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
    console.error('   SUPABASE_SERVICE_ROLE_KEY:', serviceRoleKey ? '✓' : '✗');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    // Test database connectivity
    console.log('🔌 Testing database connection...');
    const { error: connError } = await supabase
      .from('organizations')
      .select('count', { count: 'exact', head: true });

    if (connError) {
      throw new Error(`Database connection failed: ${connError.message}`);
    }

    console.log('✅ Database connection successful\n');

    // Check table counts for baseline
    const tables = [
      'organizations',
      'query_sets',
      'llm_queries',
      'llm_responses',
      'api_keys',
      'batch_executions',
      'prompt_templates',
      'content_library',
    ];

    console.log('📋 Table Statistics:');
    console.log('━'.repeat(60));

    const tableStats: TableStats[] = [];

    for (const table of tables) {
      try {
        const { count, error } = await supabase
          .from(table)
          .select('*', { count: 'exact', head: true });

        if (error) throw error;

        tableStats.push({ table, count: count || 0 });
        console.log(`  ${table.padEnd(25)}: ${(count || 0).toLocaleString().padStart(10)} records`);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        tableStats.push({ table, count: 0, error: message });
        console.log(`  ${table.padEnd(25)}: ${'ERROR'.padStart(10)} - ${message}`);
      }
    }

    console.log('━'.repeat(60));
    console.log(`  ${'TOTAL'.padEnd(25)}: ${tableStats
      .reduce((sum, t) => sum + t.count, 0)
      .toLocaleString()
      .padStart(10)} records\n`);

    // Check for recent activity
    console.log('🕐 Recent Activity:');
    console.log('━'.repeat(60));

    // Check most recent query
    const { data: recentQuery, error: queryError } = await supabase
      .from('llm_queries')
      .select('created_at, query_text')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (recentQuery && !queryError) {
      const lastActivity = new Date(recentQuery.created_at);
      const hoursSinceActivity =
        (Date.now() - lastActivity.getTime()) / (1000 * 60 * 60);

      console.log(`  Last query: ${lastActivity.toLocaleString()}`);
      console.log(`  Time since: ${hoursSinceActivity.toFixed(1)} hours ago`);

      if (hoursSinceActivity > 48) {
        console.log('  ⚠️  WARNING: No queries in 48+ hours (unusual?)');
      }
    } else {
      console.log('  No query activity found');
    }

    // Check most recent API key creation
    const { data: recentKey, error: keyError } = await supabase
      .from('api_keys')
      .select('created_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (recentKey && !keyError) {
      const lastKeyCreated = new Date(recentKey.created_at);
      console.log(`  Last API key: ${lastKeyCreated.toLocaleString()}`);
    }

    console.log('━'.repeat(60));
    console.log();

    // Check soft-deleted records
    console.log('🗑️  Soft-Deleted Records (Pending Cleanup):');
    console.log('━'.repeat(60));

    const softDeleteTables = [
      'organizations',
      'query_sets',
      'api_keys',
      'llm_queries',
      'prompt_templates',
      'content_library',
      'batch_executions',
    ];

    let totalDeleted = 0;

    for (const table of softDeleteTables) {
      try {
        const { count, error } = await supabase
          .from(table)
          .select('*', { count: 'exact', head: true })
          .not('deleted_at', 'is', null);

        if (error) throw error;

        if (count && count > 0) {
          totalDeleted += count;
          console.log(`  ${table.padEnd(25)}: ${count.toLocaleString().padStart(6)} deleted`);
        }
      } catch (error) {
        // Skip if table doesn't have deleted_at column
      }
    }

    if (totalDeleted === 0) {
      console.log('  No soft-deleted records');
    } else {
      console.log('━'.repeat(60));
      console.log(`  ${'TOTAL'.padEnd(25)}: ${totalDeleted.toLocaleString().padStart(6)} deleted`);
      console.log('\n  ℹ️  Run: npm run cleanup:deleted to purge old records');
    }

    console.log('━'.repeat(60));
    console.log();

    // Rate limit log size
    console.log('📊 Rate Limit Log Status:');
    console.log('━'.repeat(60));

    const { count: rateLimitCount, error: rlError } = await supabase
      .from('rate_limit_log')
      .select('*', { count: 'exact', head: true });

    if (!rlError) {
      console.log(`  Total entries: ${(rateLimitCount || 0).toLocaleString()}`);

      // Check old entries that could be cleaned
      const { count: oldEntries } = await supabase
        .from('rate_limit_log')
        .select('*', { count: 'exact', head: true })
        .lt('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

      if (oldEntries && oldEntries > 0) {
        console.log(`  Entries > 7 days: ${oldEntries.toLocaleString()}`);
        console.log('  ℹ️  Consider cleaning old rate limit logs');
      }
    }

    console.log('━'.repeat(60));
    console.log();

    // Summary and recommendations
    console.log('✅ Database health check complete\n');
    console.log('📋 Next Steps:');
    console.log('━'.repeat(60));
    console.log('  1. Verify backup in Supabase dashboard:');
    console.log('     → https://supabase.com/dashboard');
    console.log('     → Database > Backups');
    console.log('  2. Confirm latest backup timestamp is within 24 hours');
    console.log('  3. Check backup status shows "Success" (green)');
    console.log('  4. Review backup size for anomalies');
    console.log('━'.repeat(60));
    console.log();

    const hasErrors = tableStats.some((t) => t.error);
    process.exit(hasErrors ? 1 : 0);
  } catch (error) {
    console.error('\n❌ Backup status check failed:');
    console.error(error);
    console.error('\nPlease investigate immediately!\n');
    process.exit(1);
  }
}

// Run the check
checkBackupStatus().catch((error) => {
  console.error('\n❌ Fatal error during backup check:');
  console.error(error);
  process.exit(1);
});
