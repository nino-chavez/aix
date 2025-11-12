#!/usr/bin/env tsx
/**
 * Test Citation Extraction with Research Query
 *
 * Tests all providers with a query that should definitely return citations
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import { createLLMClient } from '../packages/llm-clients/src/llm-client-factory';
import type { LLMProvider } from '../packages/llm-clients/src/llm-client-base';

config({ path: resolve(__dirname, '../.env.local') });

const CITATION_PROMPT = "What are the latest developments in generative AI and large language models in 2025? Include specific companies, models, and capabilities.";

async function testCitations(provider: LLMProvider) {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`Testing ${provider.toUpperCase()} - Citation Extraction`);
  console.log('='.repeat(70));

  const client = await createLLMClient(provider);
  const startTime = Date.now();

  // Enable web search for all providers
  const result = await client.query(CITATION_PROMPT, {
    webSearchEnabled: true,
  });

  const duration = Date.now() - startTime;

  console.log(`\n✅ Query completed in ${duration}ms`);
  console.log(`\nResponse (first 200 chars):`);
  console.log(`  ${result.text.substring(0, 200)}...`);
  console.log(`\nCitations: ${result.citations?.length || 0}`);

  if (result.citations && result.citations.length > 0) {
    console.log(`\n📚 All Citations (${result.citations.length}):`);
    result.citations.forEach((cite, i) => {
      console.log(`\n  [${i + 1}] ${cite.url}`);
      console.log(`      Domain: ${cite.domain}`);
      if (cite.title) console.log(`      Title: ${cite.title}`);
      if (cite.snippet) console.log(`      Snippet: ${cite.snippet.substring(0, 100)}...`);
    });
  } else {
    console.log(`\n⚠️  WARNING: No citations returned!`);
    console.log(`   Expected citations for this research-oriented query.`);
  }

  console.log(`\nTokens: ${result.tokensUsed.total} | Cost: $${result.cost.toFixed(6)}`);

  return result.citations?.length || 0;
}

async function main() {
  console.log('╔══════════════════════════════════════════════════════════════════╗');
  console.log('║   Citation Extraction Test - Research Query                     ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝');
  console.log(`\nTest Query: "${CITATION_PROMPT}"`);

  const providers: LLMProvider[] = ['gemini', 'gpt4', 'perplexity', 'claude'];
  const results: Record<string, number> = {};

  for (const provider of providers) {
    try {
      const citationCount = await testCitations(provider);
      results[provider] = citationCount;
    } catch (error: any) {
      console.error(`\n❌ ${provider.toUpperCase()} FAILED:`, error.message);
      results[provider] = -1;
    }
  }

  console.log('\n' + '='.repeat(70));
  console.log('CITATION SUMMARY');
  console.log('='.repeat(70));

  for (const [provider, count] of Object.entries(results)) {
    const status = count > 0 ? '✅' : (count === 0 ? '⚠️ ' : '❌');
    const countStr = count >= 0 ? `${count} citations` : 'ERROR';
    console.log(`${status} ${provider.toUpperCase().padEnd(12)} - ${countStr}`);
  }

  const totalCitations = Object.values(results).filter(c => c > 0).reduce((a, b) => a + b, 0);
  console.log(`\nTotal Citations Extracted: ${totalCitations}`);
}

main().catch(console.error);
