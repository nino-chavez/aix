'use client';

import { useState, useEffect } from 'react';
import { getTopDomains } from '@/app/actions/competitive-intelligence';
import type { DomainRanking } from '@/app/actions/competitive-intelligence';
import type { LLMProvider } from '@/lib/api/llm-client-base';

// ============================================================================
// Types
// ============================================================================

interface DomainPerformanceTableProps {
  queryId: string;
  provider: LLMProvider;
  limit?: number;
}

// ============================================================================
// Component
// ============================================================================

export function DomainPerformanceTable({
  queryId,
  provider,
  limit = 20,
}: DomainPerformanceTableProps) {
  const [domains, setDomains] = useState<DomainRanking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDomains();
  }, [queryId, provider, limit]);

  async function loadDomains() {
    try {
      setLoading(true);
      setError(null);

      const result = await getTopDomains({
        queryId,
        provider,
        limit,
      });

      if (result.success && result.domains) {
        setDomains(result.domains);
      } else {
        setError(result.error || 'Failed to load domain performance');
      }
    } catch (err) {
      setError('Failed to load domain performance');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4">
        <p className="text-sm text-red-800">{error}</p>
      </div>
    );
  }

  if (domains.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-8 text-center">
        <p className="text-sm text-gray-600">No domain performance data available</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rank
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Domain
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Citations
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Avg Position
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Market Share
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Trend
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {domains.map((domain) => (
              <tr key={domain.rank} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <RankBadge rank={domain.rank} />
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-gray-900">
                    {domain.domain}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <div className="text-sm text-gray-900">{domain.citationCount}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <div className="text-sm text-gray-900">
                    #{domain.avgPosition.toFixed(1)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <div className="text-sm font-semibold text-gray-900">
                    {domain.marketShare.toFixed(1)}%
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <TrendIndicator position={domain.avgPosition} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Summary Footer */}
      <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm text-gray-600">
          <div>
            Showing <span className="font-semibold">{domains.length}</span> domains
          </div>
          <div>
            Total citations:{' '}
            <span className="font-semibold">
              {domains.reduce((sum, d) => sum + d.citationCount, 0)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-yellow-100 text-yellow-800 font-bold text-sm">
        🥇
      </div>
    );
  }

  if (rank === 2) {
    return (
      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 text-gray-700 font-bold text-sm">
        🥈
      </div>
    );
  }

  if (rank === 3) {
    return (
      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-orange-100 text-orange-700 font-bold text-sm">
        🥉
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-50 text-gray-600 font-semibold text-sm">
      {rank}
    </div>
  );
}

function TrendIndicator({ position }: { position: number }) {
  // Simple trend based on position (lower is better)
  // In a real implementation, this would compare with historical data

  if (position <= 3) {
    return (
      <div className="inline-flex items-center gap-1 text-green-600">
        <span className="text-lg">↑</span>
        <span className="text-xs font-medium">Strong</span>
      </div>
    );
  }

  if (position <= 5) {
    return (
      <div className="inline-flex items-center gap-1 text-blue-600">
        <span className="text-lg">→</span>
        <span className="text-xs font-medium">Stable</span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1 text-gray-500">
      <span className="text-lg">−</span>
      <span className="text-xs font-medium">Monitor</span>
    </div>
  );
}
