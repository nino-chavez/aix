#!/usr/bin/env tsx
/**
 * Check PRODUCTION database metrics
 * Uses the remote DATABASE_URL to query actual production data
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import pg from 'pg';

const { Client } = pg;

// Load environment variables
config({ path: resolve(__dirname, '../.env.local') });

// Use direct connection URL (not pooler)
const DATABASE_URL = process.env.DIRECT_URL || process.env.DATABASE_URL!;

async function checkProductionMetrics() {
  console.log('🔍 Checking PRODUCTION Database Metrics\n');
  console.log('Database:', DATABASE_URL.split('@')[1]?.split('/')[0] || 'unknown');
  console.log('');

  const client = new Client({
    connectionString: DATABASE_URL,
    ssl: {
      rejectUnauthorized: false // Required for Supabase
    }
  });

  try {
    await client.connect();
    console.log('✅ Connected to production database\n');

    // 1. Total Citations
    const citationsResult = await client.query('SELECT COUNT(*) FROM citations');
    const totalCitations = parseInt(citationsResult.rows[0].count);

    // 2. Total Queries
    const queriesResult = await client.query('SELECT COUNT(*) FROM llm_queries');
    const totalQueries = parseInt(queriesResult.rows[0].count);

    // 3. Total Responses
    const responsesResult = await client.query('SELECT COUNT(*) FROM llm_responses');
    const totalResponses = parseInt(responsesResult.rows[0].count);

    // 4. Organizations
    const orgsResult = await client.query('SELECT COUNT(*) FROM organizations');
    const totalOrgs = parseInt(orgsResult.rows[0].count);

    // 5. Calculate average
    const avgPerQuery = totalQueries > 0 ? (totalCitations / totalQueries).toFixed(2) : '0.00';

    // Display results
    console.log('📊 PRODUCTION Database Metrics');
    console.log('═'.repeat(50));
    console.log('');
    console.log(`Total Citations:     ${totalCitations.toLocaleString()}`);
    console.log(`Total Queries:       ${totalQueries.toLocaleString()}`);
    console.log(`Total Responses:     ${totalResponses.toLocaleString()}`);
    console.log(`Avg Citations/Query: ${avgPerQuery}`);
    console.log(`Organizations:       ${totalOrgs}`);
    console.log('');

    // Compare with dashboard
    console.log('🎯 Dashboard vs Production DB');
    console.log('═'.repeat(50));
    console.log('');
    console.log(`Citations:   Dashboard: 3,136 | Database: ${totalCitations.toLocaleString()}`);
    console.log(`Queries:     Dashboard: 571   | Database: ${totalQueries.toLocaleString()}`);
    console.log(`Avg/Query:   Dashboard: 5.5   | Database: ${avgPerQuery}`);
    console.log('');

    // Verdict
    console.log('📋 VERDICT');
    console.log('═'.repeat(50));
    console.log('');

    const citationMatch = totalCitations === 3136;
    const queryMatch = totalQueries === 571;
    const avgMatch = Math.abs(parseFloat(avgPerQuery) - 5.5) < 0.1;

    if (citationMatch && queryMatch && avgMatch) {
      console.log('✅ Numbers are REAL and ACCURATE!');
      console.log('   All metrics match the production database exactly.');
    } else if (totalCitations > 0 && totalQueries > 0) {
      console.log('🔄 Numbers are REAL but values differ:');
      console.log(`   Citations: ${citationMatch ? 'Match ✅' : 'Mismatch ❌'}`);
      console.log(`   Queries: ${queryMatch ? 'Match ✅' : 'Mismatch ❌'}`);
      console.log(`   Avg/Query: ${avgMatch ? 'Match ✅' : 'Mismatch ❌'}`);
      console.log('');
      console.log('   Possible reasons:');
      console.log('   - Dashboard is cached/stale');
      console.log('   - Different time period filter applied');
      console.log('   - Recent data not yet reflected');
    } else {
      console.log('⚠️  Production database appears EMPTY');
      console.log('   Dashboard may be showing demo/cached data');
    }

  } catch (error) {
    console.error('❌ Error querying database:', error);
  } finally {
    await client.end();
  }
}

checkProductionMetrics().catch(console.error);
