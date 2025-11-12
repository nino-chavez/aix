/**
 * Library Version Restore API
 * POST - Restore a previous version
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { restoreLibraryItemVersion } from '@/lib/services/library-versioning-service';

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
    const { versionId, restoredBy } = body;

    if (!versionId || !restoredBy) {
      return NextResponse.json(
        { success: false, error: 'Missing required parameters: versionId, restoredBy' },
        { status: 400 }
      );
    }

    // Verify the user is authorized to restore this version
    // (The RLS policies will handle this, but we can add an extra check)
    if (restoredBy !== user.id) {
      return NextResponse.json(
        { success: false, error: 'User ID mismatch' },
        { status: 403 }
      );
    }

    // Restore the version
    const result = await restoreLibraryItemVersion(versionId, restoredBy);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to restore version' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      newVersionId: result.newVersionId,
    });
  } catch (error) {
    console.error('Error in POST /api/library/versions/restore:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
