import { NextResponse } from 'next/server';

/**
 * Test endpoint for scheduled reports cron
 *
 * This endpoint allows manual testing of the cron job locally.
 * In production, use the main /api/cron/reports endpoint with CRON_SECRET.
 *
 * Usage:
 * curl http://localhost:3000/api/cron/reports/test
 */
export async function GET(request: Request) {
  try {
    // In development, allow testing without CRON_SECRET
    if (process.env.NODE_ENV !== 'development') {
      return NextResponse.json(
        { error: 'This endpoint is only available in development' },
        { status: 403 }
      );
    }

    // Forward to the actual cron endpoint with fake authorization
    const cronUrl = new URL('/api/cron/reports', request.url);
    const cronSecret = process.env.CRON_SECRET || 'test-secret';

    const response = await fetch(cronUrl.toString(), {
      headers: {
        'Authorization': `Bearer ${cronSecret}`,
      },
    });

    const data = await response.json();

    return NextResponse.json({
      ...data,
      testMode: true,
      message: 'Test execution completed. In production, this will run automatically every hour.',
    });

  } catch (error) {
    console.error('Test endpoint error:', error);
    return NextResponse.json(
      {
        error: 'Test execution failed',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;
