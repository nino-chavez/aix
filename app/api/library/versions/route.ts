/**
 * Library Versions API
 * GET - Retrieve version history for a library item
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getLibraryItemVersionHistory } from '@/lib/services/library-versioning-service';

export async function GET(request: NextRequest) {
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

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const itemType = searchParams.get('itemType') as 'query_set' | 'prompt_template' | null;
    const itemId = searchParams.get('itemId');
    const limit = searchParams.get('limit');

    if (!itemType || !itemId) {
      return NextResponse.json(
        { success: false, error: 'Missing required parameters: itemType, itemId' },
        { status: 400 }
      );
    }

    // Validate itemType
    if (itemType !== 'query_set' && itemType !== 'prompt_template') {
      return NextResponse.json(
        { success: false, error: 'Invalid itemType. Must be query_set or prompt_template' },
        { status: 400 }
      );
    }

    // Get version history
    const result = await getLibraryItemVersionHistory({
      itemType,
      itemId,
      limit: limit ? parseInt(limit) : undefined,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to fetch version history' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      versions: result.data || [],
    });
  } catch (error) {
    console.error('Error in GET /api/library/versions:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
