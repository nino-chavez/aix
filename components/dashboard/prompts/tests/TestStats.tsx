/**
 * Test Stats Component
 * Loads test statistics and metrics
 */

import { getTestVariants, getVariantStats } from '@/app/actions/prompt-tests';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity } from 'lucide-react';

interface TestStatsProps {
  testId: string;
  sampleSize: number;
}

export async function TestStats({ testId, sampleSize }: TestStatsProps) {
  const [variantsResult, statsResult] = await Promise.all([
    getTestVariants(testId),
    getVariantStats(testId),
  ]);

  const variants = variantsResult.success && variantsResult.data ? variantsResult.data : [];
  const stats = statsResult.success && statsResult.data ? statsResult.data : [];

  // Calculate totals
  const totalRuns = stats.reduce((sum, s) => sum + s.total_runs, 0);
  const avgCitationCount =
    stats.reduce((sum, s) => sum + (s.avg_citation_count || 0), 0) / (stats.length || 1);
  const avgQualityScore =
    stats.reduce((sum, s) => sum + (s.avg_quality_score || 0), 0) / (stats.length || 1);

  return (
    <div className="grid gap-4 md:grid-cols-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground">Total Runs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-muted-foreground" />
            <span className="text-2xl font-bold">{totalRuns}</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">Target: {sampleSize * variants.length}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground">Variants</CardTitle>
        </CardHeader>
        <CardContent>
          <span className="text-2xl font-bold">{variants.length}</span>
          <p className="text-xs text-muted-foreground mt-1">
            {variants.filter((v) => v.is_control).length} control
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground">Avg Citations</CardTitle>
        </CardHeader>
        <CardContent>
          <span className="text-2xl font-bold">{avgCitationCount.toFixed(1)}</span>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground">Avg Quality</CardTitle>
        </CardHeader>
        <CardContent>
          <span className="text-2xl font-bold">{avgQualityScore.toFixed(1)}</span>
        </CardContent>
      </Card>
    </div>
  );
}

