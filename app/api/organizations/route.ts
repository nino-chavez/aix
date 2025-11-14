import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { checkRateLimit, formatRateLimitError } from '@/lib/database/rate-limit';

/**
 * POST /api/organizations
 * Create new organization and add creator as admin
 */
export async function POST(request: Request) {
  try {
    // Extract Bearer token from Authorization header if present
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

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    console.log('Auth check:', { user: user?.id, authError, hasToken: !!token });

    if (authError || !user) {
      console.error('Auth failed:', authError);
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check rate limit BEFORE parsing request body
    // Extract IP and user agent for tracking
    const ipAddress = request.headers.get('x-forwarded-for')?.split(',')[0] ||
                      request.headers.get('x-real-ip') ||
                      'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    try {
      const rateLimitResult = await checkRateLimit(
        user.id,
        'org_creation',
        ipAddress,
        userAgent
      );

      if (!rateLimitResult.allowed) {
        const errorMessage = formatRateLimitError(rateLimitResult, 'org_creation');
        console.warn('Rate limit exceeded:', {
          userId: user.id,
          action: 'org_creation',
          hourlyCount: rateLimitResult.currentHourlyCount,
          dailyCount: rateLimitResult.currentDailyCount,
          retryAfter: rateLimitResult.retryAfterSeconds,
        });

        return NextResponse.json(
          {
            error: errorMessage,
            retryAfter: rateLimitResult.retryAfterSeconds,
            currentHourlyCount: rateLimitResult.currentHourlyCount,
            currentDailyCount: rateLimitResult.currentDailyCount,
          },
          {
            status: 429,
            headers: {
              'Retry-After': rateLimitResult.retryAfterSeconds.toString(),
              'X-RateLimit-Limit-Hourly': '3',
              'X-RateLimit-Limit-Daily': '10',
              'X-RateLimit-Remaining-Hourly': Math.max(0, 3 - rateLimitResult.currentHourlyCount).toString(),
              'X-RateLimit-Remaining-Daily': Math.max(0, 10 - rateLimitResult.currentDailyCount).toString(),
            }
          }
        );
      }

      console.log('Rate limit check passed:', {
        userId: user.id,
        hourlyCount: rateLimitResult.currentHourlyCount,
        dailyCount: rateLimitResult.currentDailyCount,
      });
    } catch (rateLimitError) {
      console.error('Rate limit check error:', rateLimitError);
      // On rate limit check error, log but continue (fail open)
      // This prevents rate limit system issues from blocking all org creation
    }

    // Parse request body
    const body = await request.json();
    const { name, slug, your_domain } = body;

    // Validate required fields
    if (!name || !slug) {
      return NextResponse.json(
        { error: 'Name and slug are required' },
        { status: 400 }
      );
    }

    // Validate slug format (alphanumeric and hyphens only)
    if (!/^[a-z0-9-]+$/.test(slug)) {
      return NextResponse.json(
        { error: 'Slug must contain only lowercase letters, numbers, and hyphens' },
        { status: 400 }
      );
    }

    // Create organization using service role to bypass RLS
    // We need to use service role because the JWT in the header doesn't automatically
    // translate to auth.uid() in the RLS context when using anon key + Bearer token
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!serviceRoleKey) {
      console.error('SUPABASE_SERVICE_ROLE_KEY is not configured');
      return NextResponse.json(
        { error: 'Server configuration error. Please contact support.' },
        { status: 500 }
      );
    }

    const supabaseAdmin = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceRoleKey,
      {
        cookies: {
          getAll() {
            return [];
          },
          setAll() {},
        },
      }
    );

    const { data: org, error: orgError } = await supabaseAdmin
      .from('organizations')
      .insert({
        name,
        slug,
        your_domain: your_domain || null,
      })
      .select()
      .single();

    if (orgError) {
      // Check for duplicate slug
      if (orgError.code === '23505') {
        return NextResponse.json(
          { error: 'An organization with this name already exists' },
          { status: 409 }
        );
      }

      console.error('Create organization error:', orgError);
      return NextResponse.json(
        { error: 'Failed to create organization' },
        { status: 500 }
      );
    }

    // Add creator as admin
    const { error: memberError } = await supabaseAdmin
      .from('organization_members')
      .insert({
        org_id: org.id,
        user_id: user.id,
        role: 'admin',
        invited_by: null, // Creator doesn't have inviter
      });

    if (memberError) {
      console.error('Add member error:', memberError);

      // Rollback organization creation
      await supabaseAdmin.from('organizations').delete().eq('id', org.id);

      return NextResponse.json(
        { error: 'Failed to add user to organization' },
        { status: 500 }
      );
    }

    // Update user profile with default org
    await supabaseAdmin
      .from('user_profiles')
      .update({ default_org_id: org.id })
      .eq('id', user.id);

    return NextResponse.json(
      {
        success: true,
        organization: org,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/organizations
 * Get user's organizations
 */
export async function GET() {
  try {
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
      }
    );

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's organizations
    const { data, error } = await supabase
      .from('organization_members')
      .select(
        `
        org_id,
        role,
        joined_at,
        organizations (
          id,
          name,
          slug,
          your_domain,
          created_at
        )
      `
      )
      .eq('user_id', user.id)
      .order('joined_at', { ascending: true });

    if (error) {
      console.error('Get organizations error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch organizations' },
        { status: 500 }
      );
    }

    const organizations = data.map((membership: any) => ({
      ...(membership.organizations as any),
      role: membership.role,
      joined_at: membership.joined_at,
    }));

    return NextResponse.json({ organizations });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
