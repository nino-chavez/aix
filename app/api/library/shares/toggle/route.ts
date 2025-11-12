/**
 * Library Share Toggle API
 * POST - Toggle a share link's active status
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { updateShareLink } from '@/lib/services/library-sharing-service';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // Parse request body
    const body = await request.json();
    const { linkId, isActive } = body;

    if (!linkId || typeof isActive !== 'boolean') {
      return NextResponse.json(
        { success: false, error: 'Missing required parameters: linkId, isActive' },
        { status: 400 }
      );
    }

    // Verify user has access to this share link
    const { data: shareLink, error: fetchError } = await supabase
      .from('library_share_links')
      .select('id, organization_id')
      .eq('id', linkId)
      .single();

    if (fetchError || !shareLink) {
      return NextResponse.json(
        { success: false, error: 'Share link not found' },
        { status: 404 }
      );
    }

    // Verify user belongs to the organization
    const { data: userOrg } = await supabase
      .from('user_organizations')
      .select('organization_id')
      .eq('user_id', user.id)
      .eq('organization_id', shareLink.organization_id)
      .single();

    if (!userOrg) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized to modify this share link' },
        { status: 403 }
      );
    }

    // Update the share link
    const result = await updateShareLink(linkId, { isActive });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to update share link' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error('Error in POST /api/library/shares/toggle:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
