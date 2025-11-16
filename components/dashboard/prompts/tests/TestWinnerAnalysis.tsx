/**
 * Test Winner Analysis Component
 * Loads winner analysis data
 */

import { getTestWinnerAnalysis } from '@/app/actions/prompt-tests';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trophy, TrendingUp, TrendingDown } from 'lucide-react';

interface TestWinnerAnalysisProps {
  testId: string;
}

export async function TestWinnerAnalysis({ testId }: TestWinnerAnalysisProps) {
  const winnerResult = await getTestWinnerAnalysis(testId);
  const winner = winnerResult.success ? winnerResult.data : null;

  if (!winner) {
    return null;
  }

  return (
    <Card className="border-green-200 bg-green-50/50">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-yellow-600" />
          <CardTitle>Winner Detected</CardTitle>
        </div>
        <CardDescription>{winner.analysis.summary}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <div className="text-sm font-medium text-muted-foreground mb-1">Winning Variant</div>
            <div className="font-semibold">{winner.winning_variant_name}</div>
          </div>
          <div>
            <div className="text-sm font-medium text-muted-foreground mb-1">Improvement</div>
            <div className="flex items-center gap-2">
              {winner.improvement_pct > 0 ? (
                <TrendingUp className="h-4 w-4 text-green-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-600" />
              )}
              <span className="font-semibold">
                {Math.abs(winner.improvement_pct).toFixed(1)}%
              </span>
            </div>
          </div>
          <div>
            <div className="text-sm font-medium text-muted-foreground mb-1">Confidence</div>
            <div>
              <Badge
                variant={winner.is_statistically_significant ? 'default' : 'secondary'}
              >
                {winner.is_statistically_significant ? 'Significant' : 'Not Significant'}
              </Badge>
            </div>
          </div>
        </div>
        <div className="bg-white p-3 rounded-lg border">
          <div className="text-sm font-semibold mb-1">Recommendation:</div>
          <p className="text-sm text-muted-foreground">{winner.analysis.recommendation}</p>
        </div>
      </CardContent>
    </Card>
  );
}

