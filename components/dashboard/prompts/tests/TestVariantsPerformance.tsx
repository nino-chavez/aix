/**
 * Test Variants Performance Component
 * Loads variant performance data
 */

import { getTestVariants, getVariantStats } from '@/app/actions/prompt-tests';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface TestVariantsPerformanceProps {
  testId: string;
  sampleSize: number;
}

export async function TestVariantsPerformance({
  testId,
  sampleSize,
}: TestVariantsPerformanceProps) {
  const [variantsResult, statsResult] = await Promise.all([
    getTestVariants(testId),
    getVariantStats(testId),
  ]);

  const variants = variantsResult.success && variantsResult.data ? variantsResult.data : [];
  const stats = statsResult.success && statsResult.data ? statsResult.data : [];

  return (
    <>
      {/* Variant Performance */}
      <Card>
        <CardHeader>
          <CardTitle>Variant Performance</CardTitle>
          <CardDescription>Compare performance across all test variants</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.map((stat) => {
              const progressPct = (stat.total_runs / sampleSize) * 100;

              return (
                <div key={stat.variant_id} className="rounded-lg border p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold">{stat.variant_name}</h4>
                      {stat.is_control && (
                        <Badge variant="outline" className="text-xs">
                          Control
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {stat.total_runs} / {sampleSize} runs
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-3">
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${Math.min(progressPct, 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Citations</div>
                      <div className="font-semibold">
                        {stat.avg_citation_count?.toFixed(2) || '0.00'}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Position</div>
                      <div className="font-semibold">
                        {stat.avg_citation_position?.toFixed(2) || '0.00'}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Quality</div>
                      <div className="font-semibold">
                        {stat.avg_quality_score?.toFixed(2) || '0.00'}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Success Rate</div>
                      <div className="font-semibold">
                        {((stat.success_rate || 0) * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Avg Cost</div>
                      <div className="font-semibold">
                        ${stat.avg_cost?.toFixed(4) || '0.0000'}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Variants List */}
      <Card>
        <CardHeader>
          <CardTitle>Test Variants</CardTitle>
          <CardDescription>Prompt variations being tested</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {variants.map((variant) => (
              <div key={variant.id} className="rounded-lg border p-4">
                <div className="flex items-center gap-2 mb-2">
                  <h4 className="font-semibold">{variant.variant_name}</h4>
                  {variant.is_control && (
                    <Badge variant="outline" className="text-xs">
                      Control
                    </Badge>
                  )}
                </div>
                <p className="text-sm font-mono bg-muted/50 p-2 rounded">{variant.prompt_text}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </>
  );
}

