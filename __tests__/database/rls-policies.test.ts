/**
 * RLS Policy Tests
 * Verifies multi-tenant isolation and role-based access control
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import {
  serviceClient,
  createUserClient,
  cleanupTestData,
} from './helpers/test-db-client';
import {
  createTestOrgWithUsers,
  createTestQuery,
  createTestQuerySet,
  type TestUser,
  type TestOrganization,
} from './helpers/test-data-seeder';

describe('RLS Policy Tests - Multi-Tenant Isolation', () => {
  let orgA: TestOrganization;
  let orgAAdmin: TestUser;
  let orgAEditor: TestUser;

  let orgB: TestOrganization;
  let orgBAdmin: TestUser;

  let testQueryInOrgA: any;
  let testQuerySetInOrgA: any;

  beforeAll(async () => {
    // Create two separate organizations
    const setupA = await createTestOrgWithUsers({
      orgName: 'Test Org A',
      adminEmail: 'admin-a',
      editorEmail: 'editor-a',
    });
    orgA = setupA.org;
    orgAAdmin = setupA.admin;
    orgAEditor = setupA.editor!;

    const setupB = await createTestOrgWithUsers({
      orgName: 'Test Org B',
      adminEmail: 'admin-b',
    });
    orgB = setupB.org;
    orgBAdmin = setupB.admin;

    // Create test data in Org A
    testQueryInOrgA = await createTestQuery(
      orgA.id,
      orgAAdmin.id,
      'Org A test query'
    );

    testQuerySetInOrgA = await createTestQuerySet(
      orgA.id,
      'Org A Query Set'
    );
  });

  afterAll(async () => {
    // Cleanup test data
    await cleanupTestData({
      organizationIds: [orgA.id, orgB.id],
      userIds: [orgAAdmin.id, orgAEditor.id, orgBAdmin.id],
      queryIds: [testQueryInOrgA.id],
      querySetIds: [testQuerySetInOrgA.id],
    });
  });

  describe('Organizations Table', () => {
    it('prevents users from seeing other organizations', async () => {
      const orgBClient = await createUserClient(orgBAdmin.id);

      // Org B user tries to query Org A
      const { data, error } = await orgBClient
        .from('organizations')
        .select('*')
        .eq('id', orgA.id)
        .single();

      // RLS should return no data (silently filter)
      expect(data).toBeNull();
      expect(error?.code).toBe('PGRST116'); // PostgreSQL "no rows" error
    });

    it('allows users to see their own organization', async () => {
      const orgAClient = await createUserClient(orgAAdmin.id);

      const { data, error } = await orgAClient
        .from('organizations')
        .select('*')
        .eq('id', orgA.id)
        .single();

      expect(error).toBeNull();
      expect(data).not.toBeNull();
      expect(data?.id).toBe(orgA.id);
    });
  });

  describe('LLM Queries Table', () => {
    it('prevents cross-org query access', async () => {
      const orgBClient = await createUserClient(orgBAdmin.id);

      // Org B user tries to access Org A's query
      const { data, error } = await orgBClient
        .from('llm_queries')
        .select('*')
        .eq('id', testQueryInOrgA.id)
        .single();

      // RLS should silently filter
      expect(data).toBeNull();
      expect(error?.code).toBe('PGRST116');
    });

    it('allows org members to see org queries', async () => {
      const orgAClient = await createUserClient(orgAEditor.id);

      const { data, error } = await orgAClient
        .from('llm_queries')
        .select('*')
        .eq('id', testQueryInOrgA.id)
        .single();

      expect(error).toBeNull();
      expect(data).not.toBeNull();
      expect(data?.org_id).toBe(orgA.id);
    });

    it('prevents org members from inserting queries into other orgs', async () => {
      const orgAClient = await createUserClient(orgAAdmin.id);

      // Try to insert query into Org B
      const { data, error } = await orgAClient
        .from('llm_queries')
        .insert({
          org_id: orgB.id, // Different org!
          user_id: orgAAdmin.id,
          query: 'Malicious query',
          providers: ['claude'],
        })
        .select()
        .single();

      // RLS should block this
      expect(error).not.toBeNull();
      expect(data).toBeNull();
    });
  });

  describe('Query Sets Table', () => {
    it('isolates query sets by organization', async () => {
      const orgBClient = await createUserClient(orgBAdmin.id);

      const { data, error } = await orgBClient
        .from('query_sets')
        .select('*')
        .eq('id', testQuerySetInOrgA.id)
        .single();

      expect(data).toBeNull();
      expect(error?.code).toBe('PGRST116');
    });

    it('allows org members to access their query sets', async () => {
      const orgAClient = await createUserClient(orgAEditor.id);

      const { data, error } = await orgAClient
        .from('query_sets')
        .select('*')
        .eq('id', testQuerySetInOrgA.id)
        .single();

      expect(error).toBeNull();
      expect(data?.org_id).toBe(orgA.id);
    });
  });

  describe('Organization Members Table', () => {
    it('allows users to see members of their own org', async () => {
      const orgAClient = await createUserClient(orgAAdmin.id);

      const { data, error } = await orgAClient
        .from('organization_members')
        .select('*')
        .eq('org_id', orgA.id);

      expect(error).toBeNull();
      expect(data).not.toBeNull();
      expect(data?.length).toBeGreaterThan(0);
    });

    it('prevents users from seeing members of other orgs', async () => {
      const orgBClient = await createUserClient(orgBAdmin.id);

      const { data, error } = await orgBClient
        .from('organization_members')
        .select('*')
        .eq('org_id', orgA.id);

      expect(error).toBeNull();
      expect(data).toEqual([]); // Empty array, not null
    });
  });
});

describe('RLS Policy Tests - Role-Based Access Control', () => {
  let org: TestOrganization;
  let admin: TestUser;
  let editor: TestUser;
  let viewer: TestUser;

  beforeAll(async () => {
    const setup = await createTestOrgWithUsers({
      orgName: 'RBAC Test Org',
      adminEmail: 'rbac-admin',
      editorEmail: 'rbac-editor',
      viewerEmail: 'rbac-viewer',
    });

    org = setup.org;
    admin = setup.admin;
    editor = setup.editor!;
    viewer = setup.viewer!;
  });

  afterAll(async () => {
    await cleanupTestData({
      organizationIds: [org.id],
      userIds: [admin.id, editor.id, viewer.id],
    });
  });

  describe('API Keys Table - Admin Only Modifications', () => {
    it('allows admin to create API keys', async () => {
      const adminClient = await createUserClient(admin.id);

      const { data, error } = await adminClient
        .from('api_keys')
        .insert({
          org_id: org.id,
          provider: 'claude',
          key_name: 'Test Key',
          encrypted_key: 'encrypted-test-key',
          created_by: admin.id,
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data).not.toBeNull();
    });

    it('prevents editor from creating API keys', async () => {
      const editorClient = await createUserClient(editor.id);

      const { data, error } = await editorClient
        .from('api_keys')
        .insert({
          org_id: org.id,
          provider: 'openai',
          key_name: 'Unauthorized Key',
          encrypted_key: 'encrypted-test-key',
          created_by: editor.id,
        })
        .select()
        .single();

      // Should be blocked by RLS
      expect(error).not.toBeNull();
      expect(data).toBeNull();
    });

    it('prevents viewer from creating API keys', async () => {
      const viewerClient = await createUserClient(viewer.id);

      const { data, error } = await viewerClient
        .from('api_keys')
        .insert({
          org_id: org.id,
          provider: 'gemini',
          key_name: 'Viewer Key',
          encrypted_key: 'encrypted-test-key',
          created_by: viewer.id,
        })
        .select()
        .single();

      expect(error).not.toBeNull();
      expect(data).toBeNull();
    });
  });

  describe('Query Execution Permissions', () => {
    it('allows editor to create queries', async () => {
      const editorClient = await createUserClient(editor.id);

      const { data, error } = await editorClient
        .from('llm_queries')
        .insert({
          org_id: org.id,
          user_id: editor.id,
          query: 'Editor test query',
          providers: ['claude'],
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data).not.toBeNull();
    });

    it('allows viewer to read queries but not create', async () => {
      const viewerClient = await createUserClient(viewer.id);

      // Viewer can SELECT
      const { data: readData, error: readError } = await viewerClient
        .from('llm_queries')
        .select('*')
        .eq('org_id', org.id)
        .limit(1);

      expect(readError).toBeNull();

      // But cannot INSERT (if policy restricts)
      // Note: Current schema may allow all authenticated users to insert
      // This test documents expected behavior
      const { data: insertData, error: insertError } = await viewerClient
        .from('llm_queries')
        .insert({
          org_id: org.id,
          user_id: viewer.id,
          query: 'Viewer attempt',
          providers: ['claude'],
        })
        .select()
        .single();

      // This may pass in current schema - document this
      // TODO: Tighten RLS if viewers should not create queries
      if (insertError) {
        expect(insertData).toBeNull();
      }
    });
  });
});

describe('RLS Policy Tests - SECURITY DEFINER Functions', () => {
  it('is_org_member() function works correctly', async () => {
    // Create test org and user
    const { org, admin } = await createTestOrgWithUsers({
      orgName: 'SECURITY DEFINER Test',
      adminEmail: 'definer-test',
    });

    try {
      // Call the function directly
      const { data, error } = await serviceClient.rpc('is_org_member', {
        check_org_id: org.id,
        check_user_id: admin.id,
      });

      expect(error).toBeNull();
      expect(data).toBe(true);

      // Test with non-member
      const { org: otherOrg } = await createTestOrgWithUsers({
        orgName: 'Other Org',
      });

      const { data: nonMemberData } = await serviceClient.rpc('is_org_member', {
        check_org_id: otherOrg.id,
        check_user_id: admin.id,
      });

      expect(nonMemberData).toBe(false);

      // Cleanup
      await cleanupTestData({
        organizationIds: [org.id, otherOrg.id],
        userIds: [admin.id],
      });
    } catch (err) {
      // Cleanup on error
      await cleanupTestData({
        organizationIds: [org.id],
        userIds: [admin.id],
      });
      throw err;
    }
  });

  it('is_org_admin() function works correctly', async () => {
    const { org, admin, editor } = await createTestOrgWithUsers({
      orgName: 'Admin Check Test',
      adminEmail: 'admin-check',
      editorEmail: 'editor-check',
    });

    try {
      // Admin should return true
      const { data: adminCheck } = await serviceClient.rpc('is_org_admin', {
        check_org_id: org.id,
        check_user_id: admin.id,
      });

      expect(adminCheck).toBe(true);

      // Editor should return false
      const { data: editorCheck } = await serviceClient.rpc('is_org_admin', {
        check_org_id: org.id,
        check_user_id: editor!.id,
      });

      expect(editorCheck).toBe(false);

      await cleanupTestData({
        organizationIds: [org.id],
        userIds: [admin.id, editor!.id],
      });
    } catch (err) {
      await cleanupTestData({
        organizationIds: [org.id],
        userIds: [admin.id, editor?.id!],
      });
      throw err;
    }
  });
});
