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
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Content Performance</h1>
        <p className="mt-1 text-sm text-gray-500">
          Track how your content performs in AI citations
        </p>
      </div>

      {/* Summary Cards */}
      {!loading && summary && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Total Content */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <FileText className="h-6 w-6 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Total Content
                    </dt>
                    <dd className="text-2xl font-semibold text-gray-900">
                      {summary.total_content}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          {/* Average Citation Rate */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <FileText className="h-6 w-6 text-blue-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Avg Citation Rate
                    </dt>
                    <dd className="text-2xl font-semibold text-gray-900">
                      {summary.avg_citation_rate?.toFixed(1) || 0}%
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          {/* Trending Up */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <TrendingUp className="h-6 w-6 text-green-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Trending Up
                    </dt>
                    <dd className="text-2xl font-semibold text-gray-900">
                      {summary.trending_up}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          {/* Needs Refresh */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <AlertTriangle className="h-6 w-6 text-orange-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Needs Refresh
                    </dt>
                    <dd className="text-2xl font-semibold text-gray-900">
                      {summary.needs_refresh}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stale Content Alert */}
      {staleContent.length > 0 && (
        <div className="bg-orange-50 border-l-4 border-orange-400 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertTriangle className="h-5 w-5 text-orange-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-orange-800">
                {staleContent.length} content piece{staleContent.length !== 1 ? 's' : ''}{' '}
                need{staleContent.length === 1 ? 's' : ''} updating
              </h3>
              <div className="mt-2 text-sm text-orange-700">
                <ul className="list-disc pl-5 space-y-1">
                  {staleContent.slice(0, 3).map((item) => (
                    <li key={item.content_id}>
                      <strong>{item.title}</strong> - {item.days_since_update} days since
                      last update ({item.reason.replace(/_/g, ' ')})
                    </li>
                  ))}
                  {staleContent.length > 3 && (
                    <li className="text-orange-600 font-medium">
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
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Content Performance</h2>
          <p className="mt-1 text-sm text-gray-500">
            Citation metrics for your registered content
          </p>
        </div>
        <div className="p-6">
          <ContentPerformanceTable orgId={orgId} limit={50} />
        </div>
      </div>

      {/* Instructions */}
      {!loading && summary && summary.total_content === 0 && (
        <div className="bg-blue-50 border-l-4 border-blue-400 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <FileText className="h-5 w-5 text-blue-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">
                No content registered yet
              </h3>
              <div className="mt-2 text-sm text-blue-700">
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
