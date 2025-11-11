#!/usr/bin/env tsx
/**
 * Test All LLM Providers
 *
 * Quick validation script to test each provider with a simple query
 * Catches API format issues before running full batch executions
 *
 * NOTE: API keys are stored encrypted in the database per organization.
 * For testing, you can set them in environment variables:
 *   - ANTHROPIC_API_KEY
 *   - GOOGLE_AI_API_KEY
 *   - OPENAI_API_KEY
 *   - PERPLEXITY_API_KEY
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import { createLLMClient } from '../packages/llm-clients/src/llm-client-factory';
import type { LLMProvider } from '../packages/llm-clients/src/llm-client-base';

config({ path: resolve(__dirname, '../.env.local') });

const TEST_PROMPT = "What is the capital of France? Provide a brief answer.";

// Check for required environment variables
const ENV_KEYS = {
  'claude': 'ANTHROPIC_API_KEY',
  'gemini': 'GOOGLE_AI_API_KEY',
  'gpt4': 'OPENAI_API_KEY',
  'perplexity': 'PERPLEXITY_API_KEY',
} as const;

function checkEnvironment(): { hasKeys: boolean; missing: string[] } {
  const missing: string[] = [];

  for (const [provider, envKey] of Object.entries(ENV_KEYS)) {
    if (!process.env[envKey]) {
      missing.push(`${envKey} (for ${provider})`);
    }
  }

  return {
    hasKeys: missing.length === 0,
    missing
  };
}

async function testProvider(provider: LLMProvider): Promise<void> {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`Testing ${provider.toUpperCase()}`);
  console.log('='.repeat(60));

  try {
    const client = await createLLMClient(provider);
    console.log(`✅ Client initialized`);

    const startTime = Date.now();
    const result = await client.query(TEST_PROMPT);
    const duration = Date.now() - startTime;

    console.log(`✅ Query completed in ${duration}ms`);
    console.log(`\nResponse:`);
    console.log(`  Text: ${result.text.substring(0, 100)}${result.text.length > 100 ? '...' : ''}`);
    console.log(`  Citations: ${result.citations?.length || 0}`);

    if (result.citations && result.citations.length > 0) {
      console.log(`\nFirst citation:`);
      console.log(`  URL: ${result.citations[0].url}`);
      console.log(`  Domain: ${result.citations[0].domain}`);
      console.log(`  Title: ${result.citations[0].title || 'N/A'}`);
      console.log(`  Snippet: ${result.citations[0].snippet ? result.citations[0].snippet.substring(0, 80) + '...' : 'N/A'}`);
    }

    console.log(`\nTokens:`);
    console.log(`  Input: ${result.tokensUsed.input}`);
    console.log(`  Output: ${result.tokensUsed.output}`);
    console.log(`  Total: ${result.tokensUsed.total}`);
    console.log(`\nCost: $${result.cost.toFixed(6)}`);
    console.log(`Latency: ${result.latencyMs}ms`);

    console.log(`\n✅ ${provider.toUpperCase()} TEST PASSED`);

  } catch (error: any) {
    console.error(`\n❌ ${provider.toUpperCase()} TEST FAILED`);
    console.error(`Error: ${error.message}`);

    if (error.response?.data) {
      console.error(`API Response:`, JSON.stringify(error.response.data, null, 2));
    }

    throw error;
  }
}

async function main() {
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║   LLM Provider Test Suite                                   ║');
  console.log('╚══════════════════════════════════════════════════════════════╝');

  // Check environment variables
  const { hasKeys, missing } = checkEnvironment();

  if (!hasKeys) {
    console.log('\n⚠️  Missing API Key Environment Variables:\n');
    missing.forEach(key => console.log(`   - ${key}`));
    console.log('\nAPI keys are stored encrypted in the database per organization.');
    console.log('For this test script, temporarily set them in .env.local:');
    console.log('\nExample .env.local additions:');
    console.log('ANTHROPIC_API_KEY=sk-ant-...');
    console.log('GOOGLE_AI_API_KEY=AIza...');
    console.log('OPENAI_API_KEY=sk-proj-...');
    console.log('PERPLEXITY_API_KEY=pplx-...');
    console.log('\nAlternatively, the worker will fetch them from the database using org ID.\n');
    process.exit(1);
  }

  console.log(`\n✅ All API keys found in environment`);
  console.log(`Test Prompt: "${TEST_PROMPT}"\n`);

  const providers: LLMProvider[] = ['claude', 'gemini', 'gpt4', 'perplexity'];
  const results: { provider: LLMProvider; success: boolean; error?: string }[] = [];

  for (const provider of providers) {
    try {
      await testProvider(provider);
      results.push({ provider, success: true });
    } catch (error: any) {
      results.push({ provider, success: false, error: error.message });
    }
  }

  // Summary
  console.log(`\n${'='.repeat(60)}`);
  console.log('TEST SUMMARY');
  console.log('='.repeat(60));

  const passed = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;

  results.forEach(result => {
    const status = result.success ? '✅ PASS' : '❌ FAIL';
    const error = result.error ? ` - ${result.error}` : '';
    console.log(`${status} - ${result.provider.toUpperCase()}${error}`);
  });

  console.log(`\nTotal: ${providers.length} | Passed: ${passed} | Failed: ${failed}`);

  if (failed > 0) {
    console.log('\n⚠️  Some providers failed. Review errors above before deploying.');
    process.exit(1);
  } else {
    console.log('\n✅ All providers passed! Safe to run batch executions.');
    process.exit(0);
  }
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
