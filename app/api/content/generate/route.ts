/**
 * Content Generation API Route
 * Phase 5, Week 13-14: Content Generation Integration
 *
 * POST /api/content/generate - Generate content from brief using Claude/GPT-4
 */

import { NextRequest, NextResponse } from 'next/server';
import { generateContent } from '@/lib/services/content-generation-service';
import type { GenerateContentInput } from '@/types/content-generation';
import { validateGenerateContentInput } from '@/types/content-generation';

/**
 * POST /api/content/generate
 * Generate content from a brief
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as GenerateContentInput;

    // Validate input
    const validation = validateGenerateContentInput(body);
    if (!validation.valid) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.errors },
        { status: 400 }
      );
    }

    // Generate content
    const generation = await generateContent(body);

    return NextResponse.json({
      success: true,
      generation,
    });
  } catch (error) {
    console.error('Failed to generate content:', error);

    // Handle specific error types
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const isRateLimit = errorMessage.includes('rate_limit');
    const status = isRateLimit ? 429 : 500;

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
