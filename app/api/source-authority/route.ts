/**
 * Source Authority API Routes
 * Phase 8: Source Intelligence - Week 1
 *
 * POST /api/source-authority/analyze - Analyze authority distribution
 * POST /api/source-authority/update - Update authority data from Moz
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  analyzeCitationAuthority,
  calculateAuthorityScore,
  compareCompetitiveAuthority,
} from '@/lib/services/source-authority-analysis-service';
import { updateAllCitationSourcesAuthority } from '@/lib/services/citation-source-service';

// =====================================================
// POST /api/source-authority/analyze
// Analyze citation source authority distribution
// =====================================================

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { organizationId, action, competitorOrganizationIds, organizationDomain, competitorDomains } = body;

    // Validate required fields
    if (!organizationId) {
      return NextResponse.json({ error: 'Missing required field: organizationId' }, { status: 400 });
    }

    // Handle different actions
    if (action === 'analyze') {
      // Analyze authority distribution
      const analysis = await analyzeCitationAuthority(organizationId);
      const authorityScore = calculateAuthorityScore(analysis);

      return NextResponse.json(
        {
          analysis,
          authorityScore,
        },
        { status: 200 }
      );
    } else if (action === 'compare') {
      // Competitive comparison
      if (!competitorOrganizationIds || !organizationDomain || !competitorDomains) {
        return NextResponse.json(
          {
            error: 'Missing required fields: competitorOrganizationIds, organizationDomain, competitorDomains',
          },
          { status: 400 }
        );
      }

      const comparison = await compareCompetitiveAuthority(
        organizationId,
        organizationDomain,
        competitorOrganizationIds,
        competitorDomains
      );

      return NextResponse.json({ comparison }, { status: 200 });
    } else if (action === 'update') {
      // Update authority data from Moz
      const { forceUpdate } = body;

      await updateAllCitationSourcesAuthority(organizationId, forceUpdate ?? false);

      // Return updated analysis
      const analysis = await analyzeCitationAuthority(organizationId);
      const authorityScore = calculateAuthorityScore(analysis);

      return NextResponse.json(
        {
          analysis,
          authorityScore,
          message: 'Authority data updated successfully',
        },
        { status: 200 }
      );
    } else {
      return NextResponse.json(
        {
          error: 'Invalid action. Must be "analyze", "compare", or "update"',
        },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('[Source Authority API] Error:', error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
