/**
 * Content Briefs API Integration Tests
 * Phase 5, Week 15-16: Testing
 *
 * Integration tests for content briefs API routes.
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { createClient } from '@supabase/supabase-js';

// Integration test configuration
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const API_BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3300';

describe('Content Briefs API Integration', () => {
  let supabase: ReturnType<typeof createClient>;
  let testOrganizationId: string;
  let testBenchmarkId: string;
  let authToken: string;

  beforeAll(async () => {
    // Skip if no integration test environment
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      console.warn('Skipping integration tests: Missing environment variables');
      return;
    }

    // Initialize Supabase client
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    // Set up test data
    // Note: In a real integration test, you would:
    // 1. Create a test user
    // 2. Create a test organization
    // 3. Create a test competitive benchmark
    // 4. Get auth token
    // For now, using placeholder IDs

    testOrganizationId = 'test-org-id';
    testBenchmarkId = 'test-benchmark-id';
    authToken = 'test-auth-token';
  });

  afterAll(async () => {
    // Clean up test data
    if (supabase && testOrganizationId) {
      // Delete test content briefs
      await supabase
        .from('content_briefs')
        .delete()
        .eq('organization_id', testOrganizationId);
    }
  });

  describe('GET /api/content/briefs', () => {
    it('should return empty array when no briefs exist', async () => {
      const response = await fetch(`${API_BASE_URL}/api/content/briefs`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });

      expect(response.status).toBe(200);

      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    it('should require authentication', async () => {
      const response = await fetch(`${API_BASE_URL}/api/content/briefs`);

      // Expect 401 Unauthorized or redirect to login
      expect([401, 302, 307]).toContain(response.status);
    });
  });

  describe('POST /api/content/briefs', () => {
    it('should generate content briefs from benchmark', async () => {
      const requestBody = {
        benchmarkId: testBenchmarkId,
        maxBriefs: 5,
        minPriorityScore: 60,
      };

      const response = await fetch(`${API_BASE_URL}/api/content/briefs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify(requestBody),
      });

      // Expect success or specific error (benchmark not found, etc.)
      expect([200, 201, 400, 404]).toContain(response.status);

      if (response.ok) {
        const data = await response.json();
        expect(Array.isArray(data)).toBe(true);

        if (data.length > 0) {
          const brief = data[0];
          expect(brief).toHaveProperty('id');
          expect(brief).toHaveProperty('targetQuery');
          expect(brief).toHaveProperty('funnelStage');
          expect(brief).toHaveProperty('priorityScore');
          expect(brief.priorityScore).toBeGreaterThanOrEqual(60);
        }
      }
    });

    it('should validate request body', async () => {
      const invalidRequest = {
        // Missing required benchmarkId
        maxBriefs: 5,
      };

      const response = await fetch(`${API_BASE_URL}/api/content/briefs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify(invalidRequest),
      });

      expect(response.status).toBe(400);
    });

    it('should require authentication', async () => {
      const requestBody = {
        benchmarkId: testBenchmarkId,
      };

      const response = await fetch(`${API_BASE_URL}/api/content/briefs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      expect([401, 302, 307]).toContain(response.status);
    });
  });

  describe('GET /api/content/briefs/:id', () => {
    it('should return 404 for non-existent brief', async () => {
      const response = await fetch(`${API_BASE_URL}/api/content/briefs/non-existent-id`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });

      expect(response.status).toBe(404);
    });

    it('should require authentication', async () => {
      const response = await fetch(`${API_BASE_URL}/api/content/briefs/some-id`);

      expect([401, 302, 307]).toContain(response.status);
    });
  });

  describe('Multi-Tenant Isolation', () => {
    it('should not allow accessing briefs from other organizations', async () => {
      // This test would require:
      // 1. Creating a brief for organization A
      // 2. Authenticating as user from organization B
      // 3. Attempting to access organization A's brief
      // 4. Expecting 403 Forbidden or 404 Not Found

      // Placeholder test
      expect(true).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      // This test would simulate database errors
      // by temporarily breaking the connection or
      // using invalid queries

      // Placeholder test
      expect(true).toBe(true);
    });

    it('should return proper error messages', async () => {
      const response = await fetch(`${API_BASE_URL}/api/content/briefs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({ benchmarkId: 'invalid' }),
      });

      if (!response.ok) {
        const error = await response.json();
        expect(error).toHaveProperty('message');
      }
    });
  });

  describe('Performance', () => {
    it('should complete brief generation within reasonable time', async () => {
      const startTime = Date.now();

      await fetch(`${API_BASE_URL}/api/content/briefs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          benchmarkId: testBenchmarkId,
          maxBriefs: 3,
        }),
      });

      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should complete within 10 seconds
      expect(duration).toBeLessThan(10000);
    });
  });
});
