'use client';

/**
 * Content Performance Table Component
 *
 * Displays content assets with performance metrics and refresh recommendations.
 */

import { useState, useEffect } from 'react';
import {
  getContentPerformance,
  type ContentPerformanceDetail,
  type ContentType,
} from '@/app/actions/content-performance';
import { ArrowUp, ArrowDown, Minus, AlertTriangle, ExternalLink } from 'lucide-react';

interface ContentPerformanceTableProps {
  orgId: string;
  contentType?: ContentType;
  limit?: number;
}

export function ContentPerformanceTable({
  orgId,
  contentType,
  limit = 20,
}: ContentPerformanceTableProps) {
  const [content, setContent] = useState<ContentPerformanceDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [orderBy, setOrderBy] = useState<'citations' | 'citation_rate' | 'trend'>('citations');

  useEffect(() => {
    loadContent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, contentType, orderBy, limit]);

  async function loadContent() {
    setLoading(true);
    const result = await getContentPerformance({
      orgId,
      contentType,
      limit,
      orderBy,
    });

    if (result.success && result.content) {
      setContent(result.content);
    }
    setLoading(false);
  }

  function getTrendIcon(trend?: string) {
    switch (trend) {
      case 'trending_up':
        return <ArrowUp className="h-4 w-4 text-green-600" />;
      case 'trending_down':
      case 'decaying':
        return <ArrowDown className="h-4 w-4 text-red-600" />;
      default:
        return <Minus className="h-4 w-4 text-gray-400" />;
    }
  }

  function getTrendBadge(trend?: string) {
    switch (trend) {
      case 'trending_up':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            {getTrendIcon(trend)} Trending Up
          </span>
        );
      case 'trending_down':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
            {getTrendIcon(trend)} Trending Down
          </span>
        );
      case 'decaying':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
            {getTrendIcon(trend)} Decaying
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            {getTrendIcon(trend)} Stable
          </span>
        );
    }
  }

  function formatContentType(type: string): string {
    return type
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (content.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No content registered yet</p>
        <p className="text-sm text-gray-400 mt-1">
          Register your content to start tracking performance
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Sort Controls */}
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-gray-700">Sort by:</label>
        <select
          value={orderBy}
          onChange={(e) => setOrderBy(e.target.value as any)}
          className="rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
        >
          <option value="citations">Total Citations</option>
          <option value="citation_rate">Citation Rate</option>
          <option value="trend">Trend</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Content
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Citations
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Citation Rate
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Trend
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Recommendations
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {content.map((item) => (
              <tr key={item.content.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <div className="flex flex-col gap-1">
                    <a
                      href={item.content.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-blue-600 hover:text-blue-800 flex items-center gap-1"
                    >
                      {item.content.title}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <p className="text-xs text-gray-500 truncate max-w-md">
                      {item.content.url}
                    </p>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm text-gray-900">
                    {formatContentType(item.content.content_type)}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm font-medium text-gray-900">
                    {item.latest_snapshot?.total_citations || 0}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-medium text-gray-900">
                      {item.latest_snapshot?.citation_rate?.toFixed(1) || 0}%
                    </span>
                    <span className="text-xs text-gray-500">
                      {item.content.target_queries.length} target queries
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {getTrendBadge(item.latest_snapshot?.trend)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {item.recommendations.length > 0 ? (
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-orange-500" />
                      <span className="text-sm text-gray-900">
                        {item.recommendations.length} pending
                      </span>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-500">None</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
