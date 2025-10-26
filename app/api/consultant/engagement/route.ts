/**
 * Client Engagement API
 * Feature 9: Consultant Dashboard & Tools
 *
 * POST /api/consultant/engagement
 * Updates client engagement status
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { updateClientEngagement } from '@/lib/services/consultant-dashboard-service';
import type { EngagementUpdateInput } from '@/types/consultant-dashboard';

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
    const { organization_id, status, service_tier, primary_contact_name, primary_contact_email, notes } = body;

    if (!organization_id) {
      return NextResponse.json(
        { success: false, error: 'Missing required field: organization_id', code: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    const input: EngagementUpdateInput = {
      organizationId: organization_id,
      consultantId: user.id,
      status,
      serviceTier: service_tier,
      primaryContactName: primary_contact_name,
      primaryContactEmail: primary_contact_email,
      notes,
    };

    const result = await updateClientEngagement(input);

    return NextResponse.json(
      {
        success: true,
        data: result,
        meta: { requestId, timestamp: new Date().toISOString() },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Engagement update error:', error);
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
