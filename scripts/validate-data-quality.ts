#!/usr/bin/env tsx
/**
 * Validate Data Quality - Citations Analysis
 * Checks for duplicates, anomalies, and data integrity issues
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import pg from 'pg';

const { Client } = pg;

// Load environment variables
config({ path: resolve(__dirname, '../.env.local') });

const DATABASE_URL = process.env.DIRECT_URL || process.env.DATABASE_URL!;

async function validateDataQuality() {
  console.log('🔍 Validating Production Data Quality\n');
  console.log('Database:', DATABASE_URL.split('@')[1]?.split('/')[0] || 'unknown');
  console.log('');

  const client = new Client({
    connectionString: DATABASE_URL,
    ssl: {
      rejectUnauthorized: false
    }
  });

  try {
    await client.connect();
    console.log('✅ Connected to production database\n');

    // Filter for today's data only (after citation fix)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIso = today.toISOString();
    console.log(`📅 Filtering data from: ${today.toLocaleDateString()} (after citation fix)\n`);

    // Get totals for today
    const totalCitationsToday = await client.query(
      'SELECT COUNT(*) FROM citations WHERE created_at >= $1',
      [todayIso]
    );
    const totalQueriesToday = await client.query(
      'SELECT COUNT(*) FROM llm_queries WHERE created_at >= $1',
      [todayIso]
    );
    const totalResponsesToday = await client.query(
      'SELECT COUNT(*) FROM llm_responses WHERE created_at >= $1',
      [todayIso]
    );

    console.log('📊 Today\'s Data Summary');
    console.log('═'.repeat(60));
    console.log(`   Queries: ${parseInt(totalQueriesToday.rows[0].count).toLocaleString()}`);
    console.log(`   Responses: ${parseInt(totalResponsesToday.rows[0].count).toLocaleString()}`);
    console.log(`   Citations: ${parseInt(totalCitationsToday.rows[0].count).toLocaleString()}`);
    console.log('');

    // 1. Check for duplicate citations (same URL, same response)
    console.log('1️⃣  Checking for Duplicate Citations');
    console.log('═'.repeat(60));
    const duplicatesResult = await client.query(`
      SELECT
        response_id,
        url,
        COUNT(*) as duplicate_count
      FROM citations
      WHERE created_at >= $1
      GROUP BY response_id, url
      HAVING COUNT(*) > 1
      ORDER BY duplicate_count DESC
      LIMIT 10
    `, [todayIso]);

    if (duplicatesResult.rows.length > 0) {
      console.log(`❌ Found ${duplicatesResult.rows.length} duplicate citation groups:`);
      duplicatesResult.rows.forEach(row => {
        console.log(`   Response ${row.response_id}: ${row.duplicate_count}x - ${row.url}`);
      });

      // Count total duplicates
      const totalDuplicates = await client.query(`
        SELECT SUM(cnt - 1) as total_duplicates
        FROM (
          SELECT COUNT(*) as cnt
          FROM citations
          WHERE created_at >= $1
          GROUP BY response_id, url
          HAVING COUNT(*) > 1
        ) sub
      `, [todayIso]);
      console.log(`   Total duplicate citations: ${totalDuplicates.rows[0].total_duplicates || 0}`);
    } else {
      console.log('✅ No duplicate citations found');
    }
    console.log('');

    // 2. Citations per query distribution
    console.log('2️⃣  Citations Per Query Distribution');
    console.log('═'.repeat(60));
    const distributionResult = await client.query(`
      SELECT
        citation_count,
        COUNT(*) as query_count
      FROM (
        SELECT
          q.id,
          COUNT(c.id) as citation_count
        FROM llm_queries q
        LEFT JOIN llm_responses r ON q.id = r.query_id
        LEFT JOIN citations c ON r.id = c.response_id AND c.created_at >= $1
        WHERE q.created_at >= $1
        GROUP BY q.id
      ) sub
      GROUP BY citation_count
      ORDER BY citation_count DESC
    `, [todayIso]);

    distributionResult.rows.forEach(row => {
      const bar = '█'.repeat(Math.min(Math.floor(row.query_count / 5), 40));
      console.log(`   ${row.citation_count.toString().padStart(3)} citations: ${row.query_count.toString().padStart(3)} queries ${bar}`);
    });
    console.log('');

    // 3. Queries with unusually high citation counts
    console.log('3️⃣  Queries with High Citation Counts (>20)');
    console.log('═'.repeat(60));
    const highCitationResult = await client.query(`
      SELECT
        q.id,
        q.query_text,
        COUNT(c.id) as citation_count,
        COUNT(DISTINCT r.id) as response_count,
        COUNT(DISTINCT r.provider) as provider_count
      FROM llm_queries q
      LEFT JOIN llm_responses r ON q.id = r.query_id
      LEFT JOIN citations c ON r.id = c.response_id AND c.created_at >= $1
      WHERE q.created_at >= $1
      GROUP BY q.id, q.query_text
      HAVING COUNT(c.id) > 20
      ORDER BY citation_count DESC
      LIMIT 10
    `, [todayIso]);

    if (highCitationResult.rows.length > 0) {
      console.log(`⚠️  Found ${highCitationResult.rows.length} queries with >20 citations:`);
      highCitationResult.rows.forEach(row => {
        console.log(`   Query: "${row.query_text?.substring(0, 50)}..."`);
        console.log(`   Citations: ${row.citation_count} | Responses: ${row.response_count} | Providers: ${row.provider_count}`);
        console.log('');
      });
    } else {
      console.log('✅ No queries with unusually high citation counts');
    }
    console.log('');

    // 4. Orphaned citations (citations without valid response or query)
    console.log('4️⃣  Checking for Orphaned Citations');
    console.log('═'.repeat(60));
    const orphanedResult = await client.query(`
      SELECT COUNT(*) as orphaned_count
      FROM citations c
      LEFT JOIN llm_responses r ON c.response_id = r.id
      WHERE c.created_at >= $1 AND r.id IS NULL
    `, [todayIso]);

    const orphanedCount = parseInt(orphanedResult.rows[0].orphaned_count);
    if (orphanedCount > 0) {
      console.log(`❌ Found ${orphanedCount} orphaned citations (no valid response)`);
    } else {
      console.log('✅ No orphaned citations found');
    }
    console.log('');

    // 5. Citation data integrity (nulls, empty URLs)
    console.log('5️⃣  Citation Data Integrity Checks');
    console.log('═'.repeat(60));

    const emptyUrlsResult = await client.query(`
      SELECT COUNT(*) FROM citations WHERE created_at >= $1 AND (url IS NULL OR url = '')
    `, [todayIso]);
    const emptyUrls = parseInt(emptyUrlsResult.rows[0].count);
    console.log(`   Empty URLs: ${emptyUrls} ${emptyUrls > 0 ? '❌' : '✅'}`);

    const emptyTitlesResult = await client.query(`
      SELECT COUNT(*) FROM citations WHERE created_at >= $1 AND (title IS NULL OR title = '')
    `, [todayIso]);
    const emptyTitles = parseInt(emptyTitlesResult.rows[0].count);
    console.log(`   Empty Titles: ${emptyTitles} ${emptyTitles > 0 ? '⚠️' : '✅'}`);

    const emptySnippetsResult = await client.query(`
      SELECT COUNT(*) FROM citations WHERE created_at >= $1 AND (snippet IS NULL OR snippet = '')
    `, [todayIso]);
    const emptySnippets = parseInt(emptySnippetsResult.rows[0].count);
    console.log(`   Empty Snippets: ${emptySnippets} ${emptySnippets > 0 ? '⚠️' : '✅'}`);
    console.log('');

    // 6. Response to citation ratio by provider
    console.log('6️⃣  Citations per Response by LLM Provider');
    console.log('═'.repeat(60));
    const providerStatsResult = await client.query(`
      SELECT
        r.provider,
        COUNT(DISTINCT r.id) as response_count,
        COUNT(c.id) as citation_count,
        ROUND(COUNT(c.id)::numeric / NULLIF(COUNT(DISTINCT r.id), 0)::numeric, 2) as avg_citations_per_response
      FROM llm_responses r
      LEFT JOIN citations c ON r.id = c.response_id AND c.created_at >= $1
      WHERE r.created_at >= $1
      GROUP BY r.provider
      ORDER BY citation_count DESC
    `, [todayIso]);

    providerStatsResult.rows.forEach(row => {
      console.log(`   ${row.provider?.padEnd(15) || 'unknown'.padEnd(15)}: ${row.citation_count.toString().padStart(5)} citations / ${row.response_count.toString().padStart(4)} responses = ${row.avg_citations_per_response || 0} avg`);
    });
    console.log('');

    // 7. Sample recent citations
    console.log('7️⃣  Sample of Recent Citations (Last 5)');
    console.log('═'.repeat(60));
    const sampleResult = await client.query(`
      SELECT
        c.id,
        c.url,
        c.title,
        r.provider,
        q.query_text,
        c.created_at
      FROM citations c
      JOIN llm_responses r ON c.response_id = r.id
      JOIN llm_queries q ON r.query_id = q.id
      WHERE c.created_at >= $1
      ORDER BY c.created_at DESC
      LIMIT 5
    `, [todayIso]);

    sampleResult.rows.forEach((row, idx) => {
      console.log(`   ${idx + 1}. ${row.provider} | ${new Date(row.created_at).toLocaleDateString()}`);
      console.log(`      Query: "${row.query_text?.substring(0, 60)}..."`);
      console.log(`      Title: "${row.title?.substring(0, 60)}..."`);
      console.log(`      URL: ${row.url}`);
      console.log('');
    });

    // 8. Summary and recommendations
    console.log('📋 SUMMARY & RECOMMENDATIONS');
    console.log('═'.repeat(60));

    const issues = [];
    if (duplicatesResult.rows.length > 0) {
      issues.push('Duplicate citations detected');
    }
    if (orphanedCount > 0) {
      issues.push('Orphaned citations without valid responses');
    }
    if (emptyUrls > 0) {
      issues.push('Citations with empty URLs');
    }
    if (highCitationResult.rows.length > 0) {
      issues.push('Queries with unusually high citation counts');
    }

    if (issues.length === 0) {
      console.log('✅ Data quality looks good!');
      console.log('   No major issues detected.');
    } else {
      console.log('⚠️  Issues detected:');
      issues.forEach(issue => console.log(`   - ${issue}`));
      console.log('');
      console.log('Recommendations:');
      if (duplicatesResult.rows.length > 0) {
        console.log('   1. Review duplicate citations and remove if needed');
      }
      if (orphanedCount > 0) {
        console.log('   2. Clean up orphaned citations');
      }
      if (emptyUrls > 0) {
        console.log('   3. Investigate citations with empty URLs');
      }
    }

  } catch (error) {
    console.error('❌ Error validating data:', error);
  } finally {
    await client.end();
  }
}

validateDataQuality().catch(console.error);
