'use client';

/**
 * Brand Group Analytics Component
 * 
 * Displays aggregated metrics, visibility scores, and competitive comparison
 * for a brand group
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import {
  aggregateGroupCitations,
  calculateGroupVisibilityScore,
  getGroupTrends,
  getGroupCompetitiveBenchmark,
} from '@/lib/services/brand-group-aggregation-service';
import type { GroupCitationSummary, GroupMentionTrend, GroupCompetitiveBenchmark } from '@/lib/services/brand-group-aggregation-service';

interface BrandGroupAnalyticsProps {
  groupId: string;
  competitorGroupIds?: string[];
}

export function BrandGroupAnalytics({ groupId, competitorGroupIds = [] }: BrandGroupAnalyticsProps) {
  const [loading, setLoading] = useState(true);
  const [citationSummary, setCitationSummary] = useState<GroupCitationSummary | null>(null);
  const [visibilityScore, setVisibilityScore] = useState<number | null>(null);
  const [trends, setTrends] = useState<GroupMentionTrend[]>([]);
  const [benchmark, setBenchmark] = useState<{
    targetGroup: GroupCompetitiveBenchmark | null;
    competitors: GroupCompetitiveBenchmark[];
  } | null>(null);

  useEffect(() => {
    loadAnalytics();
  }, [groupId, competitorGroupIds]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const [citations, score, trendData, benchmarkData] = await Promise.all([
        aggregateGroupCitations(groupId),
        calculateGroupVisibilityScore(groupId),
        getGroupTrends(groupId, 'day'),
        competitorGroupIds.length > 0
          ? getGroupCompetitiveBenchmark(groupId, competitorGroupIds)
          : Promise.resolve({ targetGroup: null, competitors: [] }),
      ]);

      setCitationSummary(citations);
      setVisibilityScore(score);
      setTrends(trendData);
      setBenchmark(benchmarkData);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Citations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {citationSummary?.total_citations.toLocaleString() || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Citation Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {citationSummary?.citation_rate.toFixed(1) || 0}%
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Visibility Score</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {visibilityScore?.toFixed(1) || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Share of Voice</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {citationSummary?.share_of_voice.toFixed(1) || 0}%
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Platform Coverage */}
      {citationSummary && citationSummary.platform_coverage.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Platform Coverage</CardTitle>
            <CardDescription>
              Which LLMs are citing brands in this group
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {citationSummary.platform_coverage.map((platform) => (
                <Badge key={platform} variant="secondary">
                  {platform}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Trends */}
      {trends.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Trends</CardTitle>
            <CardDescription>
              Mention and citation trends over time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {trends.slice(0, 10).map((trend) => (
                <div key={trend.period} className="flex items-center justify-between p-2 border rounded">
                  <span className="text-sm text-muted-foreground">
                    {new Date(trend.period).toLocaleDateString()}
                  </span>
                  <div className="flex gap-4">
                    <span className="text-sm">
                      Mentions: <strong>{trend.mention_count}</strong>
                    </span>
                    <span className="text-sm">
                      Citations: <strong>{trend.citation_count}</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Competitive Benchmark */}
      {benchmark && benchmark.competitors.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Competitive Benchmark</CardTitle>
            <CardDescription>
              Comparison with other brand groups
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {benchmark.targetGroup && (
                <div className="p-4 border rounded-lg bg-muted">
                  <h4 className="font-semibold mb-2">{benchmark.targetGroup.group_name}</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Citations</div>
                      <div className="font-bold">{benchmark.targetGroup.total_citations}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Citation Rate</div>
                      <div className="font-bold">{benchmark.targetGroup.citation_rate.toFixed(1)}%</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Visibility</div>
                      <div className="font-bold">{benchmark.targetGroup.visibility_score.toFixed(1)}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Share of Voice</div>
                      <div className="font-bold">{benchmark.targetGroup.share_of_voice.toFixed(1)}%</div>
                    </div>
                  </div>
                </div>
              )}
              {benchmark.competitors.map((competitor) => (
                <div key={competitor.group_id} className="p-4 border rounded-lg">
                  <h4 className="font-semibold mb-2">{competitor.group_name}</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Citations</div>
                      <div className="font-bold">{competitor.total_citations}</div>
                      {benchmark.targetGroup && (
                        <TrendIndicator
                          current={competitor.total_citations}
                          previous={benchmark.targetGroup.total_citations}
                        />
                      )}
                    </div>
                    <div>
                      <div className="text-muted-foreground">Citation Rate</div>
                      <div className="font-bold">{competitor.citation_rate.toFixed(1)}%</div>
                      {benchmark.targetGroup && (
                        <TrendIndicator
                          current={competitor.citation_rate}
                          previous={benchmark.targetGroup.citation_rate}
                        />
                      )}
                    </div>
                    <div>
                      <div className="text-muted-foreground">Visibility</div>
                      <div className="font-bold">{competitor.visibility_score.toFixed(1)}</div>
                      {benchmark.targetGroup && (
                        <TrendIndicator
                          current={competitor.visibility_score}
                          previous={benchmark.targetGroup.visibility_score}
                        />
                      )}
                    </div>
                    <div>
                      <div className="text-muted-foreground">Share of Voice</div>
                      <div className="font-bold">{competitor.share_of_voice.toFixed(1)}%</div>
                      {benchmark.targetGroup && (
                        <TrendIndicator
                          current={competitor.share_of_voice}
                          previous={benchmark.targetGroup.share_of_voice}
                        />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function TrendIndicator({ current, previous }: { current: number; previous: number }) {
  const diff = current - previous;
  const percentDiff = previous !== 0 ? (diff / previous) * 100 : 0;

  if (Math.abs(percentDiff) < 0.1) {
    return <Minus className="h-3 w-3 text-muted-foreground" />;
  }

  if (percentDiff > 0) {
    return <TrendingUp className="h-3 w-3 text-green-500" />;
  }

  return <TrendingDown className="h-3 w-3 text-red-500" />;
}

