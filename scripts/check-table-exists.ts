#!/usr/bin/env tsx
/**
 * Check if content_briefs table actually exists in remote database
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import { createClient } from '@supabase/supabase-js';

// Load environment variables
config({ path: resolve(__dirname, '../.env.local') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

async function checkTable() {
  console.log('🔍 Checking if content_briefs table exists in remote database...\n');

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // Check using information_schema (this always works)
  const { data: tables, error: schemaError } = await supabase
    .rpc('exec_sql', {
      query: `
        SELECT table_name, table_schema
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = 'content_briefs';
      `
    })
    .then(() => ({ data: null, error: 'RPC not available' }))
    .catch(() => ({ data: null, error: null }));

  // Alternative: Check what content-related tables exist
  console.log('📋 Checking for content-related tables...\n');

  const contentTables = [
    'content_briefs',
    'content_assets',
    'content_gaps',
    'content_opportunities',
    'content_generations'
  ];

  for (const tableName of contentTables) {
    const { data, error } = await supabase
      .from(tableName)
      .select('id')
      .limit(0);  // Just checking if table exists, don't fetch data

    if (error) {
      if (error.code === 'PGRST204') {
        console.log(`❌ ${tableName.padEnd(25)} - DOES NOT EXIST`);
      } else if (error.code === 'PGRST205') {
        console.log(`⚠️  ${tableName.padEnd(25)} - EXISTS but NOT IN SCHEMA CACHE`);
      } else {
        console.log(`❓ ${tableName.padEnd(25)} - Error: ${error.code} - ${error.message}`);
      }
    } else {
      console.log(`✅ ${tableName.padEnd(25)} - EXISTS and accessible`);
    }
  }

  console.log('\n📊 Summary:');
  console.log('='.repeat(60));
  console.log('\nIf content_briefs shows as "DOES NOT EXIST":');
  console.log('  → The migration did NOT actually create the table');
  console.log('  → Solution: Re-apply the migration');
  console.log('  → Command: npx supabase db push --include-all\n');

  console.log('If content_briefs shows as "NOT IN SCHEMA CACHE":');
  console.log('  → The table EXISTS but PostgREST doesn\'t know about it');
  console.log('  → Solution: Restart PostgREST or wait for cache refresh\n');
}

checkTable().catch(console.error);
