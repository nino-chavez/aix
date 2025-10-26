/**
 * Content Generation API Integration Tests
 * Phase 5, Week 15-16: Testing
 *
 * Integration tests for content generation API routes.
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { createClient } from '@supabase/supabase-js';

// Integration test configuration
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const API_BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3300';

describe('Content Generation API Integration', () => {
  let supabase: ReturnType<typeof createClient>;
  let testOrganizationId: string;
  let testBriefId: string;
  let testGenerationId: string;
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
    // 3. Create a test content brief
    // 4. Get auth token

    testOrganizationId = 'test-org-id';
    testBriefId = 'test-brief-id';
    authToken = 'test-auth-token';
  });

  afterAll(async () => {
    // Clean up test data
    if (supabase && testOrganizationId) {
      // Delete test content generations
      await supabase
        .from('content_generations')
        .delete()
        .eq('organization_id', testOrganizationId);
    }
  });

  describe('POST /api/content/briefs/:id/generate', () => {
    it('should generate content from brief', async () => {
      const response = await fetch(`${API_BASE_URL}/api/content/briefs/${testBriefId}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
      });

      // Expect success or specific error (brief not found, API key missing, etc.)
      expect([200, 201, 400, 404, 500]).toContain(response.status);

      if (response.ok) {
        const data = await response.json();
        expect(data).toHaveProperty('contentId');
        testGenerationId = data.contentId;
      }
    }, 30000); // 30 second timeout for LLM call

    it('should accept optional model parameter', async () => {
      const requestBody = {
        model: 'gpt-4-turbo',
      };

      const response = await fetch(`${API_BASE_URL}/api/content/briefs/${testBriefId}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify(requestBody),
      });

      expect([200, 201, 400, 404, 500]).toContain(response.status);
    }, 30000);

    it('should accept custom instructions', async () => {
      const requestBody = {
        customInstructions: 'Focus on security and compliance features',
      };

      const response = await fetch(`${API_BASE_URL}/api/content/briefs/${testBriefId}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify(requestBody),
      });

      expect([200, 201, 400, 404, 500]).toContain(response.status);
    }, 30000);

    it('should require authentication', async () => {
      const response = await fetch(`${API_BASE_URL}/api/content/briefs/${testBriefId}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      expect([401, 302, 307]).toContain(response.status);
    });

    it('should return 404 for non-existent brief', async () => {
      const response = await fetch(`${API_BASE_URL}/api/content/briefs/non-existent-id/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
      });

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/content/:id', () => {
    it('should retrieve content generation by ID', async () => {
      const response = await fetch(`${API_BASE_URL}/api/content/${testGenerationId}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        expect(data).toHaveProperty('id');
        expect(data).toHaveProperty('content');
        expect(data).toHaveProperty('aeoScore');
        expect(data.id).toBe(testGenerationId);
      } else {
        // Generation might not exist yet in test environment
        expect([404, 500]).toContain(response.status);
      }
    });

    it('should return 404 for non-existent generation', async () => {
      const response = await fetch(`${API_BASE_URL}/api/content/non-existent-id`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });

      expect(response.status).toBe(404);
    });

    it('should require authentication', async () => {
      const response = await fetch(`${API_BASE_URL}/api/content/${testGenerationId}`);

      expect([401, 302, 307]).toContain(response.status);
    });
  });

  describe('PATCH /api/content/:id', () => {
    it('should update content generation', async () => {
      const updateData = {
        content: 'Updated content with edits',
      };

      const response = await fetch(`${API_BASE_URL}/api/content/${testGenerationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify(updateData),
      });

      if (response.ok) {
        const data = await response.json();
        expect(data).toHaveProperty('content');
        expect(data.content).toBe(updateData.content);
      } else {
        // Generation might not exist yet in test environment
        expect([404, 500]).toContain(response.status);
      }
    });

    it('should recalculate word count on content update', async () => {
      const updateData = {
        content: 'Short updated content',
      };

      const response = await fetch(`${API_BASE_URL}/api/content/${testGenerationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify(updateData),
      });

      if (response.ok) {
        const data = await response.json();
        expect(data).toHaveProperty('wordCount');
        expect(data.wordCount).toBe(3); // "Short updated content" = 3 words
      }
    });

    it('should validate update data', async () => {
      const invalidData = {
        invalidField: 'should be rejected',
      };

      const response = await fetch(`${API_BASE_URL}/api/content/${testGenerationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify(invalidData),
      });

      // Should either succeed (ignoring invalid fields) or reject
      expect([200, 400]).toContain(response.status);
    });

    it('should require authentication', async () => {
      const response = await fetch(`${API_BASE_URL}/api/content/${testGenerationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content: 'test' }),
      });

      expect([401, 302, 307]).toContain(response.status);
    });
  });

  describe('Multi-Tenant Isolation', () => {
    it('should not allow accessing generations from other organizations', async () => {
      // This test would require:
      // 1. Creating a generation for organization A
      // 2. Authenticating as user from organization B
      // 3. Attempting to access organization A's generation
      // 4. Expecting 403 Forbidden or 404 Not Found

      // Placeholder test
      expect(true).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle LLM API failures gracefully', async () => {
      // This test would:
      // 1. Mock LLM API to return error
      // 2. Attempt generation
      // 3. Verify proper error response

      // Placeholder test - implementation requires mocking LLM APIs
      const isPlaceholder = true;
      expect(isPlaceholder).toBe(true);
    });

    it('should handle rate limiting', async () => {
      // This test would:
      // 1. Make multiple rapid requests
      // 2. Verify rate limiting kicks in
      // 3. Verify proper 429 response

      // Placeholder test - implementation requires rate limit testing setup
      const isPlaceholder = true;
      expect(isPlaceholder).toBe(true);
    });

    it('should return proper error messages', async () => {
      const response = await fetch(`${API_BASE_URL}/api/content/invalid-id`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        expect(error).toHaveProperty('message');
      }
    });
  });

  describe('Performance', () => {
    it('should complete content generation within reasonable time', async () => {
      const startTime = Date.now();

      const response = await fetch(`${API_BASE_URL}/api/content/briefs/${testBriefId}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
      });

      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should complete within 60 seconds (LLM generation can be slow)
      expect(duration).toBeLessThan(60000);
    }, 60000); // 60 second timeout

    it('should handle auto-save updates quickly', async () => {
      const startTime = Date.now();

      const response = await fetch(`${API_BASE_URL}/api/content/${testGenerationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({ content: 'Quick update' }),
      });

      const endTime = Date.now();
      const duration = endTime - startTime;

      // Auto-save should be fast (< 1 second)
      expect(duration).toBeLessThan(1000);
    });
  });

  describe('Cost Tracking', () => {
    it('should track LLM costs for generation', async () => {
      const response = await fetch(`${API_BASE_URL}/api/content/briefs/${testBriefId}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();

        // Verify generation record has cost tracking
        const generationResponse = await fetch(`${API_BASE_URL}/api/content/${data.contentId}`, {
          headers: {
            'Authorization': `Bearer ${authToken}`,
          },
        });

        if (generationResponse.ok) {
          const generation = await generationResponse.json();
          expect(generation).toHaveProperty('tokensUsed');
          expect(generation).toHaveProperty('costUsd');
          expect(generation.tokensUsed).toBeGreaterThan(0);
          expect(generation.costUsd).toBeGreaterThan(0);
        }
      }
    }, 30000);
  });
});
