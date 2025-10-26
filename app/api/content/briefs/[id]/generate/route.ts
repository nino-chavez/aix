/**
 * Content Generation from Brief API Route
 * Phase 5, Week 15-16: API Integration
 *
 * POST /api/content/briefs/[id]/generate - Generate content from a specific brief
 */

import { NextRequest, NextResponse } from 'next/server';
import { generateContent } from '@/lib/services/content-generation-service';
import type { LLMModel } from '@/types/content-generation';

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

/**
 * POST /api/content/briefs/[id]/generate
 * Generate content from a specific brief using Claude/GPT-4
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: briefId } = await params;
    const body = await request.json();

    const {
      organizationId,
      model,
      customInstructions,
    }: {
      organizationId?: string;
      model?: LLMModel;
      customInstructions?: string;
    } = body;

    // Validate required fields
    if (!organizationId) {
      return NextResponse.json(
        { error: 'organizationId is required' },
        { status: 400 }
      );
    }

    // Validate model if provided
    if (model) {
      const validModels: LLMModel[] = [
        'claude-sonnet-4-5',
        'claude-sonnet-3-5',
        'gpt-4',
        'gpt-4-turbo',
      ];
      if (!validModels.includes(model)) {
        return NextResponse.json(
          {
            error: 'Invalid model',
            message: `model must be one of: ${validModels.join(', ')}`,
          },
          { status: 400 }
        );
      }
    }

    // Generate content
    const generation = await generateContent({
      briefId,
      organizationId,
      model: model || 'claude-sonnet-4-5', // Default to Claude Sonnet 4.5
      customInstructions,
    });

    return NextResponse.json({
      success: true,
      contentId: generation.id,
      generation: {
        id: generation.id,
        contentBriefId: generation.contentBriefId,
        model: generation.model,
        content: generation.contentDraft,
        wordCount: generation.wordCount,
        aeoReadinessEstimate: generation.aeoReadinessEstimate,
        tokensUsed: generation.tokensUsed,
        costUsd: generation.costUsd,
        generationTimeMs: generation.generationTimeMs,
        status: generation.status,
        createdAt: generation.createdAt.toISOString(),
        updatedAt: generation.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Failed to generate content from brief:', error);

    // Handle specific error types
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const isRateLimit = errorMessage.toLowerCase().includes('rate limit');
    const isBriefNotFound = errorMessage.includes('Failed to fetch content brief');
    const isAPIKeyMissing = errorMessage.toLowerCase().includes('api key');

    let status = 500;
    if (isRateLimit) status = 429;
    if (isBriefNotFound) status = 404;
    if (isAPIKeyMissing) status = 503; // Service unavailable

    return NextResponse.json(
      {
        error: 'Failed to generate content',
        message: errorMessage,
        retryable: isRateLimit,
      },
      { status }
    );
  }
}
