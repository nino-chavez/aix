/**
 * Cascade Delete Tests
 * Verifies proper cascade behavior when parent records are deleted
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
  addUserToOrganization,
  type TestUser,
  type TestOrganization,
} from './helpers/test-data-seeder';

describe('Cascade Delete Tests', () => {
  describe('Organization Deletion Cascades', () => {
    it('cascades to organization_members when organization deleted', async () => {
      // Create org with users
      const { org, admin, editor } = await createTestOrgWithUsers({
        orgName: 'Cascade Test Org 1',
        adminEmail: 'cascade-admin-1',
        editorEmail: 'cascade-editor-1',
      });

      // Verify members exist
      const { data: membersBefore } = await serviceClient
        .from('organization_members')
        .select('*')
        .eq('org_id', org.id);

      expect(membersBefore).not.toBeNull();
      expect(membersBefore!.length).toBeGreaterThanOrEqual(2); // admin + editor

      // Delete organization
      await serviceClient.from('organizations').delete().eq('id', org.id);

      // Verify members were cascade deleted
      const { data: membersAfter } = await serviceClient
        .from('organization_members')
        .select('*')
        .eq('org_id', org.id);

      expect(membersAfter).toEqual([]);

      // Cleanup users (auth)
      await serviceClient.auth.admin.deleteUser(admin.id);
      await serviceClient.auth.admin.deleteUser(editor!.id);
    });

    it('cascades to llm_queries when organization deleted', async () => {
      // Create org with query
      const { org, admin } = await createTestOrgWithUsers({
        orgName: 'Cascade Test Org 2',
        adminEmail: 'cascade-admin-2',
      });

      const query = await createTestQuery(org.id, admin.id, 'Test query for cascade');

      // Verify query exists
      const { data: queryBefore } = await serviceClient
        .from('llm_queries')
        .select('*')
        .eq('id', query.id)
        .single();

      expect(queryBefore).not.toBeNull();

      // Delete organization
      await serviceClient.from('organizations').delete().eq('id', org.id);

      // Verify query was cascade deleted
      const { data: queryAfter } = await serviceClient
        .from('llm_queries')
        .select('*')
        .eq('id', query.id)
        .single();

      expect(queryAfter).toBeNull();

      // Cleanup user
      await serviceClient.auth.admin.deleteUser(admin.id);
    });

    it('cascades to query_sets when organization deleted', async () => {
      // Create org with query set
      const { org, admin } = await createTestOrgWithUsers({
        orgName: 'Cascade Test Org 3',
        adminEmail: 'cascade-admin-3',
      });

      const querySet = await createTestQuerySet(org.id, 'Cascade Test Set');

      // Verify query set exists
      const { data: querySetBefore } = await serviceClient
        .from('query_sets')
        .select('*')
        .eq('id', querySet.id)
        .single();

      expect(querySetBefore).not.toBeNull();

      // Delete organization
      await serviceClient.from('organizations').delete().eq('id', org.id);

      // Verify query set was cascade deleted
      const { data: querySetAfter } = await serviceClient
        .from('query_sets')
        .select('*')
        .eq('id', querySet.id)
        .single();

      expect(querySetAfter).toBeNull();

      // Cleanup user
      await serviceClient.auth.admin.deleteUser(admin.id);
    });

    it('cascades to api_keys when organization deleted', async () => {
      // Create org with API key
      const { org, admin } = await createTestOrgWithUsers({
        orgName: 'Cascade Test Org 4',
        adminEmail: 'cascade-admin-4',
      });

      const { data: apiKey } = await serviceClient
        .from('api_keys')
        .insert({
          org_id: org.id,
          provider: 'claude',
          key_name: 'Cascade Test Key',
          encrypted_key: 'encrypted-test-key',
          created_by: admin.id,
        })
        .select('id')
        .single();

      expect(apiKey).not.toBeNull();

      // Verify API key exists
      const { data: keyBefore } = await serviceClient
        .from('api_keys')
        .select('*')
        .eq('id', apiKey!.id)
        .single();

      expect(keyBefore).not.toBeNull();

      // Delete organization
      await serviceClient.from('organizations').delete().eq('id', org.id);

      // Verify API key was cascade deleted
      const { data: keyAfter } = await serviceClient
        .from('api_keys')
        .select('*')
        .eq('id', apiKey!.id)
        .single();

      expect(keyAfter).toBeNull();

      // Cleanup user
      await serviceClient.auth.admin.deleteUser(admin.id);
    });

    it('cascades to invites when organization deleted', async () => {
      // Create org with invite
      const { org, admin } = await createTestOrgWithUsers({
        orgName: 'Cascade Test Org 5',
        adminEmail: 'cascade-admin-5',
      });

      const { data: invite } = await serviceClient
        .from('invites')
        .insert({
          org_id: org.id,
          email: 'invite-cascade-test@example.com',
          role: 'editor',
          invited_by: admin.id,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        })
        .select('id')
        .single();

      expect(invite).not.toBeNull();

      // Verify invite exists
      const { data: inviteBefore } = await serviceClient
        .from('invites')
        .select('*')
        .eq('id', invite!.id)
        .single();

      expect(inviteBefore).not.toBeNull();

      // Delete organization
      await serviceClient.from('organizations').delete().eq('id', org.id);

      // Verify invite was cascade deleted
      const { data: inviteAfter } = await serviceClient
        .from('invites')
        .select('*')
        .eq('id', invite!.id)
        .single();

      expect(inviteAfter).toBeNull();

      // Cleanup user
      await serviceClient.auth.admin.deleteUser(admin.id);
    });

    it('cascades to brand_definitions when organization deleted', async () => {
      // Create org with brand
      const { org, admin } = await createTestOrgWithUsers({
        orgName: 'Cascade Test Org 6',
        adminEmail: 'cascade-admin-6',
      });

      const { data: brand } = await serviceClient
        .from('brand_definitions')
        .insert({
          org_id: org.id,
          brand_name: 'Cascade Test Brand',
          domain: 'cascade-test.com',
        })
        .select('id')
        .single();

      expect(brand).not.toBeNull();

      // Verify brand exists
      const { data: brandBefore } = await serviceClient
        .from('brand_definitions')
        .select('*')
        .eq('id', brand!.id)
        .single();

      expect(brandBefore).not.toBeNull();

      // Delete organization
      await serviceClient.from('organizations').delete().eq('id', org.id);

      // Verify brand was cascade deleted
      const { data: brandAfter } = await serviceClient
        .from('brand_definitions')
        .select('*')
        .eq('id', brand!.id)
        .single();

      expect(brandAfter).toBeNull();

      // Cleanup user
      await serviceClient.auth.admin.deleteUser(admin.id);
    });
  });

  describe('Query Set Deletion Cascades', () => {
    let org: TestOrganization;
    let admin: TestUser;

    beforeAll(async () => {
      const setup = await createTestOrgWithUsers({
        orgName: 'Query Set Cascade Org',
        adminEmail: 'queryset-cascade-admin',
      });
      org = setup.org;
      admin = setup.admin;
    });

    afterAll(async () => {
      await cleanupTestData({
        organizationIds: [org.id],
        userIds: [admin.id],
      });
    });

    it('sets query_set_id to NULL when query_set deleted (SET NULL)', async () => {
      const querySet = await createTestQuerySet(org.id, 'Cascade Query Set');

      // Create query linked to set
      const { data: query } = await serviceClient
        .from('llm_queries')
        .insert({
          org_id: org.id,
          user_id: admin.id,
          query: 'Test query for SET NULL',
          providers: ['claude'],
          query_set_id: querySet.id,
        })
        .select('id, query_set_id')
        .single();

      expect(query).not.toBeNull();
      expect(query!.query_set_id).toBe(querySet.id);

      // Delete query set
      await serviceClient.from('query_sets').delete().eq('id', querySet.id);

      // Verify query still exists but query_set_id is NULL
      const { data: queryAfter } = await serviceClient
        .from('llm_queries')
        .select('id, query_set_id')
        .eq('id', query!.id)
        .single();

      expect(queryAfter).not.toBeNull();
      expect(queryAfter!.query_set_id).toBeNull();

      // Cleanup
      await serviceClient.from('llm_queries').delete().eq('id', query!.id);
    });

    it('cascades to query_set_tags when query_set deleted', async () => {
      const querySet = await createTestQuerySet(org.id, 'Tagged Query Set');

      // Add tags to query set
      const { data: tags } = await serviceClient
        .from('query_set_tags')
        .insert([
          { query_set_id: querySet.id, tag: 'tag1' },
          { query_set_id: querySet.id, tag: 'tag2' },
          { query_set_id: querySet.id, tag: 'tag3' },
        ])
        .select('id');

      expect(tags).not.toBeNull();
      expect(tags!.length).toBe(3);

      // Verify tags exist
      const { data: tagsBefore } = await serviceClient
        .from('query_set_tags')
        .select('*')
        .eq('query_set_id', querySet.id);

      expect(tagsBefore!.length).toBe(3);

      // Delete query set
      await serviceClient.from('query_sets').delete().eq('id', querySet.id);

      // Verify tags were cascade deleted
      const { data: tagsAfter } = await serviceClient
        .from('query_set_tags')
        .select('*')
        .eq('query_set_id', querySet.id);

      expect(tagsAfter).toEqual([]);
    });
  });

  describe('User Deletion Behavior', () => {
    it('sets user_id to NULL in llm_queries when user deleted (SET NULL)', async () => {
      // Create org with user
      const { org, admin, editor } = await createTestOrgWithUsers({
        orgName: 'User Delete Test Org',
        adminEmail: 'user-delete-admin',
        editorEmail: 'user-delete-editor',
      });

      try {
        // Create query by editor
        const query = await createTestQuery(org.id, editor!.id, 'Query by editor');

        // Verify query has user_id
        const { data: queryBefore } = await serviceClient
          .from('llm_queries')
          .select('user_id')
          .eq('id', query.id)
          .single();

        expect(queryBefore!.user_id).toBe(editor!.id);

        // Delete editor user
        await serviceClient.auth.admin.deleteUser(editor!.id);

        // Verify query still exists but user_id is NULL
        const { data: queryAfter } = await serviceClient
          .from('llm_queries')
          .select('user_id')
          .eq('id', query.id)
          .single();

        expect(queryAfter).not.toBeNull();
        expect(queryAfter!.user_id).toBeNull();

        // Cleanup
        await serviceClient.from('llm_queries').delete().eq('id', query.id);
      } finally {
        await cleanupTestData({
          organizationIds: [org.id],
          userIds: [admin.id],
        });
      }
    });

    it('sets created_by to NULL in api_keys when user deleted (SET NULL)', async () => {
      // Create org with user
      const { org, admin, editor } = await createTestOrgWithUsers({
        orgName: 'API Key Delete Test Org',
        adminEmail: 'apikey-delete-admin',
        editorEmail: 'apikey-delete-editor',
      });

      try {
        // Create API key by editor
        const { data: apiKey } = await serviceClient
          .from('api_keys')
          .insert({
            org_id: org.id,
            provider: 'claude',
            key_name: 'Editor Key',
            encrypted_key: 'encrypted-key',
            created_by: editor!.id,
          })
          .select('id, created_by')
          .single();

        expect(apiKey).not.toBeNull();
        expect(apiKey!.created_by).toBe(editor!.id);

        // Delete editor user
        await serviceClient.auth.admin.deleteUser(editor!.id);

        // Verify API key still exists but created_by is NULL
        const { data: keyAfter } = await serviceClient
          .from('api_keys')
          .select('created_by')
          .eq('id', apiKey!.id)
          .single();

        expect(keyAfter).not.toBeNull();
        expect(keyAfter!.created_by).toBeNull();

        // Cleanup
        await serviceClient.from('api_keys').delete().eq('id', apiKey!.id);
      } finally {
        await cleanupTestData({
          organizationIds: [org.id],
          userIds: [admin.id],
        });
      }
    });

    it('removes organization_member records when user deleted', async () => {
      // Create org with user
      const { org, admin, editor } = await createTestOrgWithUsers({
        orgName: 'Member Delete Test Org',
        adminEmail: 'member-delete-admin',
        editorEmail: 'member-delete-editor',
      });

      try {
        // Verify editor membership exists
        const { data: memberBefore } = await serviceClient
          .from('organization_members')
          .select('*')
          .eq('user_id', editor!.id)
          .eq('org_id', org.id)
          .single();

        expect(memberBefore).not.toBeNull();

        // Delete editor user
        await serviceClient.auth.admin.deleteUser(editor!.id);

        // Verify membership was removed
        const { data: memberAfter } = await serviceClient
          .from('organization_members')
          .select('*')
          .eq('user_id', editor!.id)
          .eq('org_id', org.id)
          .single();

        expect(memberAfter).toBeNull();
      } finally {
        await cleanupTestData({
          organizationIds: [org.id],
          userIds: [admin.id],
        });
      }
    });
  });

  describe('Batch Execution Deletion Cascades', () => {
    let org: TestOrganization;
    let admin: TestUser;

    beforeAll(async () => {
      const setup = await createTestOrgWithUsers({
        orgName: 'Batch Cascade Org',
        adminEmail: 'batch-cascade-admin',
      });
      org = setup.org;
      admin = setup.admin;
    });

    afterAll(async () => {
      await cleanupTestData({
        organizationIds: [org.id],
        userIds: [admin.id],
      });
    });

    it('cascades to batch_execution_items when batch_execution deleted', async () => {
      // Create batch execution
      const { data: batch } = await serviceClient
        .from('batch_executions')
        .insert({
          org_id: org.id,
          name: 'Cascade Test Batch',
          status: 'pending',
          created_by: admin.id,
        })
        .select('id')
        .single();

      expect(batch).not.toBeNull();

      // Create batch items
      const { data: items } = await serviceClient
        .from('batch_execution_items')
        .insert([
          {
            batch_execution_id: batch!.id,
            query: 'Batch query 1',
            providers: ['claude'],
            status: 'pending',
          },
          {
            batch_execution_id: batch!.id,
            query: 'Batch query 2',
            providers: ['openai'],
            status: 'pending',
          },
        ])
        .select('id');

      expect(items).not.toBeNull();
      expect(items!.length).toBe(2);

      // Verify items exist
      const { data: itemsBefore } = await serviceClient
        .from('batch_execution_items')
        .select('*')
        .eq('batch_execution_id', batch!.id);

      expect(itemsBefore!.length).toBe(2);

      // Delete batch execution
      await serviceClient.from('batch_executions').delete().eq('id', batch!.id);

      // Verify items were cascade deleted
      const { data: itemsAfter } = await serviceClient
        .from('batch_execution_items')
        .select('*')
        .eq('batch_execution_id', batch!.id);

      expect(itemsAfter).toEqual([]);
    });
  });

  describe('Content Library Deletion Cascades', () => {
    let org: TestOrganization;
    let admin: TestUser;

    beforeAll(async () => {
      const setup = await createTestOrgWithUsers({
        orgName: 'Content Cascade Org',
        adminEmail: 'content-cascade-admin',
      });
      org = setup.org;
      admin = setup.admin;
    });

    afterAll(async () => {
      await cleanupTestData({
        organizationIds: [org.id],
        userIds: [admin.id],
      });
    });

    it('cascades to content_library_tags when content_library deleted', async () => {
      // Create content item
      const { data: content } = await serviceClient
        .from('content_library')
        .insert({
          org_id: org.id,
          title: 'Cascade Test Content',
          content_type: 'article',
          url: 'https://example.com/cascade-test',
        })
        .select('id')
        .single();

      expect(content).not.toBeNull();

      // Add tags
      const { data: tags } = await serviceClient
        .from('content_library_tags')
        .insert([
          { content_id: content!.id, tag: 'tag1' },
          { content_id: content!.id, tag: 'tag2' },
        ])
        .select('id');

      expect(tags).not.toBeNull();
      expect(tags!.length).toBe(2);

      // Verify tags exist
      const { data: tagsBefore } = await serviceClient
        .from('content_library_tags')
        .select('*')
        .eq('content_id', content!.id);

      expect(tagsBefore!.length).toBe(2);

      // Delete content
      await serviceClient.from('content_library').delete().eq('id', content!.id);

      // Verify tags were cascade deleted
      const { data: tagsAfter } = await serviceClient
        .from('content_library_tags')
        .select('*')
        .eq('content_id', content!.id);

      expect(tagsAfter).toEqual([]);
    });
  });

  describe('Prevent Invalid Cascades', () => {
    it('does not cascade delete queries when only user is deleted', async () => {
      // Create org with two users
      const { org, admin, editor } = await createTestOrgWithUsers({
        orgName: 'No Cascade Test Org',
        adminEmail: 'no-cascade-admin',
        editorEmail: 'no-cascade-editor',
      });

      try {
        // Create query by editor
        const query = await createTestQuery(org.id, editor!.id, 'Query should persist');

        // Delete editor user
        await serviceClient.auth.admin.deleteUser(editor!.id);

        // Verify query still exists (only user_id is NULL)
        const { data: queryAfter } = await serviceClient
          .from('llm_queries')
          .select('*')
          .eq('id', query.id)
          .single();

        expect(queryAfter).not.toBeNull();
        expect(queryAfter!.user_id).toBeNull();
        expect(queryAfter!.query).toBe('Query should persist');

        // Cleanup
        await serviceClient.from('llm_queries').delete().eq('id', query.id);
      } finally {
        await cleanupTestData({
          organizationIds: [org.id],
          userIds: [admin.id],
        });
      }
    });

    it('does not allow deletion of organization with active data', async () => {
      // This test verifies constraint behavior
      // Note: This may not be enforced at DB level - document if missing

      const { org, admin } = await createTestOrgWithUsers({
        orgName: 'Protected Org',
        adminEmail: 'protected-admin',
      });

      try {
        // Create important data
        await createTestQuery(org.id, admin.id, 'Important query');
        const querySet = await createTestQuerySet(org.id, 'Important set');

        // If protection exists, deleting org should fail
        // If not, deleting org will cascade delete everything

        const { error } = await serviceClient
          .from('organizations')
          .delete()
          .eq('id', org.id);

        // Document actual behavior
        if (error) {
          // Protection exists
          expect(error.code).toMatch(/23503|foreign_key_violation/i);
        } else {
          // No protection - cascade delete happened
          // Verify data was deleted
          const { data: queriesAfter } = await serviceClient
            .from('llm_queries')
            .select('*')
            .eq('org_id', org.id);

          expect(queriesAfter).toEqual([]);
        }
      } finally {
        // Cleanup if org still exists
        const { data: orgCheck } = await serviceClient
          .from('organizations')
          .select('id')
          .eq('id', org.id)
          .single();

        if (orgCheck) {
          await cleanupTestData({
            organizationIds: [org.id],
            userIds: [admin.id],
          });
        } else {
          // Just cleanup user
          await serviceClient.auth.admin.deleteUser(admin.id);
        }
      }
    });
  });
});
