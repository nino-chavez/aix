/**
 * Content Generation Service Unit Tests
 * Phase 5, Week 15-16: Testing
 *
 * Tests for AI-powered content generation using Claude and GPT-4.
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import type { GenerateContentInput, LLMContentResponse } from '@/types/content-generation';

// Mock Supabase client
const mockSupabase = {
  from: jest.fn(),
};

jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(() => mockSupabase),
}));

// Mock LLM clients
const mockClaudeResponse: LLMContentResponse = {
  content: '# Enterprise Collaboration Software\n\nEnterprise collaboration software enables teams to work together effectively...',
  tokensUsed: 2500,
  generationTimeMs: 3500,
};

const mockGPT4Response: LLMContentResponse = {
  content: '# Collaboration Tools\n\nBest collaboration tools for enterprise teams...',
  tokensUsed: 2200,
  generationTimeMs: 2800,
};

jest.mock('@/lib/api/claude-content-client', () => ({
  generateContentDraft: jest.fn().mockResolvedValue(mockClaudeResponse),
}));

jest.mock('@/lib/api/gpt4-content-client', () => ({
  generateContentDraft: jest.fn().mockResolvedValue(mockGPT4Response),
}));

// Import service after mocking
import {
  generateContent,
  updateContentGeneration,
  getContentGeneration,
  getContentGenerationsForBrief,
} from '@/lib/services/content-generation-service';

import * as claudeClient from '@/lib/api/claude-content-client';
import * as gpt4Client from '@/lib/api/gpt4-content-client';

describe('Content Generation Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateContent', () => {
    const mockBrief = {
      id: 'brief-1',
      organization_id: 'org-1',
      target_query: 'What is the best enterprise collaboration software?',
      funnel_stage: 'decision',
      key_topics: ['enterprise', 'collaboration', 'software'],
      word_count_min: 1500,
      word_count_max: 2500,
      content_format: 'comparison',
      priority_score: 85,
      competitive_insight: {
        leaderDomain: 'competitor.com',
        leaderCitations: 5,
        clientCitations: 1,
        gap: -4,
      },
      aeo_recommendations: {
        structuredData: ['Comparison', 'ItemList'],
        entities: ['Slack', 'Teams', 'Asana'],
        citations: ['Industry reports', 'User reviews'],
        answerQuality: {
          directAnswer: 'Compare features and pricing',
          depth: 'comprehensive',
          examples: true,
          visualsRecommended: true,
        },
      },
      status: 'draft',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const mockOrganization = {
      id: 'org-1',
      name: 'Acme Corp',
      domain: 'acme.com',
    };

    const mockSavedGeneration = {
      id: 'generation-1',
      content_brief_id: 'brief-1',
      organization_id: 'org-1',
      model: 'claude-sonnet-4-5',
      prompt: {
        targetQuery: mockBrief.target_query,
        wordCount: { min: 1500, max: 2500 },
        format: 'comparison',
        keyTopics: mockBrief.key_topics,
      },
      content_draft: mockClaudeResponse.content,
      word_count: 15,
      aeo_readiness_estimate: {
        visibility: 75,
        contentReadiness: 70,
        dataQuality: 60,
        aiOptimization: 80,
        overall: 72,
        confidence: 'medium',
      },
      tokens_used: 2500,
      cost_usd: '0.015',
      generation_time_ms: 3500,
      status: 'draft',
      retry_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    it('should successfully generate content using Claude', async () => {
      // Mock database responses
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'content_briefs') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockBrief, error: null }),
            update: jest.fn().mockReturnThis(),
          };
        }
        if (table === 'organizations') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockOrganization, error: null }),
          };
        }
        if (table === 'content_generations') {
          return {
            insert: jest.fn().mockReturnThis(),
            select: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockSavedGeneration, error: null }),
          };
        }
        return {};
      });

      const input: GenerateContentInput = {
        briefId: 'brief-1',
        organizationId: 'org-1',
        model: 'claude-sonnet-4-5',
      };

      const generation = await generateContent(input);

      expect(generation).toBeDefined();
      expect(generation.contentDraft).toBe(mockClaudeResponse.content);
      expect(generation.model).toBe('claude-sonnet-4-5');
      expect(generation.tokensUsed).toBe(2500);
      expect(claudeClient.generateContentDraft).toHaveBeenCalledTimes(1);
      expect(gpt4Client.generateContentDraft).not.toHaveBeenCalled();
    });

    it('should fallback to GPT-4 when Claude fails with retryable error', async () => {
      // Mock Claude failure
      (claudeClient.generateContentDraft as jest.Mock).mockRejectedValueOnce({
        code: 'rate_limit_error',
        message: 'Rate limit exceeded',
        retryable: true,
      });

      // Mock database responses
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'content_briefs') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockBrief, error: null }),
            update: jest.fn().mockReturnThis(),
          };
        }
        if (table === 'organizations') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockOrganization, error: null }),
          };
        }
        if (table === 'content_generations') {
          return {
            insert: jest.fn().mockReturnThis(),
            select: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({
              data: { ...mockSavedGeneration, model: 'gpt-4-turbo', retry_count: 1 },
              error: null,
            }),
          };
        }
        return {};
      });

      const input: GenerateContentInput = {
        briefId: 'brief-1',
        organizationId: 'org-1',
        model: 'claude-sonnet-4-5',
      };

      const generation = await generateContent(input);

      expect(generation).toBeDefined();
      expect(generation.model).toBe('gpt-4-turbo'); // Fallback model
      expect(claudeClient.generateContentDraft).toHaveBeenCalledTimes(1);
      expect(gpt4Client.generateContentDraft).toHaveBeenCalledTimes(1);
    });

    it('should throw error when both Claude and fallback fail', async () => {
      // Mock both failures
      (claudeClient.generateContentDraft as jest.Mock).mockRejectedValueOnce({
        code: 'rate_limit_error',
        message: 'Rate limit exceeded',
        retryable: true,
      });

      (gpt4Client.generateContentDraft as jest.Mock).mockRejectedValueOnce({
        code: 'api_error',
        message: 'API error',
        retryable: false,
      });

      // Mock database responses
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'content_briefs') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockBrief, error: null }),
          };
        }
        if (table === 'organizations') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockOrganization, error: null }),
          };
        }
        return {};
      });

      const input: GenerateContentInput = {
        briefId: 'brief-1',
        organizationId: 'org-1',
        model: 'claude-sonnet-4-5',
      };

      await expect(generateContent(input)).rejects.toThrow();
    });

    it('should include custom instructions in prompt', async () => {
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'content_briefs') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockBrief, error: null }),
            update: jest.fn().mockReturnThis(),
          };
        }
        if (table === 'organizations') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockOrganization, error: null }),
          };
        }
        if (table === 'content_generations') {
          return {
            insert: jest.fn().mockReturnThis(),
            select: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockSavedGeneration, error: null }),
          };
        }
        return {};
      });

      const customInstructions = 'Focus on security features and compliance';

      const input: GenerateContentInput = {
        briefId: 'brief-1',
        organizationId: 'org-1',
        model: 'claude-sonnet-4-5',
        customInstructions,
      };

      await generateContent(input);

      // Verify custom instructions were included in the call
      const callArgs = (claudeClient.generateContentDraft as jest.Mock).mock.calls[0][0];
      expect(callArgs.prompt.targetQuery).toContain(customInstructions);
    });

    it('should calculate AEO readiness estimate', async () => {
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'content_briefs') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockBrief, error: null }),
            update: jest.fn().mockReturnThis(),
          };
        }
        if (table === 'organizations') {
          return {
            select: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockOrganization, error: null }),
          };
        }
        if (table === 'content_generations') {
          return {
            insert: jest.fn().mockReturnThis(),
            select: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: mockSavedGeneration, error: null }),
          };
        }
        return {};
      });

      const input: GenerateContentInput = {
        briefId: 'brief-1',
        organizationId: 'org-1',
      };

      const generation = await generateContent(input);

      expect(generation.aeoReadinessEstimate).toBeDefined();
      expect(generation.aeoReadinessEstimate?.visibility).toBeGreaterThanOrEqual(0);
      expect(generation.aeoReadinessEstimate?.visibility).toBeLessThanOrEqual(100);
      expect(generation.aeoReadinessEstimate?.overall).toBeGreaterThanOrEqual(0);
      expect(generation.aeoReadinessEstimate?.overall).toBeLessThanOrEqual(100);
    });
  });

  describe('updateContentGeneration', () => {
    it('should update content draft and recalculate word count', async () => {
      const updatedContent = 'Updated content with more words to test word count calculation';

      const mockUpdated = {
        id: 'generation-1',
        content_brief_id: 'brief-1',
        organization_id: 'org-1',
        model: 'claude-sonnet-4-5',
        content_draft: updatedContent,
        word_count: 10,
        status: 'draft',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      mockSupabase.from.mockReturnValue({
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: mockUpdated, error: null }),
      });

      const updated = await updateContentGeneration('generation-1', 'org-1', {
        contentDraft: updatedContent,
      });

      expect(updated).toBeDefined();
      expect(updated.contentDraft).toBe(updatedContent);
      expect(updated.wordCount).toBeGreaterThan(0);
    });

    it('should update status', async () => {
      const mockUpdated = {
        id: 'generation-1',
        content_brief_id: 'brief-1',
        organization_id: 'org-1',
        model: 'claude-sonnet-4-5',
        content_draft: 'Test content',
        status: 'approved',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      mockSupabase.from.mockReturnValue({
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: mockUpdated, error: null }),
      });

      const updated = await updateContentGeneration('generation-1', 'org-1', {
        status: 'approved',
      });

      expect(updated.status).toBe('approved');
    });
  });

  describe('getContentGeneration', () => {
    it('should retrieve single generation by ID', async () => {
      const mockGeneration = {
        id: 'generation-1',
        content_brief_id: 'brief-1',
        organization_id: 'org-1',
        model: 'claude-sonnet-4-5',
        content_draft: 'Test content',
        word_count: 50,
        tokens_used: 2000,
        cost_usd: '0.01',
        status: 'draft',
        retry_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: mockGeneration, error: null }),
      });

      const generation = await getContentGeneration('generation-1', 'org-1');

      expect(generation).toBeDefined();
      expect(generation.id).toBe('generation-1');
    });

    it('should throw error when generation not found', async () => {
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: null, error: { message: 'Not found' } }),
      });

      await expect(getContentGeneration('invalid-id', 'org-1')).rejects.toThrow();
    });
  });

  describe('getContentGenerationsForBrief', () => {
    it('should retrieve all generations for a brief', async () => {
      const mockGenerations = [
        {
          id: 'generation-1',
          content_brief_id: 'brief-1',
          organization_id: 'org-1',
          model: 'claude-sonnet-4-5',
          content_draft: 'First draft',
          word_count: 50,
          tokens_used: 2000,
          cost_usd: '0.01',
          status: 'draft',
          retry_count: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: 'generation-2',
          content_brief_id: 'brief-1',
          organization_id: 'org-1',
          model: 'gpt-4-turbo',
          content_draft: 'Second draft',
          word_count: 55,
          tokens_used: 2100,
          cost_usd: '0.012',
          status: 'reviewed',
          retry_count: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ];

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: mockGenerations, error: null }),
      });

      const generations = await getContentGenerationsForBrief('brief-1', 'org-1');

      expect(generations).toBeDefined();
      expect(generations.length).toBe(2);
      expect(generations[0].id).toBe('generation-1');
      expect(generations[1].id).toBe('generation-2');
    });

    it('should return empty array when no generations exist', async () => {
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: [], error: null }),
      });

      const generations = await getContentGenerationsForBrief('brief-1', 'org-1');

      expect(generations).toEqual([]);
    });
  });
});
