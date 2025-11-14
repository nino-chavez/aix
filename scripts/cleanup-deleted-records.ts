/**
 * Automated Cleanup Script for Soft-Deleted Records
 *
 * Purpose: Permanently delete records that have been soft-deleted for more than
 * the retention period (default: 90 days).
 *
 * Usage:
 *   npm run cleanup:deleted          # Default 90 days
 *   npm run cleanup:deleted -- 30    # Custom retention (30 days)
 *
 * Schedule: Run monthly via cron or manually as needed
 */

import { createClient } from '@supabase/supabase-js';
import { SOFT_DELETE_TABLES } from '../lib/database/soft-delete';

// Get retention days from command line or use default
const retentionDays = parseInt(process.argv[2] || '90', 10);

async function cleanupDeletedRecords() {
  console.log('🧹 Starting cleanup of soft-deleted records...');
  console.log(`📅 Retention period: ${retentionDays} days\n`);

  // Initialize Supabase client with service role
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('❌ Error: Missing Supabase credentials');
    console.error('   NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
    console.error('   SUPABASE_SERVICE_ROLE_KEY:', serviceRoleKey ? '✓' : '✗');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  let totalPurged = 0;
  const results: { table: string; count: number; error?: string }[] = [];

  // Process each table
  for (const tableName of SOFT_DELETE_TABLES) {
    try {
      console.log(`Processing ${tableName}...`);

      const { data, error } = await supabase.rpc('purge_old_deleted_records', {
        table_name: tableName,
        retention_days: retentionDays,
      });

      if (error) {
        console.error(`  ❌ Error: ${error.message}`);
        results.push({ table: tableName, count: 0, error: error.message });
        continue;
      }

      const purgedCount = data || 0;
      totalPurged += purgedCount;
      results.push({ table: tableName, count: purgedCount });

      if (purgedCount > 0) {
        console.log(`  ✓ Purged ${purgedCount} record(s)`);
      } else {
        console.log(`  ✓ No records to purge`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.error(`  ❌ Exception: ${message}`);
      results.push({ table: tableName, count: 0, error: message });
    }
  }

  // Print summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 Cleanup Summary');
  console.log('='.repeat(60));
  console.log(`Total records purged: ${totalPurged}`);
  console.log(`Tables processed: ${SOFT_DELETE_TABLES.length}`);
  console.log(`Retention period: ${retentionDays} days\n`);

  console.log('Per-table results:');
  for (const result of results) {
    const status = result.error ? '❌' : '✓';
    const count = result.error ? `Error: ${result.error}` : `${result.count} purged`;
    console.log(`  ${status} ${result.table.padEnd(25)} ${count}`);
  }

  console.log('\n✅ Cleanup complete!\n');

  // Exit with error code if any table failed
  const hasErrors = results.some((r) => r.error);
  process.exit(hasErrors ? 1 : 0);
}

// Run cleanup
cleanupDeletedRecords().catch((error) => {
  console.error('\n❌ Fatal error during cleanup:');
  console.error(error);
  process.exit(1);
});
