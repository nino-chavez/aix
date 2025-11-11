#!/usr/bin/env tsx
/**
 * Inspect sample citations from each provider to diagnose snippet extraction issues
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import pg from 'pg';

const { Client } = pg;

config({ path: resolve(__dirname, '../.env.local') });

const DATABASE_URL = process.env.DIRECT_URL || process.env.DATABASE_URL!;

async function inspectCitationSamples() {
  console.log('🔍 Inspecting Citation Samples by Provider\n');

  const client = new Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIso = today.toISOString();

    // Get sample citations with snippets vs without for each provider
    const sampleQuery = `
      SELECT
        r.provider,
        COUNT(CASE WHEN c.snippet IS NOT NULL AND c.snippet != '' THEN 1 END) as citations_with_snippet,
        COUNT(CASE WHEN c.snippet IS NULL OR c.snippet = '' THEN 1 END) as citations_without_snippet,
        -- Sample citations with snippets
        (
          SELECT jsonb_agg(jsonb_build_object(
            'url', c2.url,
            'title', c2.title,
            'snippet', SUBSTRING(c2.snippet, 1, 100),
            'has_snippet', (c2.snippet IS NOT NULL AND c2.snippet != '')
          ))
          FROM citations c2
          WHERE c2.response_id = r.id
          LIMIT 3
        ) as sample_citations
      FROM llm_responses r
      LEFT JOIN citations c ON r.id = c.response_id
      WHERE r.created_at >= $1
        AND c.created_at >= $1
      GROUP BY r.id, r.provider
      ORDER BY r.provider, citations_without_snippet DESC
      LIMIT 5;
    `;

    const result = await client.query(sampleQuery, [todayIso]);

    console.log('📊 Citation Snippet Status by Provider\n');
    console.log('═'.repeat(70));

    for (const row of result.rows) {
      console.log(`\n${row.provider.toUpperCase()}`);
      console.log('─'.repeat(70));
      console.log(`  With snippets: ${row.citations_with_snippet}`);
      console.log(`  Without snippets: ${row.citations_without_snippet}`);

      if (row.sample_citations) {
        console.log('\n  Sample citations:');
        row.sample_citations.forEach((cite: any, idx: number) => {
          console.log(`\n  ${idx + 1}. ${cite.url}`);
          console.log(`     Title: ${cite.title || '(empty)'}`);
          console.log(`     Has snippet: ${cite.has_snippet ? '✅' : '❌'}`);
          if (cite.snippet) {
            console.log(`     Snippet: "${cite.snippet}..."`);
          }
        });
      }
    }

    // Now let's get actual response text to see the format
    console.log('\n\n🔍 Sample Response Texts by Provider\n');
    console.log('═'.repeat(70));

    const responseTextQuery = `
      SELECT
        r.provider,
        r.response_text,
        COUNT(c.id) as citation_count
      FROM llm_responses r
      LEFT JOIN citations c ON r.id = c.response_id
      WHERE r.created_at >= $1
        AND r.response_text IS NOT NULL
        AND r.status = 'completed'
      GROUP BY r.id, r.provider, r.response_text
      HAVING COUNT(c.id) > 0
      ORDER BY r.provider, citation_count DESC
      LIMIT 1;
    `;

    const providers = ['gemini', 'claude', 'perplexity', 'gpt4'];

    for (const provider of providers) {
      const providerQuery = `
        SELECT
          r.provider,
          r.response_text,
          COUNT(c.id) as citation_count,
          jsonb_agg(jsonb_build_object(
            'url', c.url,
            'title', c.title,
            'snippet', SUBSTRING(c.snippet, 1, 50)
          )) as citations
        FROM llm_responses r
        LEFT JOIN citations c ON r.id = c.response_id
        WHERE r.created_at >= $1
          AND r.provider = $2
          AND r.response_text IS NOT NULL
          AND r.status = 'completed'
        GROUP BY r.id, r.provider, r.response_text
        HAVING COUNT(c.id) > 0
        ORDER BY citation_count DESC
        LIMIT 1;
      `;

      const providerResult = await client.query(providerQuery, [todayIso, provider]);

      if (providerResult.rows.length > 0) {
        const row = providerResult.rows[0];
        console.log(`\n${provider.toUpperCase()}`);
        console.log('─'.repeat(70));
        console.log(`Citations found: ${row.citation_count}`);
        console.log('\nResponse text (first 500 chars):');
        console.log(row.response_text.substring(0, 500));
        console.log('\n...\n');

        console.log('Citations extracted:');
        row.citations.forEach((cite: any, idx: number) => {
          console.log(`  ${idx + 1}. ${cite.url}`);
          console.log(`     Title: ${cite.title || '(empty)'}`);
          console.log(`     Snippet: ${cite.snippet || '(empty)'}`);
        });
      } else {
        console.log(`\n${provider.toUpperCase()}: No responses with citations found`);
      }
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await client.end();
  }
}

inspectCitationSamples().catch(console.error);
