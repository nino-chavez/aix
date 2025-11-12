/**
 * Competitive Benchmarks API
 * GET - Retrieve all competitive benchmarks for the organization
 */

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';

export async function GET() {
  try {
    const supabase = await createClient();

    // Check authentication and get org context
    const { orgId } = await getUserOrgContext();

    // Fetch all benchmarks for the organization
    const { data: benchmarks, error } = await supabase
      .from('competitive_benchmarks')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching benchmarks:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to fetch benchmarks' },
        { status: 500 }
      );
    }

    return NextResponse.json(benchmarks || []);
  } catch (error) {
    console.error('Error in GET /api/benchmarks:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
