/**
 * Test rate limiting functionality
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.test' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

async function testRateLimiting() {
  console.log('Testing rate limiting functionality...\n');

  // Get a real user from the database
  const { data: users, error: userError } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1,
  });

  if (userError || !users || users.users.length === 0) {
    console.error('❌ No users found in database. Cannot test rate limiting.');
    console.error('Please create at least one user first.');
    process.exit(1);
  }

  const testUserId = users.users[0].id;
  console.log(`Using test user ID: ${testUserId}\n`);

  console.log('=== Test 1: First request (should succeed) ===');
  const { data: result1, error: error1 } = await supabase.rpc('check_rate_limit', {
    p_user_id: testUserId,
    p_action: 'org_creation',
    p_hourly_limit: 3,
    p_daily_limit: 10,
    p_ip_address: '127.0.0.1',
    p_user_agent: 'test-script',
  });

  if (error1) {
    console.error('❌ Error:', error1);
  } else {
    const r1 = Array.isArray(result1) ? result1[0] : result1;
    console.log('Result:', {
      allowed: r1.allowed,
      hourlyCount: r1.current_hourly_count,
      dailyCount: r1.current_daily_count,
      retryAfter: r1.retry_after_seconds,
    });
    console.log(r1.allowed ? '✅ Request allowed' : '❌ Request blocked');
  }

  console.log('\n=== Test 2: Second request (should succeed) ===');
  const { data: result2, error: error2 } = await supabase.rpc('check_rate_limit', {
    p_user_id: testUserId,
    p_action: 'org_creation',
    p_hourly_limit: 3,
    p_daily_limit: 10,
  });

  if (error2) {
    console.error('❌ Error:', error2);
  } else {
    const r2 = Array.isArray(result2) ? result2[0] : result2;
    console.log('Result:', {
      allowed: r2.allowed,
      hourlyCount: r2.current_hourly_count,
      dailyCount: r2.current_daily_count,
      retryAfter: r2.retry_after_seconds,
    });
    console.log(r2.allowed ? '✅ Request allowed' : '❌ Request blocked');
  }

  console.log('\n=== Test 3: Third request (should succeed) ===');
  const { data: result3, error: error3 } = await supabase.rpc('check_rate_limit', {
    p_user_id: testUserId,
    p_action: 'org_creation',
    p_hourly_limit: 3,
    p_daily_limit: 10,
  });

  if (error3) {
    console.error('❌ Error:', error3);
  } else {
    const r3 = Array.isArray(result3) ? result3[0] : result3;
    console.log('Result:', {
      allowed: r3.allowed,
      hourlyCount: r3.current_hourly_count,
      dailyCount: r3.current_daily_count,
      retryAfter: r3.retry_after_seconds,
    });
    console.log(r3.allowed ? '✅ Request allowed' : '❌ Request blocked');
  }

  console.log('\n=== Test 4: Fourth request (should be blocked - hourly limit) ===');
  const { data: result4, error: error4 } = await supabase.rpc('check_rate_limit', {
    p_user_id: testUserId,
    p_action: 'org_creation',
    p_hourly_limit: 3,
    p_daily_limit: 10,
  });

  if (error4) {
    console.error('❌ Error:', error4);
  } else {
    const r4 = Array.isArray(result4) ? result4[0] : result4;
    console.log('Result:', {
      allowed: r4.allowed,
      hourlyCount: r4.current_hourly_count,
      dailyCount: r4.current_daily_count,
      retryAfter: r4.retry_after_seconds,
    });

    if (!r4.allowed) {
      const minutes = Math.ceil(r4.retry_after_seconds / 60);
      console.log(`✅ Request blocked as expected. Retry after ${minutes} minutes.`);
    } else {
      console.log('❌ Request should have been blocked but was allowed');
    }
  }

  console.log('\n=== Test 5: Different action (should succeed) ===');
  const { data: result5, error: error5 } = await supabase.rpc('check_rate_limit', {
    p_user_id: testUserId,
    p_action: 'api_key_creation',
    p_hourly_limit: 5,
    p_daily_limit: 20,
  });

  if (error5) {
    console.error('❌ Error:', error5);
  } else {
    const r5 = Array.isArray(result5) ? result5[0] : result5;
    console.log('Result:', {
      allowed: r5.allowed,
      hourlyCount: r5.current_hourly_count,
      dailyCount: r5.current_daily_count,
      retryAfter: r5.retry_after_seconds,
    });
    console.log(r5.allowed ? '✅ Request allowed (different action)' : '❌ Request blocked');
  }

  // Cleanup test data
  console.log('\n=== Cleanup: Removing test data ===');
  const { error: cleanupError } = await supabase
    .from('rate_limit_log')
    .delete()
    .eq('user_id', testUserId);

  if (cleanupError) {
    console.error('❌ Cleanup error:', cleanupError);
  } else {
    console.log('✅ Test data cleaned up');
  }

  console.log('\n✅ Rate limiting tests complete');
}

testRateLimiting()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Test failed:', error);
    process.exit(1);
  });
