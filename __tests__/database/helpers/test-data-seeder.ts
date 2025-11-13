/**
 * Test Data Seeder
 * Creates test data for database testing
 */

import { serviceClient, generateTestId } from './test-db-client';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface TestUser {
  id: string;
  email: string;
}

export interface TestOrganization {
  id: string;
  name: string;
  createdBy: string;
}

export interface TestOrgMember {
  userId: string;
  orgId: string;
  role: 'admin' | 'editor' | 'analyst' | 'viewer';
}

/**
 * Create a test user with auth
 */
export async function createTestUser(
  emailPrefix?: string
): Promise<TestUser> {
  // Always make emails unique by appending timestamp and random string
  const uniquePrefix = emailPrefix
    ? `${emailPrefix}-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`
    : generateTestId('user');
  const email = `${uniquePrefix}@test.example.com`;

  const { data, error } = await serviceClient.auth.admin.createUser({
    email,
    email_confirm: true,
    password: 'test-password-123',
  });

  if (error || !data.user) {
    throw new Error(`Failed to create test user: ${error?.message}`);
  }

  return {
    id: data.user.id,
    email: data.user.email!,
  };
}

/**
 * Create a test organization
 */
export async function createTestOrganization(
  name?: string,
  createdBy?: string
): Promise<TestOrganization> {
  const orgName = name || generateTestId('org');

  // Create user if not provided
  let userId = createdBy;
  if (!userId) {
    const user = await createTestUser();
    userId = user.id;
  }

  // Generate unique slug with timestamp to avoid collisions
  const baseSlug = orgName.toLowerCase().replace(/\s+/g, '-');
  const uniqueSlug = `${baseSlug}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

  const { data, error} = await serviceClient
    .from('organizations')
    .insert({
      name: orgName,
      slug: uniqueSlug,
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to create test organization: ${error?.message}`);
  }

  return {
    id: data.id,
    name: data.name,
    createdBy: userId!,
  };
}

/**
 * Add user to organization with role
 */
export async function addUserToOrganization(
  userId: string,
  orgId: string,
  role: 'admin' | 'editor' | 'analyst' | 'viewer' = 'editor'
): Promise<TestOrgMember> {
  const { error } = await serviceClient
    .from('organization_members')
    .insert({
      user_id: userId,
      org_id: orgId,
      role,
    });

  if (error) {
    throw new Error(`Failed to add user to organization: ${error.message}`);
  }

  return { userId, orgId, role };
}

/**
 * Create a complete test organization with users
 */
export async function createTestOrgWithUsers(config: {
  orgName?: string;
  adminEmail?: string;
  editorEmail?: string;
  viewerEmail?: string;
}): Promise<{
  org: TestOrganization;
  admin: TestUser;
  editor?: TestUser;
  viewer?: TestUser;
}> {
  // Create admin user
  const admin = await createTestUser(config.adminEmail);

  // Create organization
  const org = await createTestOrganization(config.orgName, admin.id);

  // Admin is automatically added as member, but ensure role is set
  await serviceClient
    .from('organization_members')
    .update({ role: 'admin' })
    .eq('user_id', admin.id)
    .eq('org_id', org.id);

  const result: any = { org, admin };

  // Create editor if requested
  if (config.editorEmail) {
    const editor = await createTestUser(config.editorEmail);
    await addUserToOrganization(editor.id, org.id, 'editor');
    result.editor = editor;
  }

  // Create viewer if requested
  if (config.viewerEmail) {
    const viewer = await createTestUser(config.viewerEmail);
    await addUserToOrganization(viewer.id, org.id, 'viewer');
    result.viewer = viewer;
  }

  return result;
}

/**
 * Create test query in organization
 */
export async function createTestQuery(
  orgId: string,
  userId: string,
  queryText?: string
) {
  const { data, error } = await serviceClient
    .from('llm_queries')
    .insert({
      org_id: orgId,
      user_id: userId,
      query: queryText || 'Test query',
      providers: ['claude'],
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to create test query: ${error?.message}`);
  }

  return data;
}

/**
 * Create test query set
 */
export async function createTestQuerySet(
  orgId: string,
  name?: string
) {
  const { data, error } = await serviceClient
    .from('query_sets')
    .insert({
      org_id: orgId,
      name: name || generateTestId('queryset'),
      industry: 'test-industry',
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to create test query set: ${error?.message}`);
  }

  return data;
}
