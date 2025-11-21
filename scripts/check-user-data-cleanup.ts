/**
 * Script to check user data and identify cleanup needs for client engagements
 * Run with: npx tsx scripts/check-user-data-cleanup.ts [email]
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

// Load environment variables
dotenv.config({ path: resolve(__dirname, '../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase environment variables');
  console.error('   Make sure .env.local has NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkUserData(userEmail: string) {
  console.log(`\n🔍 Checking data for user: ${userEmail}\n`);

  // 1. Get user ID
  const { data: userData, error: userError } = await supabase.auth.admin.listUsers();
  if (userError) {
    console.error('Error fetching users:', userError);
    return;
  }

  const user = userData.users.find(u => u.email === userEmail);
  if (!user) {
    console.error(`❌ User not found: ${userEmail}`);
    return;
  }

  console.log(`✅ Found user: ${user.id} (${user.email})\n`);

  // 2. Get user's organization
  const { data: orgMembers, error: orgError } = await supabase
    .from('organization_members')
    .select('org_id, role, organizations(*)')
    .eq('user_id', user.id);

  if (orgError) {
    console.error('Error fetching organization:', orgError);
    return;
  }

  if (!orgMembers || orgMembers.length === 0) {
    console.log('⚠️  User is not a member of any organization');
    return;
  }

  const orgMember = orgMembers[0];
  const orgId = orgMember.org_id;
  const org = orgMember.organizations as any;

  console.log(`📊 Organization: ${org.name} (${orgId})\n`);

  // 3. Check for schema conflict - try both old and new schemas
  console.log('🔍 Checking client_engagements table schema...\n');

  // Try new schema first (org_id, name, status)
  const { data: newEngagements, error: newEngError } = await supabase
    .from('client_engagements')
    .select('*')
    .eq('org_id', orgId)
    .limit(10);

  // Try old schema (organization_id, consultant_id, engagement_status)
  const { data: oldEngagements, error: oldEngError } = await supabase
    .from('client_engagements')
    .select('*')
    .eq('organization_id', orgId)
    .limit(5);

  if (newEngError && newEngError.code === '42703') {
    // Column 'org_id' doesn't exist - means old schema is in place
    console.log('⚠️  SCHEMA CONFLICT DETECTED!');
    console.log('   The client_engagements table exists but uses the OLD schema:');
    console.log('   - Uses organization_id (not org_id)');
    console.log('   - Uses consultant_id and engagement_status');
    console.log('   - This is from the consultant dashboard feature (migration 20251204000000)');
    console.log('');
    console.log('   The new multi-client workflow uses a DIFFERENT schema:');
    console.log('   - Uses org_id and name');
    console.log('   - Uses status (active/archived/completed)');
    console.log('');
    console.log('   ⚠️  ACTION REQUIRED:');
    console.log('   1. The migrations may conflict - check if both tables should exist');
    console.log('   2. Consider renaming the old table or merging schemas');
    console.log('   3. Or create the new table with a different name\n');

    if (oldEngagements && oldEngagements.length > 0) {
      console.log(`   Found ${oldEngagements.length} engagement(s) in old schema:`);
      oldEngagements.forEach((eng: any) => {
        console.log(`     - ${eng.engagement_status} engagement for org ${eng.organization_id}`);
      });
      console.log('');
    }
  } else if (newEngError) {
    console.error('❌ Error checking client_engagements:', newEngError);
  } else {
    // New schema works
    console.log(`✅ Using new schema - Found ${newEngagements?.length || 0} engagement(s):`);
    if (newEngagements && newEngagements.length > 0) {
      newEngagements.forEach((eng: any) => {
        console.log(`   - ${eng.name} (${eng.status}) - ${eng.id}`);
        if (eng.industry_category) {
          console.log(`     Industry: ${eng.industry_category}`);
        }
      });
    } else {
      console.log('   ⚠️  No engagements found');
      console.log('   The migration should have created a "Default Client Engagement"');
      console.log('   You may need to run the migration manually or create one\n');
    }
    console.log('');
  }

  // 5. Check brands
  const { data: brands, error: brandsError } = await supabase
    .from('brand_definitions')
    .select('id, brand_name, client_engagement_id, is_your_brand, is_competitor')
    .eq('org_id', orgId);

  if (brandsError) {
    console.error('Error fetching brands:', brandsError);
  } else {
    const totalBrands = brands?.length || 0;
    const brandsWithEngagement = brands?.filter(b => b.client_engagement_id)?.length || 0;
    const brandsWithoutEngagement = totalBrands - brandsWithEngagement;

    console.log(`📦 Brands: ${totalBrands} total`);
    console.log(`   ✅ With engagement: ${brandsWithEngagement}`);
    console.log(`   ⚠️  Without engagement: ${brandsWithoutEngagement}`);

    if (brandsWithoutEngagement > 0) {
      console.log('\n   Brands needing assignment:');
      brands?.filter(b => !b.client_engagement_id).forEach((brand: any) => {
        console.log(`     - ${brand.brand_name} (${brand.id})`);
      });
    }
    console.log('');
  }

  // 6. Check queries
  const { data: queries, error: queriesError } = await supabase
    .from('llm_queries')
    .select('id, query_text, client_engagement_id, brand_id, created_at')
    .eq('org_id', orgId)
    .order('created_at', { ascending: false })
    .limit(100);

  if (queriesError) {
    console.error('Error fetching queries:', queriesError);
  } else {
    const totalQueries = queries?.length || 0;
    const queriesWithEngagement = queries?.filter(q => q.client_engagement_id)?.length || 0;
    const queriesWithoutEngagement = totalQueries - queriesWithEngagement;

    console.log(`🔍 Queries: ${totalQueries} (showing last 100)`);
    console.log(`   ✅ With engagement: ${queriesWithEngagement}`);
    console.log(`   ⚠️  Without engagement: ${queriesWithoutEngagement}`);
    console.log('');
  }

  // 7. Summary and recommendations
  console.log('\n📋 Summary & Recommendations:\n');

  if (oldEngagements && oldEngagements.length > 0) {
    console.log('⚠️  ACTION NEEDED: You have engagements in the OLD schema.');
    console.log('   The new client engagement system uses a different structure.');
    console.log('   You may need to:');
    console.log('   1. Create new engagements for your clients');
    console.log('   2. Migrate brands from old to new engagements');
    console.log('   3. Archive or remove old engagement records\n');
  }

  const brandsNeedingAssignment = brands?.filter(b => !b.client_engagement_id)?.length || 0;
  if (brandsNeedingAssignment > 0) {
    console.log(`⚠️  ACTION NEEDED: ${brandsNeedingAssignment} brand(s) need engagement assignment.`);
    console.log('   Run the migration script or manually assign brands to engagements.\n');
  }

  const queriesNeedingAssignment = queries?.filter(q => !q.client_engagement_id)?.length || 0;
  if (queriesNeedingAssignment > 0) {
    console.log(`⚠️  ACTION NEEDED: ${queriesNeedingAssignment} query/queries need engagement assignment.`);
    console.log('   These will be assigned based on their brand_id or default engagement.\n');
  }

  if (brandsNeedingAssignment === 0 && queriesNeedingAssignment === 0 && (!oldEngagements || oldEngagements.length === 0)) {
    console.log('✅ Your data looks good! All brands and queries are properly assigned to engagements.\n');
  }

  console.log('💡 Next Steps:');
  console.log('   1. Review your client engagements at /dashboard/clients');
  console.log('   2. Create specific engagements for each client (e.g., "Microsoft", "Signet Jewelers")');
  console.log('   3. Assign brands to the appropriate engagement');
  console.log('   4. Use the engagement switcher in the sidebar to switch between clients\n');
}

// Run the check
const userEmail = process.argv[2] || 'abelino.chavez@gmail.com';
checkUserData(userEmail).catch(console.error);

