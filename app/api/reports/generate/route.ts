/**
 * Report Generation API Route
 * Phase 6: White-Label Reporting
 *
 * POST /api/reports/generate - Generate PDF report for an AEO assessment
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  generateAssessmentReport,
  generateGroupReport,
} from '@/lib/services/report-generation-service';
import type { ReportCustomizationOptions } from '@/types/report';

/**
 * POST /api/reports/generate
 * Generate and download PDF report
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      organizationId,
      organizationDomain,
      competitorDomains,
      dateRangeDays,
      customization,
      groupId,
      competitorGroupIds,
    }: {
      organizationId: string;
      organizationDomain?: string;
      competitorDomains?: string[];
      dateRangeDays?: number;
      customization?: ReportCustomizationOptions;
      groupId?: string;
      competitorGroupIds?: string[];
    } = body;

    // Validate required fields
    if (!organizationId) {
      return NextResponse.json(
        { error: 'organizationId is required' },
        { status: 400 }
      );
    }

    let pdfBuffer: Buffer;
    let filename: string;

    // Generate group-level report if groupId is provided
    if (groupId) {
      pdfBuffer = await generateGroupReport({
        organizationId,
        groupId,
        competitorGroupIds,
        dateRangeDays,
        customization,
      });

      const groupName = customization?.clientName || 'brand-group';
      filename = `group-report-${groupName.replace(/\s+/g, '-').toLowerCase()}.pdf`;
    } else {
      // Generate standard organization-level report
      if (!organizationDomain) {
        return NextResponse.json(
          { error: 'organizationDomain is required when groupId is not provided' },
          { status: 400 }
        );
      }

      if (!competitorDomains || competitorDomains.length === 0) {
        return NextResponse.json(
          { error: 'At least one competitor domain is required' },
          { status: 400 }
        );
      }

      pdfBuffer = await generateAssessmentReport({
        organizationId,
        organizationDomain,
        competitorDomains,
        dateRangeDays,
        customization,
      });

      const clientName = customization?.clientName || organizationDomain;
      filename = `aeo-assessment-${clientName.replace(/\s+/g, '-').toLowerCase()}.pdf`;
    }

    // Return PDF as download (convert Buffer to Uint8Array for NextResponse)
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': pdfBuffer.length.toString(),
        'Cache-Control': 'no-cache',
      },
    });
  } catch (error) {
    console.error('Failed to generate report:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const isInsufficientData = errorMessage.includes('Minimum') || errorMessage.includes('queries');
    const isNotFound = errorMessage.includes('not found') || errorMessage.includes('Not found');

    let status = 500;
    if (isInsufficientData) status = 400;
    if (isNotFound) status = 404;

    return NextResponse.json(
      {
        error: 'Failed to generate report',
        message: errorMessage,
      },
      { status }
    );
  }
}
