'use client';

export const dynamic = 'force-dynamic';


/**
 * Content Performance Dashboard
 *
 * Track citation performance for registered content assets.
 */

import { useState, useEffect } from 'react';
import { ContentPerformanceTable } from '@/components/content-strategy/ContentPerformanceTable';
import {
  getContentPerformanceSummary,
  getStaleContent,
  type ContentPerformanceSummary,
} from '@/app/actions/content-performance';
import { TrendingUp, AlertTriangle, FileText } from 'lucide-react';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';

export default function ContentPerformancePage() {
  const [orgId] = useState('default-org'); // TODO: Get from auth context
  const [summary, setSummary] = useState<ContentPerformanceSummary | null>(null);
  const [staleContent, setStaleContent] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [orgId]);

  async function loadData() {
    setLoading(true);

    // Load summary
    const summaryResult = await getContentPerformanceSummary(orgId);
    if (summaryResult.success && summaryResult.summary) {
      setSummary(summaryResult.summary);
    }

    // Load stale content
    const staleResult = await getStaleContent(orgId, 90);
    if (staleResult.success && staleResult.content) {
      setStaleContent(staleResult.content);
    }

    setLoading(false);
  }

  return (
    <div className="space-y-6 py-6">
      {/* Breadcrumbs */}
      <Breadcrumbs items={[
        { label: 'Content Strategy', href: '/dashboard/content-strategy' },
        { label: 'Performance' }
      ]} />

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Content Performance</h1>
        <p className="mt-2 text-sm text-white/70">
          Track how your content performs in AI citations
        </p>
      </div>

      {/* Summary Cards */}
      {!loading && summary && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {/* Total Content */}
          <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0">
                <FileText className="h-6 w-6 text-white/40" />
              </div>
              <div className="flex-1">
                <dt className="text-sm font-medium text-white/70 mb-1">
                  Total Content
                </dt>
                <dd className="text-2xl font-semibold text-white">
                  {summary.total_content}
                </dd>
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
                <dt className="text-sm font-medium text-white/70 mb-1">
                  Avg Citation Rate
                </dt>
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
                <dt className="text-sm font-medium text-white/70 mb-1">
                  Trending Up
                </dt>
                <dd className="text-2xl font-semibold text-white">
                  {summary.trending_up}
                </dd>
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
                <dt className="text-sm font-medium text-white/70 mb-1">
                  Needs Refresh
                </dt>
                <dd className="text-2xl font-semibold text-white">
                  {summary.needs_refresh}
                </dd>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stale Content Alert */}
      {staleContent.length > 0 && (
        <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertTriangle className="h-5 w-5 text-orange-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-orange-400">
                {staleContent.length} content piece{staleContent.length !== 1 ? 's' : ''}{' '}
                need{staleContent.length === 1 ? 's' : ''} updating
              </h3>
              <div className="mt-2 text-sm text-white/80">
                <ul className="list-disc pl-5 space-y-1">
                  {staleContent.slice(0, 3).map((item) => (
                    <li key={item.content_id}>
                      <strong>{item.title}</strong> - {item.days_since_update} days since
                      last update ({item.reason.replace(/_/g, ' ')})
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

      {/* Performance Table */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl backdrop-blur-sm">
        <div className="px-6 py-4 border-b border-white/10">
          <h2 className="text-lg font-medium text-white">Content Performance</h2>
          <p className="mt-1 text-sm text-white/70">
            Citation metrics for your registered content
          </p>
        </div>
        <div className="p-6">
          <ContentPerformanceTable orgId={orgId} limit={50} />
        </div>
      </div>

      {/* Instructions */}
      {!loading && summary && summary.total_content === 0 && (
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex">
            <div className="flex-shrink-0">
              <FileText className="h-5 w-5 text-blue-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-400">
                No content registered yet
              </h3>
              <div className="mt-2 text-sm text-white/80">
                <p>
                  Register your content assets (blog posts, guides, etc.) to start
                  tracking their citation performance. You can:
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
    </div>
  );
}
