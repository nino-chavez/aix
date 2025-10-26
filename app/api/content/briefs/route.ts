/**
 * Content Briefs API Route
 * Phase 5, Week 13-14: Content Generation Integration
 *
 * POST /api/content/briefs - Generate content briefs from competitive benchmark
 * GET /api/content/briefs - Get all content briefs for organization
 */

import { NextRequest, NextResponse } from 'next/server';
import { generateContentBriefs, getContentBriefs } from '@/lib/services/content-brief-service';
import type { GenerateContentBriefsInput } from '@/types/content-brief';

/**
 * POST /api/content/briefs
 * Generate content briefs from competitive benchmark
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as GenerateContentBriefsInput;

    // Validate input
    const validation = validateGenerateContentBriefsInput(body);
    if (!validation.valid) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.errors },
        { status: 400 }
      );
    }

    // Generate briefs
    const briefs = await generateContentBriefs(body);

    return NextResponse.json({
      success: true,
      briefs,
      count: briefs.length,
    });
  } catch (error) {
    console.error('Failed to generate content briefs:', error);
    return NextResponse.json(
      {
        error: 'Failed to generate content briefs',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/content/briefs?organizationId=xxx
 * Get all content briefs for organization
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get('organizationId');

    if (!organizationId) {
      return NextResponse.json(
        { error: 'organizationId query parameter is required' },
        { status: 400 }
      );
    }

    const briefs = await getContentBriefs(organizationId);

    return NextResponse.json({
      success: true,
      briefs,
      count: briefs.length,
    });
  } catch (error) {
    console.error('Failed to fetch content briefs:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch content briefs',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * Validation helper
 */
function validateGenerateContentBriefsInput(
  input: GenerateContentBriefsInput
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!input.competitiveBenchmarkId) {
    errors.push('competitiveBenchmarkId is required');
  }

  if (!input.organizationId) {
    errors.push('organizationId is required');
  }

  if (input.maxBriefs && (input.maxBriefs < 1 || input.maxBriefs > 50)) {
    errors.push('maxBriefs must be between 1 and 50');
  }

  if (input.minPriorityScore && (input.minPriorityScore < 0 || input.minPriorityScore > 100)) {
    errors.push('minPriorityScore must be between 0 and 100');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
