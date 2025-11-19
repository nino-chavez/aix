/**
 * POST /api/queries/generate
 * Generate enhanced queries using semantic-first approach
 *
 * Feature 3: Week 4-6 Implementation
 * Returns generated queries with taxonomy, source, and metadata
 */

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { generateEnhancedQueries } from '@/lib/services/enhanced-query-generation-service';
import type { QueryGenerationInput } from '@/types/query-generation';

/**
 * POST /api/queries/generate
 * Request Body: {
 *   organization_id: string,
 *   domain: string,
 *   keyphrases: string[],
 *   taxonomy: { funnel: FunnelStage, intent: UserIntent },
 *   target_count?: number,
 *   queries_per_keyphrase?: number,
 *   cross_stage_ratio?: number,
 *   use_template_gap_filling?: boolean
 * }
 */
export async function POST(request: Request) {
  const startTime = Date.now();

  try {
    // 1. Setup Supabase client with auth
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          },
        },
        ...(token && {
          global: {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        }),
      }
    );

    // 2. Authenticate user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      console.error('[Query Generation API] Auth failed:', authError);
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 3. Parse and validate request body
    const body = await request.json();
    const {
      organization_id,
      domain,
      keyphrases,
      taxonomy,
      target_count,
      queries_per_keyphrase,
      cross_stage_ratio,
      use_template_gap_filling,
      collection_id,
      tags,
      variables,
    } = body;

    // Validate required fields
    if (!organization_id) {
      return NextResponse.json(
        {
          error: 'organization_id is required',
          code: 'MISSING_PARAMETER',
        },
        { status: 400 }
      );
    }

    if (!domain) {
      return NextResponse.json(
        {
          error: 'domain is required',
          code: 'MISSING_PARAMETER',
        },
        { status: 400 }
      );
    }

    if (!keyphrases || !Array.isArray(keyphrases) || keyphrases.length === 0) {
      return NextResponse.json(
        {
          error: 'keyphrases must be a non-empty array',
          code: 'INVALID_PARAMETER',
        },
        { status: 400 }
      );
    }

    if (!taxonomy || !taxonomy.funnel || !taxonomy.intent) {
      return NextResponse.json(
        {
          error: 'taxonomy with funnel and intent is required',
          code: 'INVALID_PARAMETER',
        },
        { status: 400 }
      );
    }

    // 4. Verify user has access to organization (RLS check)
    const { data: orgAccess, error: orgError } = await supabase
      .from('team_members')
      .select('organization_id')
      .eq('organization_id', organization_id)
      .eq('user_id', user.id)
      .single();

    if (orgError || !orgAccess) {
      console.warn('[Query Generation API] User lacks access to organization:', {
        userId: user.id,
        organizationId: organization_id,
      });
      return NextResponse.json(
        {
          error: 'You do not have access to this organization',
          code: 'FORBIDDEN',
        },
        { status: 403 }
      );
    }

    // 5. Prepare generation input
    const input: QueryGenerationInput = {
      organizationId: organization_id,
      domain,
      keyphrases,
      taxonomy,
      targetCount: target_count,
      queriesPerKeyphrase: queries_per_keyphrase,
      crossStageRatio: cross_stage_ratio,
      useTemplateGapFilling: use_template_gap_filling,
      collectionId: collection_id,
      tags: tags,
      variables: variables,
    };

    // 6. Generate queries
    console.log('[Query Generation API] Starting generation:', {
      organizationId: organization_id,
      userId: user.id,
      keyphraseCount: keyphrases.length,
      targetCount: target_count || 80,
      taxonomy: `${taxonomy.funnel}/${taxonomy.intent}`,
    });

    const result = await generateEnhancedQueries(input);

    const duration = Date.now() - startTime;

    console.log('[Query Generation API] Success:', {
      organizationId: organization_id,
      userId: user.id,
      totalGenerated: result.metadata.totalGenerated,
      actualCount: result.metadata.actualCount,
      semanticCount: result.metadata.semanticCount,
      templateCount: result.metadata.templateCount,
      duration: `${duration}ms`,
    });

    // 7. Return generated queries
    return NextResponse.json({
      success: true,
      data: result,
      meta: {
        generatedAt: new Date().toISOString(),
        generationTime: `${duration}ms`,
      },
    });
  } catch (error: unknown) {
    console.error('[Query Generation API] Error:', error);

    // Handle specific error types
    if (error instanceof Error) {
      const err = error as Error & { code?: string; details?: Record<string, unknown> };

      if (err.code === 'LLM_ERROR') {
        return NextResponse.json(
          {
            error: 'Failed to generate queries using LLM',
            code: 'LLM_ERROR',
            details: err.details,
            message: 'Semantic query expansion failed. Try again or use template fallback.',
          },
          { status: 500 }
        );
      }

      if (err.code === 'EMBEDDING_ERROR') {
        return NextResponse.json(
          {
            error: 'Failed to generate embeddings for deduplication',
            code: 'EMBEDDING_ERROR',
            details: err.details,
            message: 'Embedding API failed. Queries may contain duplicates.',
          },
          { status: 500 }
        );
      }

      if (err.code === 'TIMEOUT') {
        return NextResponse.json(
          {
            error: 'Query generation timed out',
            code: 'TIMEOUT',
            message: 'Generation took too long. Try reducing target_count or keyphrases.',
          },
          { status: 504 }
        );
      }
    }

    // Generic error response
    return NextResponse.json(
      {
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred during query generation.',
      },
      { status: 500 }
    );
  }
}
