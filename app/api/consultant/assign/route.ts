/**
 * Consultant Assignment API
 * Feature 9: Consultant Dashboard & Tools
 *
 * POST /api/consultant/assign
 * Assigns consultant to organization
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { assignConsultantToOrganization } from '@/lib/services/consultant-dashboard-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { organization_id, consultant_id } = body;

    if (!organization_id || !consultant_id) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: organization_id, consultant_id', code: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    // Verify user has access to organization (admin only)
    const { data: orgAccess } = await supabase
      .from('team_members')
      .select('role')
      .eq('organization_id', organization_id)
      .eq('user_id', user.id)
      .single();

    if (!orgAccess || !['admin', 'owner'].includes(orgAccess.role)) {
      return NextResponse.json(
        { success: false, error: 'Only admins can assign consultants', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const result = await assignConsultantToOrganization(organization_id, consultant_id);

    return NextResponse.json(
      {
        success: true,
        data: result,
        meta: { requestId, timestamp: new Date().toISOString() },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Consultant assignment error:', error);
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
