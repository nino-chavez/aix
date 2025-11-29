#!/usr/bin/env tsx
/**
 * AIX Query and Citation Data Cleanup Script
 *
 * Purpose: Clean up query execution history to test new citation extraction fixes
 *
 * PRESERVES:
 *   - Organizations
 *   - Users and team members
 *   - API keys and settings
 *   - Brand configurations
 *   - Reports and schedules
 *
 * REMOVES:
 *   - All query executions and responses
 *   - All citations
 *   - Content briefs and opportunities
 *   - Content gaps
 *   - Competitive benchmarks
 *   - Brand alerts
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import pg from 'pg';
import * as readline from 'readline';

const { Client } = pg;

config({ path: resolve(__dirname, '../.env.local') });

const DATABASE_URL = process.env.DIRECT_URL || process.env.DATABASE_URL!;

interface TableCount {
  table_name: string;
  count: number;
  status: string;
}

async function getCounts(client: pg.Client): Promise<TableCount[]> {
  const queries = [
    { name: 'Organizations', table: 'organizations', preserve: true },
    { name: 'Users', table: 'auth.users', preserve: true },
    { name: 'Team Members', table: 'organization_members', preserve: true },
    { name: 'API Keys', table: 'organization_api_keys', preserve: true },
    { name: 'LLM Queries', table: 'llm_queries', preserve: false },
    { name: 'LLM Responses', table: 'llm_responses', preserve: false },
    { name: 'Citations', table: 'citations', preserve: false },
    { name: 'Content Briefs', table: 'content_briefs', preserve: false },
    { name: 'Content Opportunities', table: 'content_opportunities', preserve: false },
    { name: 'Content Gaps', table: 'content_gaps', preserve: false },
    { name: 'Competitive Benchmarks', table: 'competitive_benchmarks', preserve: false },
    { name: 'Brand Alerts', table: 'brand_alerts', preserve: false },
    { name: 'Client Scores', table: 'client_scores', preserve: false },
  ];

  const counts: TableCount[] = [];

  for (const q of queries) {
    try {
      const result = await client.query(`SELECT COUNT(*) FROM ${q.table}`);
      counts.push({
        table_name: q.name,
        count: parseInt(result.rows[0].count),
        status: q.preserve ? '✅ WILL PRESERVE' : '🗑️  WILL DELETE',
      });
    } catch (error) {
      counts.push({
        table_name: q.name,
        count: 0,
        status: '⚠️  TABLE NOT FOUND',
      });
    }
  }

  return counts;
}

async function askConfirmation(message: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(`${message} (yes/no): `, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y');
    });
  });
}

async function cleanup() {
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║   AIX Query and Citation Data Cleanup                      ║');
  console.log('╚══════════════════════════════════════════════════════════════╝');
  console.log('');

  const client = new Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  try {
    await client.connect();
    console.log('✅ Connected to production database\n');

    // Phase 1: Show current counts
    console.log('📊 Current Data Counts:');
    console.log('─'.repeat(60));
    const beforeCounts = await getCounts(client);

    const maxNameLength = Math.max(...beforeCounts.map(c => c.table_name.length));
    beforeCounts.forEach(c => {
      const padding = ' '.repeat(maxNameLength - c.table_name.length);
      console.log(`   ${c.table_name}${padding}  ${c.count.toString().padStart(6)}  ${c.status}`);
    });
    console.log('');

    // Calculate totals
    const preserveCount = beforeCounts.filter(c => c.status.includes('PRESERVE')).reduce((sum, c) => sum + c.count, 0);
    const deleteCount = beforeCounts.filter(c => c.status.includes('DELETE')).reduce((sum, c) => sum + c.count, 0);

    console.log('📈 Summary:');
    console.log('─'.repeat(60));
    console.log(`   Records to preserve: ${preserveCount.toLocaleString()}`);
    console.log(`   Records to delete:   ${deleteCount.toLocaleString()}`);
    console.log('');

    // Safety check
    if (preserveCount === 0) {
      console.log('⚠️  WARNING: No preserved data found!');
      console.log('   This might indicate a connection issue or wrong database.');
      console.log('');
      const proceed = await askConfirmation('Are you SURE you want to continue?');
      if (!proceed) {
        console.log('\n❌ Cleanup cancelled by user');
        return;
      }
    }

    if (deleteCount === 0) {
      console.log('✅ No data to delete. Database is already clean!');
      return;
    }

    // Confirm deletion
    console.log('⚠️  THIS WILL PERMANENTLY DELETE:');
    console.log('   - All LLM queries, responses, and citations');
    console.log('   - All content briefs, opportunities, and gaps');
    console.log('   - All competitive benchmarks and client scores');
    console.log('   - All brand alerts');
    console.log('');

    const confirmed = await askConfirmation('Do you want to proceed with cleanup?');

    if (!confirmed) {
      console.log('\n❌ Cleanup cancelled by user');
      return;
    }

    // Phase 2: Delete data
    console.log('\n🗑️  Starting cleanup...\n');

    await client.query('BEGIN');

    const deletions = [
      { name: 'Citations', table: 'citations' },
      { name: 'Content Generations', table: 'content_generations' },
      { name: 'Content Briefs', table: 'content_briefs' },
      { name: 'Content Opportunities', table: 'content_opportunities' },
      { name: 'Content Gaps', table: 'content_gaps' },
      { name: 'Brand Alerts', table: 'brand_alerts' },
      { name: 'LLM Responses', table: 'llm_responses' },
      { name: 'LLM Queries', table: 'llm_queries' },
      { name: 'Competitive Benchmarks', table: 'competitive_benchmarks' },
      { name: 'Client Scores', table: 'client_scores' },
      { name: 'Batch Executions', table: 'batch_executions' },
    ];

    for (const del of deletions) {
      try {
        // Check if table exists first
        const tableCheck = await client.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables
            WHERE table_schema = 'public'
            AND table_name = '${del.table}'
          )
        `);

        if (!tableCheck.rows[0].exists) {
          process.stdout.write(`   Deleting ${del.name}...`);
          console.log(` ⚠️  (table not found)`);
          continue;
        }

        process.stdout.write(`   Deleting ${del.name}...`);
        const result = await client.query(`DELETE FROM ${del.table}`);
        console.log(` ✅ (${result.rowCount} rows)`);
      } catch (error: any) {
        console.log(` ❌ ERROR: ${error.message}`);
        // Don't throw - continue with other deletions
        console.log(`   ⚠️  Skipping ${del.name} and continuing...`);
      }
    }

    await client.query('COMMIT');
    console.log('\n✅ Cleanup completed successfully!\n');

    // Phase 3: Verify cleanup
    console.log('📊 Final Data Counts:');
    console.log('─'.repeat(60));
    const afterCounts = await getCounts(client);

    afterCounts.forEach(c => {
      const before = beforeCounts.find(b => b.table_name === c.table_name);
      const padding = ' '.repeat(maxNameLength - c.table_name.length);
      const change = before ? ` (${before.count} → ${c.count})` : '';
      const status = c.status.includes('PRESERVE')
        ? (c.count === before?.count ? '✅ PRESERVED' : '⚠️  CHANGED')
        : (c.count === 0 ? '✅ CLEANED' : '❌ ERROR');
      console.log(`   ${c.table_name}${padding}  ${c.count.toString().padStart(6)}  ${status}${change}`);
    });
    console.log('');

    // Phase 4: Integrity check
    console.log('🔍 Data Integrity Check:');
    console.log('─'.repeat(60));

    const orphanedCitations = await client.query(`
      SELECT COUNT(*)
      FROM citations c
      LEFT JOIN llm_responses r ON c.response_id = r.id
      WHERE r.id IS NULL
    `);

    const orphanedResponses = await client.query(`
      SELECT COUNT(*)
      FROM llm_responses r
      LEFT JOIN llm_queries q ON r.query_id = q.id
      WHERE q.id IS NULL
    `);

    const orphanCitCount = parseInt(orphanedCitations.rows[0].count);
    const orphanRespCount = parseInt(orphanedResponses.rows[0].count);

    console.log(`   Orphaned Citations:  ${orphanCitCount} ${orphanCitCount === 0 ? '✅' : '❌'}`);
    console.log(`   Orphaned Responses:  ${orphanRespCount} ${orphanRespCount === 0 ? '✅' : '❌'}`);
    console.log('');

    if (orphanCitCount === 0 && orphanRespCount === 0) {
      console.log('✅ All integrity checks passed!');
    } else {
      console.log('⚠️  Integrity issues detected. Manual review recommended.');
    }

    console.log('');
    console.log('🎯 Next Steps:');
    console.log('─'.repeat(60));
    console.log('   1. Run fresh query execution with new fixes');
    console.log('   2. Verify citations appear for GPT-4 and Perplexity');
    console.log('   3. Check that Gemini citations include snippets');
    console.log('   4. Run: npx tsx scripts/validate-data-quality.ts');
    console.log('');

  } catch (error: any) {
    console.error('\n❌ Error during cleanup:', error.message);
    try {
      await client.query('ROLLBACK');
      console.log('⚠️  Transaction rolled back. No data was deleted.');
    } catch (rollbackError) {
      console.error('❌ Rollback failed:', rollbackError);
    }
    process.exit(1);
  } finally {
    await client.end();
  }
}

cleanup().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
