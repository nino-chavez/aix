/**
 * Test soft delete functionality
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.test' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

async function testSoftDelete() {
  console.log('Testing soft delete functionality...\n');

  // Test if soft_delete function exists
  console.log('Testing if soft_delete function exists...');
  try {
    const { data, error } = await supabase.rpc('soft_delete', {
      table_name: 'organizations',
      record_id: '00000000-0000-0000-0000-000000000000', // Dummy ID
    });

    if (error) {
      console.error('❌ Error calling soft_delete:', error);
    } else {
      console.log('✅ soft_delete function exists');
      console.log(`Result: ${data} (expected false for non-existent ID)`);
    }
  } catch (error) {
    console.error('❌ Error:', error instanceof Error ? error.message : error);
  }

  // Test with invalid table (should error with validation message)
  console.log('\nTesting invalid table (should return validation error)...');
  try {
    const { data, error } = await supabase.rpc('soft_delete', {
      table_name: 'llm_queries',
      record_id: '00000000-0000-0000-0000-000000000000',
    });

    if (error) {
      console.log('✅ Expected validation error:', error.message);
    } else {
      console.log('Result:', data);
    }
  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : error);
  }

  console.log('\n✅ Test complete');
}

testSoftDelete()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Test failed:', error);
    process.exit(1);
  });
