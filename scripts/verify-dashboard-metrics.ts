#!/usr/bin/env tsx
/**
 * Verify Dashboard Metrics Accuracy
 * Validates the metrics shown on the dashboard against actual database data
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import { createClient } from '@supabase/supabase-js';

// Load environment variables
config({ path: resolve(__dirname, '../.env.local') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

async function verifyMetrics() {
  console.log('🔍 Verifying Dashboard Metrics...\n');

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // Get organization ID (assuming first org for now)
  const { data: orgs } = await supabase
    .from('organizations')
    .select('id, name')
    .limit(1);

  if (!orgs || orgs.length === 0) {
    console.error('❌ No organizations found');
    return;
  }

  const orgId = orgs[0].id;
  console.log(`📊 Checking metrics for organization: ${orgs[0].name} (${orgId})\n`);

  // 1. Total Citations
  console.log('1️⃣  Total Citations');
  console.log('─'.repeat(50));
  const { count: totalCitations, error: citationsError } = await supabase
    .from('citations')
    .select('*', { count: 'exact', head: true })
    .eq('organization_id', orgId);

  if (citationsError) {
    console.error('   ❌ Error fetching citations:', citationsError.message);
  } else {
    console.log(`   Database: ${totalCitations?.toLocaleString() || 0}`);
    console.log(`   Dashboard: 3,136`);
    console.log(`   Match: ${totalCitations === 3136 ? '✅' : '❌'}`);
  }
  console.log('');

  // 2. Queries Tested
  console.log('2️⃣  Queries Tested');
  console.log('─'.repeat(50));
  const { count: totalQueries, error: queriesError } = await supabase
    .from('llm_queries')
    .select('*', { count: 'exact', head: true })
    .eq('organization_id', orgId);

  if (queriesError) {
    console.error('   ❌ Error fetching queries:', queriesError.message);
  } else {
    console.log(`   Database: ${totalQueries?.toLocaleString() || 0}`);
    console.log(`   Dashboard: 571`);
    console.log(`   Match: ${totalQueries === 571 ? '✅' : '❌'}`);
  }
  console.log('');

  // 3. Average Citations per Query
  console.log('3️⃣  Average Citations per Query');
  console.log('─'.repeat(50));
  if (totalQueries && totalQueries > 0 && totalCitations !== null) {
    const avgPerQuery = totalCitations / totalQueries;
    console.log(`   Database: ${avgPerQuery.toFixed(1)}`);
    console.log(`   Dashboard: 5.5`);
    console.log(`   Match: ${Math.abs(avgPerQuery - 5.5) < 0.1 ? '✅' : '❌'}`);
  } else {
    console.log('   ❌ Cannot calculate (no queries found)');
  }
  console.log('');

  // 4. AI Visibility Score (if it exists)
  console.log('4️⃣  AI Visibility Score');
  console.log('─'.repeat(50));

  // Check if there's a scores table or calculation
  const { data: scoreData, error: scoreError } = await supabase
    .from('client_scores')
    .select('overall_score')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (scoreError && scoreError.code !== 'PGRST116') {
    console.log('   ℹ️  No client_scores table found');
  } else if (scoreData) {
    console.log(`   Database: ${scoreData.overall_score}`);
    console.log(`   Dashboard: 70`);
    console.log(`   Match: ${scoreData.overall_score === 70 ? '✅' : '❌'}`);
  } else {
    console.log('   ℹ️  No scores recorded yet');
  }
  console.log('');

  // Additional verification: Recent activity
  console.log('5️⃣  Recent Activity Check');
  console.log('─'.repeat(50));

  const { data: recentQueries } = await supabase
    .from('llm_queries')
    .select('created_at')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false })
    .limit(1);

  if (recentQueries && recentQueries.length > 0) {
    const lastQuery = new Date(recentQueries[0].created_at);
    const daysSinceLastQuery = Math.floor((Date.now() - lastQuery.getTime()) / (1000 * 60 * 60 * 24));
    console.log(`   Last query: ${lastQuery.toLocaleString()}`);
    console.log(`   Days ago: ${daysSinceLastQuery}`);

    if (daysSinceLastQuery > 30) {
      console.log('   ⚠️  Warning: Data may be stale (>30 days old)');
    }
  }
  console.log('');

  // Summary
  console.log('📋 Summary');
  console.log('='.repeat(50));
  console.log('Check the metrics above to see if they match.');
  console.log('Mismatches could indicate:');
  console.log('  - Cached/stale dashboard data');
  console.log('  - Wrong organization being displayed');
  console.log('  - Dashboard calculation errors');
  console.log('  - Test/demo data in the dashboard');
}

verifyMetrics().catch(console.error);
