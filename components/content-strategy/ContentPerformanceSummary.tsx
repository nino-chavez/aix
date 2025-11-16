/**
 * Content Performance Summary
 * Server component that loads summary data
 * Used with Suspense boundary for progressive loading
 */

import { Suspense } from 'react';
import {
  getContentPerformanceSummary,
  getStaleContent,
  type ContentPerformanceSummary,
} from '@/app/actions/content-performance';
import { TrendingUp, AlertTriangle, FileText } from 'lucide-react';

interface ContentPerformanceSummaryProps {
  orgId: string;
}

async function SummaryData({ orgId }: ContentPerformanceSummaryProps) {
  // Load summary and stale content in parallel
  const [summaryResult, staleResult] = await Promise.all([
    getContentPerformanceSummary(orgId),
    getStaleContent(orgId, 90),
  ]);

  const summary = summaryResult.success ? summaryResult.summary : null;
  const staleContent = staleResult.success && staleResult.content ? staleResult.content : [];

  if (!summary) {
    return (
      <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-8 backdrop-blur-sm">
        <h3 className="text-lg font-semibold text-red-400 mb-2">Error Loading Summary</h3>
        <p className="text-sm text-red-200">
          {summaryResult.error || 'Failed to load content performance summary'}
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Content */}
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0">
              <FileText className="h-6 w-6 text-white/40" />
            </div>
            <div className="flex-1">
              <dt className="text-sm font-medium text-white/70 mb-1">Total Content</dt>
              <dd className="text-2xl font-semibold text-white">{summary.total_content}</dd>
            </div>
          </div>
        </div>

        {/* Average Citation Rate */}
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0">
              <FileText className="h-6 w-6 text-blue-400" />
            </div>
            <div className="flex-1">
              <dt className="text-sm font-medium text-white/70 mb-1">Avg Citation Rate</dt>
              <dd className="text-2xl font-semibold text-white">
                {summary.avg_citation_rate?.toFixed(1) || 0}%
              </dd>
            </div>
          </div>
        </div>

        {/* Trending Up */}
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0">
              <TrendingUp className="h-6 w-6 text-green-400" />
            </div>
            <div className="flex-1">
              <dt className="text-sm font-medium text-white/70 mb-1">Trending Up</dt>
              <dd className="text-2xl font-semibold text-white">{summary.trending_up}</dd>
            </div>
          </div>
        </div>

        {/* Needs Refresh */}
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0">
              <AlertTriangle className="h-6 w-6 text-orange-400" />
            </div>
            <div className="flex-1">
              <dt className="text-sm font-medium text-white/70 mb-1">Needs Refresh</dt>
              <dd className="text-2xl font-semibold text-white">{summary.needs_refresh}</dd>
            </div>
          </div>
        </div>
      </div>

      {/* Stale Content Alert */}
      {staleContent.length > 0 && (
        <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertTriangle className="h-5 w-5 text-orange-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-orange-400">
                {staleContent.length} content piece{staleContent.length !== 1 ? 's' : ''} need
                {staleContent.length === 1 ? 's' : ''} updating
              </h3>
              <div className="mt-2 text-sm text-white/80">
                <ul className="list-disc pl-5 space-y-1">
                  {staleContent.slice(0, 3).map((item: any) => (
                    <li key={item.content_id}>
                      <strong>{item.title}</strong> - {item.days_since_update} days since last
                      update ({item.reason.replace(/_/g, ' ')})
                    </li>
                  ))}
                  {staleContent.length > 3 && (
                    <li className="text-orange-400 font-medium">
                      + {staleContent.length - 3} more
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Instructions */}
      {summary.total_content === 0 && (
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex">
            <div className="flex-shrink-0">
              <FileText className="h-5 w-5 text-blue-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-400">No content registered yet</h3>
              <div className="mt-2 text-sm text-white/80">
                <p>
                  Register your content assets (blog posts, guides, etc.) to start tracking their
                  citation performance. You can:
                </p>
                <ul className="list-disc pl-5 mt-2 space-y-1">
                  <li>Link content to target queries</li>
                  <li>Track citation rates over time</li>
                  <li>Get refresh recommendations when content decays</li>
                  <li>Monitor performance by content type</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function SummarySkeleton() {
  return (
    <>
      {/* Summary Cards Skeleton */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm animate-pulse"
          >
            <div className="flex items-center gap-4">
              <div className="h-6 w-6 bg-white/10 rounded" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-32 bg-white/10 rounded" />
                <div className="h-8 w-16 bg-white/10 rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export function ContentPerformanceSummary({ orgId }: ContentPerformanceSummaryProps) {
  return (
    <Suspense fallback={<SummarySkeleton />}>
      <SummaryData orgId={orgId} />
    </Suspense>
  );
}

