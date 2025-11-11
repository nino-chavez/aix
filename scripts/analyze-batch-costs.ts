#!/usr/bin/env tsx
/**
 * Analyze batch execution costs
 * Compares recent batches and breaks down by provider
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import { createClient } from '@supabase/supabase-js';

// Load environment variables
config({ path: resolve(__dirname, '../.env.local') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function analyzeBatchCosts() {
  console.log('🔍 Analyzing batch execution costs...\n');

  // Get recent batch executions
  const { data: batches, error: batchError } = await supabase
    .from('batch_executions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  if (batchError) {
    console.error('Error fetching batches:', batchError);
    return;
  }

  if (!batches || batches.length === 0) {
    console.log('No batches found');
    return;
  }

  console.log('📊 Recent Batch Executions:\n');
  console.log('ID'.padEnd(40) + 'Date'.padEnd(20) + 'Queries'.padEnd(12) + 'Cost'.padEnd(12) + 'Status');
  console.log('─'.repeat(100));

  for (const batch of batches) {
    const date = new Date(batch.created_at).toLocaleString();
    const cost = `$${batch.total_cost.toFixed(4)}`;
    const queries = `${batch.completed_queries}/${batch.total_queries}`;

    console.log(
      batch.id.substring(0, 36).padEnd(40) +
      date.padEnd(20) +
      queries.padEnd(12) +
      cost.padEnd(12) +
      batch.status
    );
  }

  // Get detailed cost breakdown for the most recent batch
  const mostRecent = batches[0];
  console.log(`\n💰 Cost Breakdown for Most Recent Batch (${mostRecent.id.substring(0, 8)}...):\n`);

  // Get all responses for this batch with provider info
  const { data: responses, error: respError } = await supabase
    .from('llm_responses')
    .select(`
      id,
      provider,
      model,
      cost,
      tokens_input,
      tokens_output,
      status,
      query_id
    `)
    .in('query_id',
      await supabase
        .from('batch_execution_queries')
        .select('query_id')
        .eq('batch_id', mostRecent.id)
        .then(r => r.data?.map(q => q.query_id) || [])
    );

  if (respError) {
    console.error('Error fetching responses:', respError);
    return;
  }

  // Aggregate by provider
  const providerCosts: Record<string, {
    count: number;
    totalCost: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    failed: number;
  }> = {};

  for (const resp of responses || []) {
    if (!providerCosts[resp.provider]) {
      providerCosts[resp.provider] = {
        count: 0,
        totalCost: 0,
        totalInputTokens: 0,
        totalOutputTokens: 0,
        failed: 0,
      };
    }

    const stats = providerCosts[resp.provider];
    stats.count++;
    stats.totalCost += resp.cost || 0;
    stats.totalInputTokens += resp.tokens_input || 0;
    stats.totalOutputTokens += resp.tokens_output || 0;
    if (resp.status === 'failed') {
      stats.failed++;
    }
  }

  console.log('Provider'.padEnd(15) + 'Queries'.padEnd(10) + 'Total Cost'.padEnd(15) + 'Avg Cost'.padEnd(15) + 'Tokens (In/Out)'.padEnd(25) + 'Failed');
  console.log('─'.repeat(100));

  for (const [provider, stats] of Object.entries(providerCosts)) {
    const avgCost = stats.count > 0 ? stats.totalCost / stats.count : 0;
    const tokens = `${stats.totalInputTokens}/${stats.totalOutputTokens}`;

    console.log(
      provider.padEnd(15) +
      stats.count.toString().padEnd(10) +
      `$${stats.totalCost.toFixed(4)}`.padEnd(15) +
      `$${avgCost.toFixed(4)}`.padEnd(15) +
      tokens.padEnd(25) +
      stats.failed.toString()
    );
  }

  // Compare with previous batch
  if (batches.length > 1) {
    const previous = batches[1];
    const costChange = mostRecent.total_cost - previous.total_cost;
    const percentChange = ((costChange / previous.total_cost) * 100);

    console.log(`\n📈 Cost Comparison:`);
    console.log(`   Current batch:  $${mostRecent.total_cost.toFixed(4)} (${mostRecent.total_queries} queries)`);
    console.log(`   Previous batch: $${previous.total_cost.toFixed(4)} (${previous.total_queries} queries)`);
    console.log(`   Change:         $${costChange.toFixed(4)} (${percentChange > 0 ? '+' : ''}${percentChange.toFixed(1)}%)`);

    const costPerQuery = mostRecent.total_cost / mostRecent.total_queries;
    const prevCostPerQuery = previous.total_cost / previous.total_queries;
    const perQueryChange = costPerQuery - prevCostPerQuery;

    console.log(`\n   Cost per query:`);
    console.log(`   Current:  $${costPerQuery.toFixed(4)}`);
    console.log(`   Previous: $${prevCostPerQuery.toFixed(4)}`);
    console.log(`   Change:   $${perQueryChange.toFixed(4)} (${((perQueryChange / prevCostPerQuery) * 100).toFixed(1)}%)`);
  }
}

analyzeBatchCosts().catch(console.error);
