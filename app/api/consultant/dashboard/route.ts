/**
 * Consultant Dashboard API
 * Feature 9: Consultant Dashboard & Tools
 *
 * GET /api/consultant/dashboard
 * Fetches multi-client dashboard for consultant
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { generateConsultantDashboard } from '@/lib/services/consultant-dashboard-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * GET /api/consultant/dashboard?consultant_id=<uuid>
 *
 * Response:
 * {
 *   success: boolean;
 *   data: ConsultantDashboard;
 *   meta: { requestId, timestamp }
 * }
 */
export async function GET(request: NextRequest) {
  const requestId = crypto.randomUUID();

  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized', code: 'AUTH_REQUIRED' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const consultantId = searchParams.get('consultant_id') || user.id;

    // Verify user can access this consultant's dashboard
    if (consultantId !== user.id) {
      // TODO: Add admin check
      return NextResponse.json(
        { success: false, error: 'Cannot access another consultant\'s dashboard', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const dashboard = await generateConsultantDashboard(consultantId);

    return NextResponse.json(
      {
        success: true,
        data: dashboard,
        meta: { requestId, timestamp: new Date().toISOString() },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Consultant dashboard error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
        code: 'INTERNAL_ERROR',
        meta: { requestId, timestamp: new Date().toISOString() },
      },
      { status: 500 }
    );
  }
}
