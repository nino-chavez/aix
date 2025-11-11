#!/usr/bin/env tsx
/**
 * Specifically inspect Gemini citations to understand empty snippet issue
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import pg from 'pg';

const { Client } = pg;

config({ path: resolve(__dirname, '../.env.local') });

const DATABASE_URL = process.env.DIRECT_URL || process.env.DATABASE_URL!;

async function inspectGeminiCitations() {
  console.log('🔍 Inspecting Gemini Citations\n');

  const client = new Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIso = today.toISOString();

    // Get Gemini response with citations and actual response text
    const query = `
      SELECT
        r.id as response_id,
        r.response_text,
        r.metadata,
        c.id as citation_id,
        c.url,
        c.title,
        c.snippet,
        c.domain,
        c.position
      FROM llm_responses r
      INNER JOIN citations c ON r.id = c.response_id
      WHERE r.provider = 'gemini'
        AND r.created_at >= $1
        AND r.status = 'completed'
        AND r.response_text IS NOT NULL
      ORDER BY r.created_at DESC, c.position ASC
      LIMIT 10;
    `;

    const result = await client.query(query, [todayIso]);

    if (result.rows.length === 0) {
      console.log('❌ No Gemini responses with citations found');
      return;
    }

    console.log(`Found ${result.rows.length} Gemini citations\n`);
    console.log('═'.repeat(80));

    // Group by response_id
    const responseMap = new Map();
    result.rows.forEach(row => {
      if (!responseMap.has(row.response_id)) {
        responseMap.set(row.response_id, {
          response_text: row.response_text,
          metadata: row.metadata,
          citations: []
        });
      }
      responseMap.get(row.response_id).citations.push({
        citation_id: row.citation_id,
        url: row.url,
        title: row.title,
        snippet: row.snippet,
        domain: row.domain,
        position: row.position
      });
    });

    // Analyze first response in detail
    const firstResponse = Array.from(responseMap.entries())[0];
    const [responseId, data] = firstResponse;

    console.log(`\nResponse ID: ${responseId}`);
    console.log(`Citations: ${data.citations.length}`);
    console.log('\nResponse Text (first 1000 chars):');
    console.log('─'.repeat(80));
    console.log(data.response_text.substring(0, 1000));
    console.log('...\n');

    console.log('\nMetadata:');
    console.log('─'.repeat(80));
    console.log(JSON.stringify(data.metadata, null, 2));

    console.log('\n\nCitations:');
    console.log('─'.repeat(80));
    data.citations.forEach((cite, idx) => {
      console.log(`\n${idx + 1}. Position ${cite.position}: ${cite.url}`);
      console.log(`   Domain: ${cite.domain}`);
      console.log(`   Title: ${cite.title || '(empty)'}`);
      console.log(`   Snippet: ${cite.snippet ? `"${cite.snippet.substring(0, 100)}..."` : '(empty)'}`);
    });

    // Check if citations are structured differently in Gemini response
    console.log('\n\n🔍 Checking for Gemini-specific citation structure...\n');
    console.log('═'.repeat(80));

    // Look for grounding metadata
    if (data.metadata?.grounding_metadata || data.metadata?.groundingMetadata) {
      console.log('✅ Found grounding metadata in response!');
      const groundingData = data.metadata.grounding_metadata || data.metadata.groundingMetadata;
      console.log('\nGrounding Metadata:');
      console.log(JSON.stringify(groundingData, null, 2));
    } else {
      console.log('❌ No grounding metadata found in response');
      console.log('Available metadata keys:', Object.keys(data.metadata || {}));
    }

    // Check snippet vs title vs empty statistics
    console.log('\n\n📊 Snippet Statistics for Gemini Citations\n');
    console.log('═'.repeat(80));

    const snippetStats = {
      with_snippet: 0,
      without_snippet: 0,
      with_title: 0,
      without_title: 0,
      total: data.citations.length
    };

    data.citations.forEach(cite => {
      if (cite.snippet && cite.snippet.trim()) {
        snippetStats.with_snippet++;
      } else {
        snippetStats.without_snippet++;
      }

      if (cite.title && cite.title.trim()) {
        snippetStats.with_title++;
      } else {
        snippetStats.without_title++;
      }
    });

    console.log(`Total citations: ${snippetStats.total}`);
    console.log(`With snippet: ${snippetStats.with_snippet} (${Math.round(snippetStats.with_snippet/snippetStats.total*100)}%)`);
    console.log(`Without snippet: ${snippetStats.without_snippet} (${Math.round(snippetStats.without_snippet/snippetStats.total*100)}%)`);
    console.log(`With title: ${snippetStats.with_title} (${Math.round(snippetStats.with_title/snippetStats.total*100)}%)`);
    console.log(`Without title: ${snippetStats.without_title} (${Math.round(snippetStats.without_title/snippetStats.total*100)}%)`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await client.end();
  }
}

inspectGeminiCitations().catch(console.error);
