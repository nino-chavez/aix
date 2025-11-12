/**
 * Library Shares API
 * GET - Retrieve share links and access logs for a library item
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getShareLinksForItem, getShareAccessLogs } from '@/lib/services/library-sharing-service';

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

    // Get share links
    const shareLinksResult = await getShareLinksForItem(itemType, itemId);

    if (!shareLinksResult.success) {
      return NextResponse.json(
        { success: false, error: shareLinksResult.error || 'Failed to fetch share links' },
        { status: 500 }
      );
    }

    const shareLinks = shareLinksResult.data || [];

    // Get access logs for all share links
    let allAccessLogs: any[] = [];

    if (shareLinks.length > 0) {
      // Get logs for each share link
      const logsPromises = shareLinks.map(async (link) => {
        const logsResult = await getShareAccessLogs(link.id, 50);
        return logsResult.success ? logsResult.data || [] : [];
      });

      const logsArrays = await Promise.all(logsPromises);
      allAccessLogs = logsArrays.flat();

      // Sort by accessed_at descending
      allAccessLogs.sort((a, b) => {
        const dateA = new Date(a.accessed_at).getTime();
        const dateB = new Date(b.accessed_at).getTime();
        return dateB - dateA;
      });
    }

    return NextResponse.json({
      success: true,
      shareLinks,
      accessLogs: allAccessLogs.slice(0, 100), // Limit to 100 most recent
    });
  } catch (error) {
    console.error('Error in GET /api/library/shares:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
