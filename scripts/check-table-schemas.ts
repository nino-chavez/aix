/**
 * Check which tables have org_id columns and existing RLS policies
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.test' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

const TABLES_TO_CHECK = [
  'organizations',
  'llm_queries',
  'query_sets',
  'prompt_templates',
  'content_library',
  'batch_executions',
  'api_keys',
];

async function checkTableSchemas() {
  console.log('Checking table schemas...\n');

  for (const tableName of TABLES_TO_CHECK) {
    console.log(`\n=== ${tableName} ===`);

    // Check if table exists
    const { data: tableData, error: tableError } = await supabase
      .from(tableName)
      .select('*')
      .limit(1);

    if (tableError) {
      console.log(`❌ Table does not exist or not accessible: ${tableError.message}`);
      continue;
    }

    // Get column names
    const columns = tableData && tableData.length > 0 ? Object.keys(tableData[0]) : [];
    console.log(`Columns: ${columns.join(', ')}`);

    // Check for key columns
    const hasOrgId = columns.includes('org_id');
    const hasDeletedAt = columns.includes('deleted_at');
    const hasUserId = columns.includes('user_id');

    console.log(`- org_id: ${hasOrgId ? '✅' : '❌'}`);
    console.log(`- deleted_at: ${hasDeletedAt ? '✅' : '❌'}`);
    console.log(`- user_id: ${hasUserId ? '✅' : '❌'}`);

    // Note: RLS policy check would require admin access to pg_policies
  }
}

checkTableSchemas()
  .then(() => {
    console.log('\n✅ Schema check complete');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
