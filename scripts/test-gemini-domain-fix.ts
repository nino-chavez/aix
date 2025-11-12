#!/usr/bin/env tsx
import { config } from 'dotenv';
import { resolve } from 'path';
import { createLLMClient } from '../packages/llm-clients/src/llm-client-factory';

config({ path: resolve(__dirname, '../.env.local') });

async function testGemini() {
  console.log('Testing Gemini domain extraction fix...\n');

  const client = await createLLMClient('gemini');

  const result = await client.query('What is the capital of France?', {
    webSearchEnabled: true
  });

  console.log('Response:', result.text.substring(0, 100));
  console.log('\nCitations:', result.citations?.length || 0);

  if (result.citations && result.citations.length > 0) {
    console.log('\n✅ Citation details:');
    result.citations.forEach((cite, i) => {
      console.log(`\n[${i + 1}]`);
      console.log('  URL:', cite.url);
      console.log('  Domain:', cite.domain);
      console.log('  Title:', cite.title || 'N/A');
      console.log('  Source Type:', cite.source_type);
    });

    // Check if we're still getting vertexaisearch domains
    const vertexDomains = result.citations.filter(c => c.domain.includes('vertexaisearch'));
    if (vertexDomains.length > 0) {
      console.log('\n⚠️  WARNING: Still seeing vertexaisearch domains!');
      console.log('   Count:', vertexDomains.length);
    } else {
      console.log('\n✅ SUCCESS: All domains correctly extracted!');
    }
  } else {
    console.log('\n⚠️  No citations returned');
  }
}

testGemini().catch(console.error);
