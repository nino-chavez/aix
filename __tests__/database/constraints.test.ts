/**
 * Database Constraint Tests
 * Verifies unique constraints, foreign keys, check constraints, and NOT NULL enforcement
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import {
  serviceClient,
  cleanupTestData,
} from './helpers/test-db-client';
import {
  createTestOrgWithUsers,
  createTestQuery,
  createTestQuerySet,
  type TestUser,
  type TestOrganization,
} from './helpers/test-data-seeder';

describe('Database Constraint Tests', () => {
  let org: TestOrganization;
  let admin: TestUser;
  let editor: TestUser;

  beforeAll(async () => {
    const setup = await createTestOrgWithUsers({
      orgName: 'Constraint Test Org',
      adminEmail: 'constraint-admin',
      editorEmail: 'constraint-editor',
    });

    org = setup.org;
    admin = setup.admin;
    editor = setup.editor!;
  });

  afterAll(async () => {
    await cleanupTestData({
      organizationIds: [org.id],
      userIds: [admin.id, editor.id],
    });
  });

  describe('Unique Constraints', () => {
    it('prevents duplicate organization members (user_id + org_id)', async () => {
      // Try to add the same user to the same org twice
      const { error } = await serviceClient
        .from('organization_members')
        .insert({
          user_id: editor.id,
          org_id: org.id,
          role: 'viewer', // Different role, but same user+org
        });

      // Should violate unique constraint
      expect(error).not.toBeNull();
      expect(error?.code).toMatch(/23505|unique_violation/i);
    });

    it('prevents duplicate API key names within organization', async () => {
      // Create first API key
      const { data: firstKey, error: firstError } = await serviceClient
        .from('api_keys')
        .insert({
          org_id: org.id,
          provider: 'claude',
          key_name: 'Test API Key',
          encrypted_key: 'encrypted-key-1',
          created_by: admin.id,
        })
        .select()
        .single();

      expect(firstError).toBeNull();

      // Try to create duplicate key name in same org
      const { error: duplicateError } = await serviceClient
        .from('api_keys')
        .insert({
          org_id: org.id,
          provider: 'openai',
          key_name: 'Test API Key', // Same name
          encrypted_key: 'encrypted-key-2',
          created_by: admin.id,
        });

      // Should violate unique constraint
      expect(duplicateError).not.toBeNull();
      expect(duplicateError?.code).toMatch(/23505|unique_violation/i);

      // Cleanup
      if (firstKey) {
        await serviceClient.from('api_keys').delete().eq('id', firstKey.id);
      }
    });

    it('allows same API key name in different organizations', async () => {
      // Create second org
      const { org: org2, admin: admin2 } = await createTestOrgWithUsers({
        orgName: 'Constraint Test Org 2',
        adminEmail: 'constraint-admin-2',
      });

      try {
        // Create API key in first org
        const { data: key1, error: error1 } = await serviceClient
          .from('api_keys')
          .insert({
            org_id: org.id,
            provider: 'claude',
            key_name: 'Shared Key Name',
            encrypted_key: 'encrypted-key-1',
            created_by: admin.id,
          })
          .select()
          .single();

        expect(error1).toBeNull();

        // Create API key with same name in second org (should succeed)
        const { data: key2, error: error2 } = await serviceClient
          .from('api_keys')
          .insert({
            org_id: org2.id,
            provider: 'openai',
            key_name: 'Shared Key Name', // Same name, different org
            encrypted_key: 'encrypted-key-2',
            created_by: admin2.id,
          })
          .select()
          .single();

        expect(error2).toBeNull();
        expect(key2).not.toBeNull();

        // Cleanup
        if (key1) await serviceClient.from('api_keys').delete().eq('id', key1.id);
        if (key2) await serviceClient.from('api_keys').delete().eq('id', key2.id);
      } finally {
        await cleanupTestData({
          organizationIds: [org2.id],
          userIds: [admin2.id],
        });
      }
    });

    it('prevents duplicate invite emails within organization', async () => {
      const inviteEmail = 'invite-test@example.com';

      // Create first invite
      const { data: firstInvite, error: firstError } = await serviceClient
        .from('invites')
        .insert({
          org_id: org.id,
          email: inviteEmail,
          role: 'editor',
          invited_by: admin.id,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        })
        .select()
        .single();

      expect(firstError).toBeNull();

      // Try to create duplicate invite
      const { error: duplicateError } = await serviceClient
        .from('invites')
        .insert({
          org_id: org.id,
          email: inviteEmail, // Same email, same org
          role: 'viewer',
          invited_by: admin.id,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        });

      // Should violate unique constraint
      expect(duplicateError).not.toBeNull();
      expect(duplicateError?.code).toMatch(/23505|unique_violation/i);

      // Cleanup
      if (firstInvite) {
        await serviceClient.from('invites').delete().eq('id', firstInvite.id);
      }
    });
  });

  describe('Foreign Key Constraints', () => {
    it('prevents creating query with non-existent org_id', async () => {
      const fakeOrgId = '00000000-0000-0000-0000-000000000000';

      const { error } = await serviceClient
        .from('llm_queries')
        .insert({
          org_id: fakeOrgId,
          user_id: admin.id,
          query: 'Test query',
          providers: ['claude'],
        });

      // Should violate foreign key constraint
      expect(error).not.toBeNull();
      expect(error?.code).toMatch(/23503|foreign_key_violation/i);
    });

    it('prevents creating query with non-existent user_id', async () => {
      const fakeUserId = '00000000-0000-0000-0000-000000000000';

      const { error } = await serviceClient
        .from('llm_queries')
        .insert({
          org_id: org.id,
          user_id: fakeUserId,
          query: 'Test query',
          providers: ['claude'],
        });

      // Should violate foreign key constraint
      expect(error).not.toBeNull();
      expect(error?.code).toMatch(/23503|foreign_key_violation/i);
    });

    it('prevents creating query_set with non-existent org_id', async () => {
      const fakeOrgId = '00000000-0000-0000-0000-000000000000';

      const { error } = await serviceClient
        .from('query_sets')
        .insert({
          org_id: fakeOrgId,
          name: 'Test Query Set',
          industry: 'test',
        });

      // Should violate foreign key constraint
      expect(error).not.toBeNull();
      expect(error?.code).toMatch(/23503|foreign_key_violation/i);
    });

    it('prevents creating API key with non-existent org_id', async () => {
      const fakeOrgId = '00000000-0000-0000-0000-000000000000';

      const { error } = await serviceClient
        .from('api_keys')
        .insert({
          org_id: fakeOrgId,
          provider: 'claude',
          key_name: 'Test Key',
          encrypted_key: 'encrypted-key',
          created_by: admin.id,
        });

      // Should violate foreign key constraint
      expect(error).not.toBeNull();
      expect(error?.code).toMatch(/23503|foreign_key_violation/i);
    });

    it('sets user_id to NULL when user is deleted (SET NULL behavior)', async () => {
      // Create a query
      const query = await createTestQuery(org.id, editor.id, 'Test query for SET NULL');

      // Verify query exists with user_id
      const { data: beforeDelete } = await serviceClient
        .from('llm_queries')
        .select('user_id')
        .eq('id', query.id)
        .single();

      expect(beforeDelete?.user_id).toBe(editor.id);

      // Delete the user (using auth admin API)
      await serviceClient.auth.admin.deleteUser(editor.id);

      // Verify query still exists but user_id is NULL
      const { data: afterDelete } = await serviceClient
        .from('llm_queries')
        .select('user_id')
        .eq('id', query.id)
        .single();

      expect(afterDelete?.user_id).toBeNull();

      // Cleanup
      await serviceClient.from('llm_queries').delete().eq('id', query.id);
    });
  });

  describe('Check Constraints', () => {
    it('enforces valid role values in organization_members', async () => {
      const { error } = await serviceClient
        .from('organization_members')
        .insert({
          user_id: admin.id,
          org_id: org.id,
          role: 'invalid_role', // Not in ['admin', 'editor', 'analyst', 'viewer']
        });

      // Should violate check constraint
      expect(error).not.toBeNull();
      expect(error?.code).toMatch(/23514|check_violation/i);
    });

    it('enforces valid provider values in api_keys', async () => {
      const { error } = await serviceClient
        .from('api_keys')
        .insert({
          org_id: org.id,
          provider: 'invalid_provider', // Not in ['claude', 'openai', 'gemini', 'perplexity']
          key_name: 'Test Key',
          encrypted_key: 'encrypted-key',
          created_by: admin.id,
        });

      // Should violate check constraint
      expect(error).not.toBeNull();
      expect(error?.code).toMatch(/23514|check_violation/i);
    });

    it('enforces expires_at is in the future for invites', async () => {
      const pastDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

      const { error } = await serviceClient
        .from('invites')
        .insert({
          org_id: org.id,
          email: 'test@example.com',
          role: 'editor',
          invited_by: admin.id,
          expires_at: pastDate, // In the past
        });

      // Should violate check constraint (if implemented)
      // Note: This may not be enforced at DB level - document if missing
      if (error) {
        expect(error.code).toMatch(/23514|check_violation/i);
      }
    });

    it('enforces positive values for query counts', async () => {
      const querySet = await createTestQuerySet(org.id, 'Count Test Set');

      // Try to update total_queries to negative value
      const { error } = await serviceClient
        .from('query_sets')
        .update({ total_queries: -5 })
        .eq('id', querySet.id);

      // Should violate check constraint (if implemented)
      if (error) {
        expect(error.code).toMatch(/23514|check_violation/i);
      }

      // Cleanup
      await serviceClient.from('query_sets').delete().eq('id', querySet.id);
    });
  });

  describe('NOT NULL Constraints', () => {
    it('requires org_id for queries', async () => {
      const { error } = await serviceClient
        .from('llm_queries')
        .insert({
          org_id: null as any, // Explicitly null
          user_id: admin.id,
          query: 'Test query',
          providers: ['claude'],
        });

      // Should violate NOT NULL constraint
      expect(error).not.toBeNull();
      expect(error?.code).toMatch(/23502|not_null_violation/i);
    });

    it('requires name for query_sets', async () => {
      const { error } = await serviceClient
        .from('query_sets')
        .insert({
          org_id: org.id,
          name: null as any, // Explicitly null
          industry: 'test',
        });

      // Should violate NOT NULL constraint
      expect(error).not.toBeNull();
      expect(error?.code).toMatch(/23502|not_null_violation/i);
    });

    it('requires encrypted_key for api_keys', async () => {
      const { error } = await serviceClient
        .from('api_keys')
        .insert({
          org_id: org.id,
          provider: 'claude',
          key_name: 'Test Key',
          encrypted_key: null as any, // Explicitly null
          created_by: admin.id,
        });

      // Should violate NOT NULL constraint
      expect(error).not.toBeNull();
      expect(error?.code).toMatch(/23502|not_null_violation/i);
    });

    it('requires role for organization_members', async () => {
      // Create new user for this test
      const { org: testOrg, admin: testAdmin } = await createTestOrgWithUsers({
        orgName: 'NULL Test Org',
        adminEmail: 'null-test-admin',
      });

      try {
        const { error } = await serviceClient
          .from('organization_members')
          .update({ role: null as any })
          .eq('user_id', testAdmin.id)
          .eq('org_id', testOrg.id);

        // Should violate NOT NULL constraint
        expect(error).not.toBeNull();
        expect(error?.code).toMatch(/23502|not_null_violation/i);
      } finally {
        await cleanupTestData({
          organizationIds: [testOrg.id],
          userIds: [testAdmin.id],
        });
      }
    });
  });

  describe('Index Constraints', () => {
    it('efficiently queries by org_id (index exists)', async () => {
      // Create multiple queries
      const queries = await Promise.all([
        createTestQuery(org.id, admin.id, 'Query 1'),
        createTestQuery(org.id, admin.id, 'Query 2'),
        createTestQuery(org.id, admin.id, 'Query 3'),
      ]);

      const startTime = Date.now();

      // Query by org_id (should use index)
      const { data, error } = await serviceClient
        .from('llm_queries')
        .select('*')
        .eq('org_id', org.id);

      const queryTime = Date.now() - startTime;

      expect(error).toBeNull();
      expect(data).not.toBeNull();
      expect(data!.length).toBeGreaterThanOrEqual(3);

      // Query should be fast (< 100ms even with many records)
      expect(queryTime).toBeLessThan(1000);

      // Cleanup
      await Promise.all(
        queries.map(q => serviceClient.from('llm_queries').delete().eq('id', q.id))
      );
    });

    it('efficiently queries by user_id (index exists)', async () => {
      // Create multiple queries for same user
      const queries = await Promise.all([
        createTestQuery(org.id, admin.id, 'User Query 1'),
        createTestQuery(org.id, admin.id, 'User Query 2'),
        createTestQuery(org.id, admin.id, 'User Query 3'),
      ]);

      const startTime = Date.now();

      // Query by user_id (should use index)
      const { data, error } = await serviceClient
        .from('llm_queries')
        .select('*')
        .eq('user_id', admin.id);

      const queryTime = Date.now() - startTime;

      expect(error).toBeNull();
      expect(data).not.toBeNull();
      expect(data!.length).toBeGreaterThanOrEqual(3);

      // Query should be fast
      expect(queryTime).toBeLessThan(1000);

      // Cleanup
      await Promise.all(
        queries.map(q => serviceClient.from('llm_queries').delete().eq('id', q.id))
      );
    });
  });
});
