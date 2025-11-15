/**
 * Library Share Delete API
 * DELETE - Delete a share link
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { deleteShareLink } from '@/lib/services/library-sharing-service';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id: linkId } = await params;

    if (!linkId) {
      return NextResponse.json(
        { success: false, error: 'Missing required parameter: id' },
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
        { success: false, error: 'Unauthorized to delete this share link' },
        { status: 403 }
      );
    }

    // Delete the share link
    const result = await deleteShareLink(linkId);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to delete share link' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error('Error in DELETE /api/library/shares/[id]:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
