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
    // SECURITY: Authenticate user and get organization context
    const { getUserOrgContext } = await import('@/lib/auth/get-user-org');
    const { orgId, role } = await getUserOrgContext();

    // SECURITY: Require editor or admin role
    if (role !== 'admin' && role !== 'editor') {
      return NextResponse.json(
        { error: 'Insufficient permissions. This operation requires editor or admin role.' },
        { status: 403 }
      );
    }

    const body = (await request.json()) as GenerateContentBriefsInput;

    // SECURITY: Override organizationId with authenticated user's org
    // This prevents users from generating briefs for other organizations
    const validatedInput: GenerateContentBriefsInput = {
      ...body,
      organizationId: orgId,  // Use authenticated org, ignore request body
    };

    // Validate other input fields
    const validation = validateGenerateContentBriefsInput(validatedInput);
    if (!validation.valid) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.errors },
        { status: 400 }
      );
    }

    // Generate briefs with validated input
    const briefs = await generateContentBriefs(validatedInput);

    return NextResponse.json({
      success: true,
      briefs,
      count: briefs.length,
    });
  } catch (error) {
    console.error('Failed to generate content briefs:', error);

    // Handle authentication errors
    if (error instanceof Error && error.message.includes('Authentication required')) {
      return NextResponse.json(
        { error: 'Unauthorized. Please sign in to access this resource.' },
        { status: 401 }
      );
    }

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
 * GET /api/content/briefs
 * Get all content briefs for organization (uses authenticated user's org)
 */
export async function GET() {
  try {
    const { getUserOrgContext } = await import('@/lib/auth/get-user-org');
    const { orgId } = await getUserOrgContext();

    const briefs = await getContentBriefs(orgId);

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
