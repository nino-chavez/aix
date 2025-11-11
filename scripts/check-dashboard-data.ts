#!/usr/bin/env tsx
/**
 * Check what data exists in the dashboard
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import { createClient } from '@supabase/supabase-js';

// Load environment variables
config({ path: resolve(__dirname, '../.env.local') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

async function checkData() {
  console.log('🔍 Checking Dashboard Data Sources...\n');

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // Check organizations
  console.log('1️⃣  Organizations');
  const { data: orgs, count: orgCount } = await supabase
    .from('organizations')
    .select('id, name', { count: 'exact' })
    .limit(5);
  console.log(`   Count: ${orgCount || 0}`);
  if (orgs && orgs.length > 0) {
    orgs.forEach(org => console.log(`   - ${org.name} (${org.id})`));
  }
  console.log('');

  // Check queries
  console.log('2️⃣  LLM Queries');
  const { count: queryCount } = await supabase
    .from('llm_queries')
    .select('*', { count: 'exact', head: true });
  console.log(`   Total: ${queryCount?.toLocaleString() || 0}`);
  console.log('');

  // Check citations
  console.log('3️⃣  Citations');
  const { count: citationCount } = await supabase
    .from('citations')
    .select('*', { count: 'exact', head: true });
  console.log(`   Total: ${citationCount?.toLocaleString() || 0}`);
  console.log('');

  // Check responses
  console.log('4️⃣  LLM Responses');
  const { count: responseCount } = await supabase
    .from('llm_responses')
    .select('*', { count: 'exact', head: true });
  console.log(`   Total: ${responseCount?.toLocaleString() || 0}`);
  console.log('');

  // Calculate average if data exists
  if (queryCount && queryCount > 0 && citationCount) {
    const avg = citationCount / queryCount;
    console.log('📊 Calculated Metrics:');
    console.log(`   Avg Citations per Query: ${avg.toFixed(2)}`);
    console.log('');
  }

  // Check for client scores
  console.log('5️⃣  Client Scores');
  const { data: scores, count: scoreCount } = await supabase
    .from('client_scores')
    .select('id, domain, overall_score', { count: 'exact' })
    .limit(5);
  console.log(`   Count: ${scoreCount || 0}`);
  if (scores && scores.length > 0) {
    scores.forEach(score => console.log(`   - ${score.domain}: ${score.overall_score}`));
  }
  console.log('');

  // Dashboard comparison
  console.log('🎯 Dashboard vs Database:');
  console.log('─'.repeat(50));
  console.log(`   Score (Dashboard: 70)`);
  console.log(`   Citations (Dashboard: 3,136 | Database: ${citationCount?.toLocaleString() || 0})`);
  console.log(`   Queries (Dashboard: 571 | Database: ${queryCount?.toLocaleString() || 0})`);
  if (queryCount && citationCount) {
    const avg = citationCount / queryCount;
    console.log(`   Avg/Query (Dashboard: 5.5 | Database: ${avg.toFixed(1)})`);
  }
  console.log('');

  // Verdict
  console.log('📋 Verdict:');
  console.log('─'.repeat(50));

  const citationMatch = citationCount === 3136;
  const queryMatch = queryCount === 571;

  if (citationMatch && queryMatch) {
    console.log('✅ Numbers are REAL - match database exactly!');
  } else if (citationCount === 0 && queryCount === 0) {
    console.log('⚠️  Numbers are MOCK DATA - database is empty');
    console.log('   This appears to be demo/placeholder data');
  } else {
    console.log('🔄 Numbers are PARTIALLY REAL:');
    console.log(`   Citations: ${citationMatch ? 'Match ✅' : 'Mismatch ❌'}`);
    console.log(`   Queries: ${queryMatch ? 'Match ✅' : 'Mismatch ❌'}`);
  }
}

checkData().catch(console.error);
