#!/usr/bin/env tsx
/**
 * Inspect Perplexity and GPT-4 responses to understand why they have low citation counts
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import pg from 'pg';

const { Client } = pg;

config({ path: resolve(__dirname, '../.env.local') });

const DATABASE_URL = process.env.DIRECT_URL || process.env.DATABASE_URL!;

async function inspectProviders() {
  console.log('🔍 Inspecting Perplexity and GPT-4 Responses\n');

  const client = new Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIso = today.toISOString();

    const providers = ['perplexity', 'gpt4'];

    for (const provider of providers) {
      console.log(`\n${provider.toUpperCase()}`);
      console.log('═'.repeat(70));

      // Get sample response
      const query = `
        SELECT
          r.id,
          r.response_text,
          r.metadata,
          COUNT(c.id) as citation_count
        FROM llm_responses r
        LEFT JOIN citations c ON r.id = c.response_id
        WHERE r.provider = $1
          AND r.created_at >= $2
          AND r.status = 'success'
        GROUP BY r.id
        ORDER BY r.created_at DESC
        LIMIT 1;
      `;

      const result = await client.query(query, [provider, todayIso]);

      if (result.rows.length === 0) {
        console.log('No responses found');

        // Check if there are ANY responses for this provider
        const countQuery = `
          SELECT COUNT(*) as total
          FROM llm_responses
          WHERE provider = $1 AND created_at >= $2;
        `;
        const countResult = await client.query(countQuery, [provider, todayIso]);
        console.log(`Total responses today: ${countResult.rows[0].total}`);
        continue;
      }

      const row = result.rows[0];
      console.log(`Response ID: ${row.id}`);
      console.log(`Citations: ${row.citation_count}`);
      console.log('\nResponse Text (first 500 chars):');
      console.log(row.response_text ? row.response_text.substring(0, 500) : '(NULL)');
      console.log('...\n');
      console.log('Metadata:');
      const metadataStr = JSON.stringify(row.metadata, null, 2);
      console.log(metadataStr.length > 1000 ? metadataStr.substring(0, 1000) + '\n...' : metadataStr);

      // Get sample citations if any
      if (row.citation_count > 0) {
        const citationQuery = `
          SELECT url, title, snippet, domain
          FROM citations
          WHERE response_id = $1
          LIMIT 5;
        `;
        const citationResult = await client.query(citationQuery, [row.id]);
        console.log('\nSample Citations:');
        citationResult.rows.forEach((cite, idx) => {
          console.log(`  ${idx + 1}. ${cite.url}`);
          console.log(`     Title: ${cite.title || '(empty)'}`);
          console.log(`     Snippet: ${cite.snippet ? cite.snippet.substring(0, 80) : '(empty)'}`);
        });
      }
    }

    // Get statistics on why responses might not have citations
    console.log('\n\n📊 Citation Statistics by Provider\n');
    console.log('═'.repeat(70));

    const statsQuery = `
      SELECT
        r.provider,
        COUNT(DISTINCT r.id) as total_responses,
        COUNT(DISTINCT CASE WHEN c.id IS NOT NULL THEN r.id END) as responses_with_citations,
        COUNT(c.id) as total_citations,
        COUNT(DISTINCT r.status) as status_count,
        array_agg(DISTINCT r.status) as statuses
      FROM llm_responses r
      LEFT JOIN citations c ON r.id = c.response_id
      WHERE r.created_at >= $1
      GROUP BY r.provider
      ORDER BY total_citations DESC;
    `;

    const statsResult = await client.query(statsQuery, [todayIso]);
    statsResult.rows.forEach(row => {
      console.log(`\n${row.provider.toUpperCase()}`);
      console.log(`  Total responses: ${row.total_responses}`);
      console.log(`  Responses with citations: ${row.responses_with_citations}`);
      console.log(`  Total citations: ${row.total_citations}`);
      console.log(`  Statuses: ${row.statuses.join(', ')}`);
      console.log(`  Success rate: ${Math.round((row.responses_with_citations / row.total_responses) * 100)}%`);
    });

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await client.end();
  }
}

inspectProviders().catch(console.error);
