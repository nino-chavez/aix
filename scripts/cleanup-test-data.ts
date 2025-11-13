import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

// Load test environment
dotenv.config({ path: '.env.test' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function cleanupTestData() {
  console.log('Cleaning up test data...\n');

  try {
    // 1. Find all test organizations (starts with 'test-' or 'org-')
    const { data: testOrgs, error: orgError } = await supabase
      .from('organizations')
      .select('id, name')
      .or('name.ilike.test-%,name.ilike.org-%,name.ilike.%test%');

    if (orgError) {
      console.error('Error fetching test organizations:', orgError);
    } else if (testOrgs && testOrgs.length > 0) {
      console.log(`Found ${testOrgs.length} test organizations`);

      for (const org of testOrgs) {
        console.log(`  - Deleting ${org.name} (${org.id})`);
        const { error: deleteError } = await supabase
          .from('organizations')
          .delete()
          .eq('id', org.id);

        if (deleteError) {
          console.error(`    Error deleting org: ${deleteError.message}`);
        } else {
          console.log(`    ✓ Deleted`);
        }
      }
    } else {
      console.log('No test organizations found');
    }

    // 2. List all auth users to find test users (emails containing 'test')
    console.log('\nFetching auth users...');

    let page = 1;
    let hasMore = true;
    let totalTestUsers = 0;

    while (hasMore) {
      const { data: authData, error: authError } = await supabase.auth.admin.listUsers({
        page,
        perPage: 100,
      });

      if (authError) {
        console.error('Error listing auth users:', authError);
        break;
      }

      if (!authData || !authData.users || authData.users.length === 0) {
        hasMore = false;
        break;
      }

      // Filter test users (email contains 'test')
      const testUsers = authData.users.filter(
        user => user.email && user.email.includes('test')
      );

      totalTestUsers += testUsers.length;

      for (const user of testUsers) {
        console.log(`  - Deleting user ${user.email} (${user.id})`);
        const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);

        if (deleteError) {
          console.error(`    Error deleting user: ${deleteError.message}`);
        } else {
          console.log(`    ✓ Deleted`);
        }
      }

      page++;

      // Supabase admin listUsers doesn't provide total count, so we check if we got fewer than perPage
      if (authData.users.length < 100) {
        hasMore = false;
      }
    }

    if (totalTestUsers === 0) {
      console.log('No test users found');
    } else {
      console.log(`\nTotal test users deleted: ${totalTestUsers}`);
    }

    console.log('\n✅ Cleanup complete!');
  } catch (err) {
    console.error('\n❌ Cleanup failed:', err);
    process.exit(1);
  }
}

cleanupTestData().then(() => process.exit(0)).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
