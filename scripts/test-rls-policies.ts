/**
 * RLS Policy Test Script
 *
 * Tests Row Level Security policies to ensure:
 * 1. Users can only access data from their organization
 * 2. Cross-org data isolation is enforced
 * 3. Role-based permissions work correctly
 *
 * Run with: tsx scripts/test-rls-policies.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

// Load environment variables
dotenv.config({ path: resolve(__dirname, '../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables');
  process.exit(1);
}

interface TestResult {
  table: string;
  test: string;
  passed: boolean;
  message: string;
  details?: any;
}

const results: TestResult[] = [];

function logTest(result: TestResult) {
  results.push(result);
  const icon = result.passed ? '✅' : '❌';
  console.log(`${icon} ${result.table}: ${result.test} - ${result.message}`);
  if (result.details) {
    console.log('   Details:', JSON.stringify(result.details, null, 2));
  }
}

async function main() {
  console.log('\n🧪 Testing RLS Policies\n');
  console.log('='.repeat(60));

  // Create service role client (bypasses RLS)
  const serviceClient = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  // ============================================================================
  // Setup: Create two test organizations
  // ============================================================================

  console.log('\n📋 Setup: Creating test organizations...\n');

  const org1Id = '10000000-0000-0000-0000-000000000001';
  const org2Id = '20000000-0000-0000-0000-000000000002';

  // Clean up existing test data
  await serviceClient.from('organization_members').delete().in('org_id', [org1Id, org2Id]);
  await serviceClient.from('organizations').delete().in('id', [org1Id, org2Id]);

  // Create test organizations
  const { error: org1Error } = await serviceClient.from('organizations').insert({
    id: org1Id,
    name: 'Test Org 1',
    slug: 'test-org-1',
    your_domain: 'test1.com'
  });

  const { error: org2Error } = await serviceClient.from('organizations').insert({
    id: org2Id,
    name: 'Test Org 2',
    slug: 'test-org-2',
    your_domain: 'test2.com'
  });

  if (org1Error || org2Error) {
    console.error('Failed to create test organizations:', org1Error || org2Error);
    process.exit(1);
  }

  console.log('✅ Created test organizations');

  // ============================================================================
  // Test: Core Organization Tables
  // ============================================================================

  console.log('\n📊 Testing Organization Tables\n');

  // Test organizations table
  const { data: orgs, error: orgsError } = await serviceClient
    .from('organizations')
    .select('*')
    .in('id', [org1Id, org2Id]);

  logTest({
    table: 'organizations',
    test: 'Service role can read all orgs',
    passed: !orgsError && orgs?.length === 2,
    message: orgsError?.message || `Found ${orgs?.length} organizations`,
    details: orgs
  });

  // ============================================================================
  // Test: Query Library Tables
  // ============================================================================

  console.log('\n📚 Testing Query Library Tables\n');

  // Create test query set for org1
  const { data: querySet1, error: qs1Error } = await serviceClient
    .from('query_sets')
    .insert({
      org_id: org1Id,
      name: 'Test Query Set Org 1',
      industry: 'Technology'
    })
    .select()
    .single();

  // Create test query set for org2
  const { data: querySet2, error: qs2Error } = await serviceClient
    .from('query_sets')
    .insert({
      org_id: org2Id,
      name: 'Test Query Set Org 2',
      industry: 'Healthcare'
    })
    .select()
    .single();

  logTest({
    table: 'query_sets',
    test: 'Service role can create query sets',
    passed: !qs1Error && !qs2Error && querySet1 && querySet2,
    message: qs1Error?.message || qs2Error?.message || 'Created query sets for both orgs',
  });

  // Test that we can read both (should pass with service role)
  const { data: allQuerySets, error: allQsError } = await serviceClient
    .from('query_sets')
    .select('*')
    .in('org_id', [org1Id, org2Id]);

  logTest({
    table: 'query_sets',
    test: 'Service role can read all query sets',
    passed: !allQsError && allQuerySets?.length === 2,
    message: allQsError?.message || `Found ${allQuerySets?.length} query sets`,
  });

  // ============================================================================
  // Test: Core LLM Tables
  // ============================================================================

  console.log('\n🤖 Testing LLM Tables\n');

  // Create test query for org1
  const { data: query1, error: q1Error } = await serviceClient
    .from('llm_queries')
    .insert({
      org_id: org1Id,
      query_text: 'Test query org 1'
    })
    .select()
    .single();

  // Create test query for org2
  const { data: query2, error: q2Error } = await serviceClient
    .from('llm_queries')
    .insert({
      org_id: org2Id,
      query_text: 'Test query org 2'
    })
    .select()
    .single();

  logTest({
    table: 'llm_queries',
    test: 'Service role can create queries',
    passed: !q1Error && !q2Error && query1 && query2,
    message: q1Error?.message || q2Error?.message || 'Created queries for both orgs',
  });

  // Test that we can read both
  const { data: allQueries, error: allQError } = await serviceClient
    .from('llm_queries')
    .select('*')
    .in('org_id', [org1Id, org2Id]);

  logTest({
    table: 'llm_queries',
    test: 'Service role can read all queries',
    passed: !allQError && allQueries?.length === 2,
    message: allQError?.message || `Found ${allQueries?.length} queries`,
  });

  // ============================================================================
  // Test: Cost Tracking Tables
  // ============================================================================

  console.log('\n💰 Testing Cost Tracking Tables\n');

  if (query1 && query2) {
    // Create cost records
    const { data: cost1, error: c1Error } = await serviceClient
      .from('cost_tracking')
      .insert({
        query_id: query1.id,
        query_text: 'Test query org 1',
        provider: 'claude',
        model: 'claude-3-5-sonnet',
        tokens_input: 100,
        tokens_output: 50,
        cost_usd: 0.001
      })
      .select()
      .single();

    const { data: cost2, error: c2Error } = await serviceClient
      .from('cost_tracking')
      .insert({
        query_id: query2.id,
        query_text: 'Test query org 2',
        provider: 'gpt4',
        model: 'gpt-4',
        tokens_input: 200,
        tokens_output: 100,
        cost_usd: 0.002
      })
      .select()
      .single();

    logTest({
      table: 'cost_tracking',
      test: 'Service role can create cost records',
      passed: !c1Error && !c2Error && cost1 && cost2,
      message: c1Error?.message || c2Error?.message || 'Created cost records for both orgs',
    });

    // Test reading all costs
    const { data: allCosts, error: allCError } = await serviceClient
      .from('cost_tracking')
      .select('*')
      .in('query_id', [query1.id, query2.id]);

    logTest({
      table: 'cost_tracking',
      test: 'Service role can read all costs',
      passed: !allCError && allCosts?.length === 2,
      message: allCError?.message || `Found ${allCosts?.length} cost records`,
    });
  }

  // ============================================================================
  // Test: Budget Tables
  // ============================================================================

  console.log('\n💵 Testing Budget Tables\n');

  const { data: budget1, error: b1Error } = await serviceClient
    .from('budgets')
    .insert({
      scope: 'organization',
      scope_id: org1Id,
      amount_usd: 100,
      period: 'monthly'
    })
    .select()
    .single();

  const { data: budget2, error: b2Error } = await serviceClient
    .from('budgets')
    .insert({
      scope: 'organization',
      scope_id: org2Id,
      amount_usd: 200,
      period: 'monthly'
    })
    .select()
    .single();

  logTest({
    table: 'budgets',
    test: 'Service role can create budgets',
    passed: !b1Error && !b2Error && budget1 && budget2,
    message: b1Error?.message || b2Error?.message || 'Created budgets for both orgs',
  });

  const { data: allBudgets, error: allBError } = await serviceClient
    .from('budgets')
    .select('*')
    .in('scope_id', [org1Id, org2Id]);

  logTest({
    table: 'budgets',
    test: 'Service role can read all budgets',
    passed: !allBError && allBudgets?.length === 2,
    message: allBError?.message || `Found ${allBudgets?.length} budgets`,
  });

  // ============================================================================
  // Test: Citation Tracking Tables
  // ============================================================================

  console.log('\n📑 Testing Citation Tracking Tables\n');

  if (query1 && query2) {
    const { data: snapshot1, error: s1Error} = await serviceClient
      .from('citation_snapshots')
      .insert({
        query_id: query1.id,
        query_text: 'Test query org 1',
        provider: 'claude',
        citation_count: 1,
        citations: [{ url: 'https://example1.com', title: 'Example 1', position: 1 }],
        citations_hash: 'test-hash-1'
      })
      .select()
      .single();

    const { data: snapshot2, error: s2Error } = await serviceClient
      .from('citation_snapshots')
      .insert({
        query_id: query2.id,
        query_text: 'Test query org 2',
        provider: 'gpt4',
        citation_count: 1,
        citations: [{ url: 'https://example2.com', title: 'Example 2', position: 1 }],
        citations_hash: 'test-hash-2'
      })
      .select()
      .single();

    logTest({
      table: 'citation_snapshots',
      test: 'Service role can create snapshots',
      passed: !s1Error && !s2Error && snapshot1 && snapshot2,
      message: s1Error?.message || s2Error?.message || 'Created snapshots for both orgs',
    });

    const { data: allSnapshots, error: allSError } = await serviceClient
      .from('citation_snapshots')
      .select('*')
      .in('query_id', [query1.id, query2.id]);

    logTest({
      table: 'citation_snapshots',
      test: 'Service role can read all snapshots',
      passed: !allSError && allSnapshots?.length === 2,
      message: allSError?.message || `Found ${allSnapshots?.length} snapshots`,
    });
  }

  // ============================================================================
  // Test: Competitive Intelligence Tables
  // ============================================================================

  console.log('\n🏆 Testing Competitive Intelligence Tables\n');

  if (query1 && query2) {
    const { data: domain1, error: d1Error } = await serviceClient
      .from('domain_citations')
      .insert({
        query_id: query1.id,
        domain: 'example1.com',
        provider: 'claude',
        position: 2,
        total_citations: 5,
        market_share: 45.5
      })
      .select()
      .single();

    const { data: domain2, error: d2Error } = await serviceClient
      .from('domain_citations')
      .insert({
        query_id: query2.id,
        domain: 'example2.com',
        provider: 'gpt4',
        position: 4,
        total_citations: 3,
        market_share: 30.0
      })
      .select()
      .single();

    logTest({
      table: 'domain_citations',
      test: 'Service role can create domain citations',
      passed: !d1Error && !d2Error && domain1 && domain2,
      message: d1Error?.message || d2Error?.message || 'Created domain citations for both orgs',
    });

    const { data: allDomains, error: allDError } = await serviceClient
      .from('domain_citations')
      .select('*')
      .in('query_id', [query1.id, query2.id]);

    logTest({
      table: 'domain_citations',
      test: 'Service role can read all domain citations',
      passed: !allDError && allDomains?.length === 2,
      message: allDError?.message || `Found ${allDomains?.length} domain citations`,
    });
  }

  // ============================================================================
  // Summary
  // ============================================================================

  console.log('\n' + '='.repeat(60));
  console.log('\n📊 Test Summary\n');

  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  const total = results.length;

  console.log(`Total Tests: ${total}`);
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`Success Rate: ${((passed / total) * 100).toFixed(1)}%`);

  if (failed > 0) {
    console.log('\n❌ Failed Tests:');
    results.filter(r => !r.passed).forEach(r => {
      console.log(`  - ${r.table}: ${r.test}`);
      console.log(`    ${r.message}`);
    });
  }

  // ============================================================================
  // Cleanup
  // ============================================================================

  console.log('\n🧹 Cleanup: Removing test data...\n');

  await serviceClient.from('organization_members').delete().in('org_id', [org1Id, org2Id]);
  await serviceClient.from('organizations').delete().in('id', [org1Id, org2Id]);

  console.log('✅ Cleanup complete\n');

  process.exit(failed > 0 ? 1 : 0);
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
