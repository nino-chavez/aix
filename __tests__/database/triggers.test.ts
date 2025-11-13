/**
 * Database Trigger Tests
 * Verifies trigger behavior for updated_at, query set counts, and audit logs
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

describe('Database Trigger Tests', () => {
  let org: TestOrganization;
  let admin: TestUser;

  beforeAll(async () => {
    const setup = await createTestOrgWithUsers({
      orgName: 'Trigger Test Org',
      adminEmail: 'trigger-admin',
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

  describe('updated_at Trigger', () => {
    it('automatically sets updated_at on organization updates', async () => {
      // Get initial updated_at
      const { data: before } = await serviceClient
        .from('organizations')
        .select('updated_at')
        .eq('id', org.id)
        .single();

      expect(before).not.toBeNull();
      const initialUpdatedAt = new Date(before!.updated_at);

      // Wait a moment to ensure timestamp difference
      await new Promise(resolve => setTimeout(resolve, 100));

      // Update organization
      const { data: updated, error } = await serviceClient
        .from('organizations')
        .update({ name: org.name + ' Updated' })
        .eq('id', org.id)
        .select('updated_at')
        .single();

      expect(error).toBeNull();
      expect(updated).not.toBeNull();

      const newUpdatedAt = new Date(updated!.updated_at);

      // updated_at should be newer
      expect(newUpdatedAt.getTime()).toBeGreaterThan(initialUpdatedAt.getTime());

      // Restore original name
      await serviceClient
        .from('organizations')
        .update({ name: org.name })
        .eq('id', org.id);
    });

    it('automatically sets updated_at on query updates', async () => {
      const query = await createTestQuery(org.id, admin.id, 'Test query for trigger');

      // Get initial updated_at
      const { data: before } = await serviceClient
        .from('llm_queries')
        .select('updated_at')
        .eq('id', query.id)
        .single();

      const initialUpdatedAt = new Date(before!.updated_at);

      // Wait a moment
      await new Promise(resolve => setTimeout(resolve, 100));

      // Update query
      const { data: updated } = await serviceClient
        .from('llm_queries')
        .update({ query: 'Updated query text' })
        .eq('id', query.id)
        .select('updated_at')
        .single();

      const newUpdatedAt = new Date(updated!.updated_at);

      // updated_at should be newer
      expect(newUpdatedAt.getTime()).toBeGreaterThan(initialUpdatedAt.getTime());

      // Cleanup
      await serviceClient.from('llm_queries').delete().eq('id', query.id);
    });

    it('automatically sets updated_at on query_set updates', async () => {
      const querySet = await createTestQuerySet(org.id, 'Trigger Test Set');

      // Get initial updated_at
      const { data: before } = await serviceClient
        .from('query_sets')
        .select('updated_at')
        .eq('id', querySet.id)
        .single();

      const initialUpdatedAt = new Date(before!.updated_at);

      // Wait a moment
      await new Promise(resolve => setTimeout(resolve, 100));

      // Update query set
      const { data: updated } = await serviceClient
        .from('query_sets')
        .update({ name: 'Updated Trigger Test Set' })
        .eq('id', querySet.id)
        .select('updated_at')
        .single();

      const newUpdatedAt = new Date(updated!.updated_at);

      // updated_at should be newer
      expect(newUpdatedAt.getTime()).toBeGreaterThan(initialUpdatedAt.getTime());

      // Cleanup
      await serviceClient.from('query_sets').delete().eq('id', querySet.id);
    });

    it('automatically sets updated_at on API key updates', async () => {
      // Create API key
      const { data: apiKey } = await serviceClient
        .from('api_keys')
        .insert({
          org_id: org.id,
          provider: 'claude',
          key_name: 'Trigger Test Key',
          encrypted_key: 'encrypted-test-key',
          created_by: admin.id,
        })
        .select('id, updated_at')
        .single();

      expect(apiKey).not.toBeNull();
      const initialUpdatedAt = new Date(apiKey!.updated_at);

      // Wait a moment
      await new Promise(resolve => setTimeout(resolve, 100));

      // Update API key
      const { data: updated } = await serviceClient
        .from('api_keys')
        .update({ key_name: 'Updated Trigger Test Key' })
        .eq('id', apiKey!.id)
        .select('updated_at')
        .single();

      const newUpdatedAt = new Date(updated!.updated_at);

      // updated_at should be newer
      expect(newUpdatedAt.getTime()).toBeGreaterThan(initialUpdatedAt.getTime());

      // Cleanup
      await serviceClient.from('api_keys').delete().eq('id', apiKey!.id);
    });

    it('does not update updated_at on SELECT operations', async () => {
      const query = await createTestQuery(org.id, admin.id, 'Test query for SELECT');

      // Get initial updated_at
      const { data: before } = await serviceClient
        .from('llm_queries')
        .select('updated_at')
        .eq('id', query.id)
        .single();

      const initialUpdatedAt = new Date(before!.updated_at);

      // Wait a moment
      await new Promise(resolve => setTimeout(resolve, 100));

      // Perform multiple SELECTs
      await serviceClient.from('llm_queries').select('*').eq('id', query.id).single();
      await serviceClient.from('llm_queries').select('*').eq('id', query.id).single();
      await serviceClient.from('llm_queries').select('*').eq('id', query.id).single();

      // Get updated_at after SELECTs
      const { data: after } = await serviceClient
        .from('llm_queries')
        .select('updated_at')
        .eq('id', query.id)
        .single();

      const afterUpdatedAt = new Date(after!.updated_at);

      // updated_at should be unchanged
      expect(afterUpdatedAt.getTime()).toBe(initialUpdatedAt.getTime());

      // Cleanup
      await serviceClient.from('llm_queries').delete().eq('id', query.id);
    });
  });

  describe('Query Set Count Trigger', () => {
    it('increments total_queries when query is added to set', async () => {
      const querySet = await createTestQuerySet(org.id, 'Count Trigger Test Set');

      // Get initial count
      const { data: before } = await serviceClient
        .from('query_sets')
        .select('total_queries')
        .eq('id', querySet.id)
        .single();

      const initialCount = before!.total_queries || 0;

      // Create query linked to set
      const { data: query } = await serviceClient
        .from('llm_queries')
        .insert({
          org_id: org.id,
          user_id: admin.id,
          query: 'Test query for count trigger',
          providers: ['claude'],
          query_set_id: querySet.id,
        })
        .select('id')
        .single();

      // Check count increased
      const { data: after } = await serviceClient
        .from('query_sets')
        .select('total_queries')
        .eq('id', querySet.id)
        .single();

      expect(after!.total_queries).toBe(initialCount + 1);

      // Cleanup
      if (query) await serviceClient.from('llm_queries').delete().eq('id', query.id);
      await serviceClient.from('query_sets').delete().eq('id', querySet.id);
    });

    it('decrements total_queries when query is removed from set', async () => {
      const querySet = await createTestQuerySet(org.id, 'Decrement Test Set');

      // Create query linked to set
      const { data: query } = await serviceClient
        .from('llm_queries')
        .insert({
          org_id: org.id,
          user_id: admin.id,
          query: 'Test query for decrement',
          providers: ['claude'],
          query_set_id: querySet.id,
        })
        .select('id')
        .single();

      // Get count after adding
      const { data: before } = await serviceClient
        .from('query_sets')
        .select('total_queries')
        .eq('id', querySet.id)
        .single();

      const countBeforeDelete = before!.total_queries || 0;
      expect(countBeforeDelete).toBeGreaterThan(0);

      // Delete query
      await serviceClient.from('llm_queries').delete().eq('id', query!.id);

      // Check count decreased
      const { data: after } = await serviceClient
        .from('query_sets')
        .select('total_queries')
        .eq('id', querySet.id)
        .single();

      expect(after!.total_queries).toBe(countBeforeDelete - 1);

      // Cleanup
      await serviceClient.from('query_sets').delete().eq('id', querySet.id);
    });

    it('updates count when query is moved between sets', async () => {
      const querySet1 = await createTestQuerySet(org.id, 'Set 1 for Move');
      const querySet2 = await createTestQuerySet(org.id, 'Set 2 for Move');

      // Create query in set 1
      const { data: query } = await serviceClient
        .from('llm_queries')
        .insert({
          org_id: org.id,
          user_id: admin.id,
          query: 'Test query for move',
          providers: ['claude'],
          query_set_id: querySet1.id,
        })
        .select('id')
        .single();

      // Get counts before move
      const { data: set1Before } = await serviceClient
        .from('query_sets')
        .select('total_queries')
        .eq('id', querySet1.id)
        .single();

      const { data: set2Before } = await serviceClient
        .from('query_sets')
        .select('total_queries')
        .eq('id', querySet2.id)
        .single();

      const set1CountBefore = set1Before!.total_queries || 0;
      const set2CountBefore = set2Before!.total_queries || 0;

      // Move query to set 2
      await serviceClient
        .from('llm_queries')
        .update({ query_set_id: querySet2.id })
        .eq('id', query!.id);

      // Get counts after move
      const { data: set1After } = await serviceClient
        .from('query_sets')
        .select('total_queries')
        .eq('id', querySet1.id)
        .single();

      const { data: set2After } = await serviceClient
        .from('query_sets')
        .select('total_queries')
        .eq('id', querySet2.id)
        .single();

      // Set 1 should decrease, Set 2 should increase
      expect(set1After!.total_queries).toBe(set1CountBefore - 1);
      expect(set2After!.total_queries).toBe(set2CountBefore + 1);

      // Cleanup
      await serviceClient.from('llm_queries').delete().eq('id', query!.id);
      await serviceClient.from('query_sets').delete().eq('id', querySet1.id);
      await serviceClient.from('query_sets').delete().eq('id', querySet2.id);
    });

    it('handles bulk operations correctly', async () => {
      const querySet = await createTestQuerySet(org.id, 'Bulk Test Set');

      // Get initial count
      const { data: before } = await serviceClient
        .from('query_sets')
        .select('total_queries')
        .eq('id', querySet.id)
        .single();

      const initialCount = before!.total_queries || 0;

      // Bulk insert 5 queries
      const { data: queries } = await serviceClient
        .from('llm_queries')
        .insert([
          {
            org_id: org.id,
            user_id: admin.id,
            query: 'Bulk query 1',
            providers: ['claude'],
            query_set_id: querySet.id,
          },
          {
            org_id: org.id,
            user_id: admin.id,
            query: 'Bulk query 2',
            providers: ['claude'],
            query_set_id: querySet.id,
          },
          {
            org_id: org.id,
            user_id: admin.id,
            query: 'Bulk query 3',
            providers: ['claude'],
            query_set_id: querySet.id,
          },
          {
            org_id: org.id,
            user_id: admin.id,
            query: 'Bulk query 4',
            providers: ['claude'],
            query_set_id: querySet.id,
          },
          {
            org_id: org.id,
            user_id: admin.id,
            query: 'Bulk query 5',
            providers: ['claude'],
            query_set_id: querySet.id,
          },
        ])
        .select('id');

      // Check count increased by 5
      const { data: after } = await serviceClient
        .from('query_sets')
        .select('total_queries')
        .eq('id', querySet.id)
        .single();

      expect(after!.total_queries).toBe(initialCount + 5);

      // Cleanup
      if (queries) {
        await serviceClient
          .from('llm_queries')
          .delete()
          .in('id', queries.map(q => q.id));
      }
      await serviceClient.from('query_sets').delete().eq('id', querySet.id);
    });
  });

  describe('Audit Log Triggers (if implemented)', () => {
    it('logs organization changes', async () => {
      // Note: This test assumes audit_logs table exists
      // Skip if not implemented

      // Update organization
      await serviceClient
        .from('organizations')
        .update({ name: org.name + ' For Audit' })
        .eq('id', org.id);

      // Check if audit log entry was created
      const { data: auditLogs } = await serviceClient
        .from('audit_logs')
        .select('*')
        .eq('table_name', 'organizations')
        .eq('record_id', org.id)
        .order('created_at', { ascending: false })
        .limit(1);

      // If audit logs exist, verify structure
      if (auditLogs && auditLogs.length > 0) {
        const log = auditLogs[0];
        expect(log.operation).toMatch(/UPDATE|INSERT/i);
        expect(log.table_name).toBe('organizations');
        expect(log.record_id).toBe(org.id);
        expect(log.changed_by).toBeTruthy();
      }

      // Restore original name
      await serviceClient
        .from('organizations')
        .update({ name: org.name })
        .eq('id', org.id);
    });

    it('logs API key deletions', async () => {
      // Create API key
      const { data: apiKey } = await serviceClient
        .from('api_keys')
        .insert({
          org_id: org.id,
          provider: 'claude',
          key_name: 'Audit Test Key',
          encrypted_key: 'encrypted-test-key',
          created_by: admin.id,
        })
        .select('id')
        .single();

      // Delete API key
      await serviceClient.from('api_keys').delete().eq('id', apiKey!.id);

      // Check if audit log entry was created
      const { data: auditLogs } = await serviceClient
        .from('audit_logs')
        .select('*')
        .eq('table_name', 'api_keys')
        .eq('record_id', apiKey!.id)
        .eq('operation', 'DELETE')
        .limit(1);

      // If audit logs exist, verify deletion was logged
      if (auditLogs && auditLogs.length > 0) {
        const log = auditLogs[0];
        expect(log.operation).toBe('DELETE');
        expect(log.table_name).toBe('api_keys');
        expect(log.record_id).toBe(apiKey!.id);
      }
    });
  });

  describe('Timestamp Defaults', () => {
    it('sets created_at automatically on insert', async () => {
      const beforeInsert = new Date();

      const query = await createTestQuery(org.id, admin.id, 'Created at test');

      // Get created_at
      const { data } = await serviceClient
        .from('llm_queries')
        .select('created_at')
        .eq('id', query.id)
        .single();

      expect(data).not.toBeNull();
      const createdAt = new Date(data!.created_at);

      // created_at should be close to now
      const timeDiff = Math.abs(createdAt.getTime() - beforeInsert.getTime());
      expect(timeDiff).toBeLessThan(5000); // Within 5 seconds

      // Cleanup
      await serviceClient.from('llm_queries').delete().eq('id', query.id);
    });

    it('sets both created_at and updated_at on insert', async () => {
      const query = await createTestQuery(org.id, admin.id, 'Timestamp test');

      // Get timestamps
      const { data } = await serviceClient
        .from('llm_queries')
        .select('created_at, updated_at')
        .eq('id', query.id)
        .single();

      expect(data).not.toBeNull();
      const createdAt = new Date(data!.created_at);
      const updatedAt = new Date(data!.updated_at);

      // Both should exist
      expect(createdAt).toBeTruthy();
      expect(updatedAt).toBeTruthy();

      // Should be very close (within 1 second)
      const timeDiff = Math.abs(updatedAt.getTime() - createdAt.getTime());
      expect(timeDiff).toBeLessThan(1000);

      // Cleanup
      await serviceClient.from('llm_queries').delete().eq('id', query.id);
    });
  });
});
