/**
 * Library Top Performers Table
 * Table showing top performing query sets and templates
 */

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Award } from 'lucide-react';
import type { TopPerformer } from '@/lib/services/library-analytics-service';
import Link from 'next/link';

interface LibraryTopPerformersTableProps {
  performers: TopPerformer[];
  loading?: boolean;
}

export function LibraryTopPerformersTable({ performers, loading }: LibraryTopPerformersTableProps) {
  if (loading) {
    return (
      <Card className="bg-white/[0.03] border-white/10">
        <CardHeader>
          <div className="h-5 bg-white/10 rounded w-40 mb-2" />
          <div className="h-4 bg-white/10 rounded w-64" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-white/5 rounded animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!performers || performers.length === 0) {
    return (
      <Card className="bg-white/[0.03] border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Award className="h-5 w-5 text-brand-500" />
            Top Performers
          </CardTitle>
          <CardDescription>Most executed library items</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-white/40">
            No data available for the selected period
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/[0.03] border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Award className="h-5 w-5 text-brand-500" />
          Top Performers
        </CardTitle>
        <CardDescription>Most executed library items</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {performers.map((performer, index) => (
            <Link
              key={performer.id}
              href={performer.itemType === 'query_set'
                ? `/dashboard/library/${performer.id}`
                : `/dashboard/prompts/${performer.id}`}
              className="block"
            >
              <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.03] border border-white/10 hover:border-white/20 hover:bg-white/[0.05] transition-all group">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {/* Rank Badge */}
                  <div className="flex-shrink-0">
                    {index === 0 && (
                      <div className="h-8 w-8 rounded-full bg-gradient-to-br from-yellow-500 to-yellow-600 flex items-center justify-center text-xs font-bold text-white">
                        1
                      </div>
                    )}
                    {index === 1 && (
                      <div className="h-8 w-8 rounded-full bg-gradient-to-br from-gray-400 to-gray-500 flex items-center justify-center text-xs font-bold text-white">
                        2
                      </div>
                    )}
                    {index === 2 && (
                      <div className="h-8 w-8 rounded-full bg-gradient-to-br from-orange-600 to-orange-700 flex items-center justify-center text-xs font-bold text-white">
                        3
                      </div>
                    )}
                    {index > 2 && (
                      <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center text-xs font-semibold text-white/60">
                        {index + 1}
                      </div>
                    )}
                  </div>

                  {/* Item Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold text-white group-hover:text-brand-400 transition-colors truncate">
                        {performer.name}
                      </h4>
                      <Badge variant="outline" className="text-[10px] border-white/20 text-white/70 flex-shrink-0">
                        {performer.itemType === 'query_set' ? 'Query Set' : 'Template'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-white/50">
                      <span>{performer.totalExecutions} executions</span>
                      <span className="flex items-center gap-1">
                        <TrendingUp className="h-3 w-3 text-green-500" />
                        {performer.successRate.toFixed(1)}% success
                      </span>
                      <span>{performer.uniqueUsers} users</span>
                    </div>
                  </div>

                  {/* Cost */}
                  <div className="flex-shrink-0 text-right">
                    <div className="text-sm font-semibold text-white">
                      ${performer.totalCost.toFixed(2)}
                    </div>
                    <div className="text-xs text-white/40">
                      total cost
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
