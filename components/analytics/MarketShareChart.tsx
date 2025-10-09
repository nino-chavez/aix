'use client';

import { useState, useEffect } from 'react';
import { getTopDomains } from '@/app/actions/competitive-intelligence';
import type { DomainRanking } from '@/app/actions/competitive-intelligence';
import type { LLMProvider } from '@/lib/api/llm-client-base';

// ============================================================================
// Types
// ============================================================================

interface MarketShareChartProps {
  queryId: string;
  provider: LLMProvider;
  limit?: number;
}

// ============================================================================
// Component
// ============================================================================

export function MarketShareChart({
  queryId,
  provider,
  limit = 10,
}: MarketShareChartProps) {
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
        setError(result.error || 'Failed to load market share data');
      }
    } catch (err) {
      setError('Failed to load market share data');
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
        <p className="text-sm text-gray-600">No market share data available</p>
      </div>
    );
  }

  // Calculate total market share and normalize
  const totalShare = domains.reduce((sum, d) => sum + d.marketShare, 0);
  const normalizedDomains = domains.map((d) => ({
    ...d,
    normalizedShare: totalShare > 0 ? (d.marketShare / totalShare) * 100 : 0,
  }));

  // Calculate HHI (Herfindahl-Hirschman Index)
  const hhi = normalizedDomains.reduce(
    (sum, d) => sum + Math.pow(d.normalizedShare, 2),
    0
  );

  // Market concentration classification
  const concentration =
    hhi < 1500
      ? { label: 'Competitive', color: 'text-green-600' }
      : hhi < 2500
      ? { label: 'Moderate', color: 'text-yellow-600' }
      : { label: 'Concentrated', color: 'text-red-600' };

  // Top 3 share
  const top3Share = normalizedDomains
    .slice(0, 3)
    .reduce((sum, d) => sum + d.normalizedShare, 0);

  // Colors for chart segments
  const colors = [
    'bg-blue-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-orange-500',
    'bg-yellow-500',
    'bg-green-500',
    'bg-teal-500',
    'bg-cyan-500',
    'bg-indigo-500',
    'bg-red-500',
  ];

  return (
    <div className="space-y-6">
      {/* Market Metrics */}
      <div className="grid grid-cols-3 gap-4">
        <MetricCard
          label="Total Domains"
          value={domains.length.toString()}
          color="text-gray-900"
        />
        <MetricCard
          label="Top 3 Share"
          value={`${top3Share.toFixed(1)}%`}
          color="text-blue-600"
        />
        <MetricCard
          label="Market Concentration"
          value={concentration.label}
          color={concentration.color}
          subtitle={`HHI: ${hhi.toFixed(0)}`}
        />
      </div>

      {/* Chart and Legend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Donut Chart */}
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            Market Share Distribution
          </h3>

          <div className="relative w-64 h-64 mx-auto">
            {/* Simple bar chart representation (donut chart requires charting library) */}
            <div className="space-y-2">
              {normalizedDomains.map((domain, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-gray-700 truncate max-w-[120px]">
                        {domain.domain}
                      </span>
                      <span className="text-gray-500 ml-2">
                        {domain.normalizedShare.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-6 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${colors[index % colors.length]} transition-all`}
                        style={{ width: `${domain.normalizedShare}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Domain List */}
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            Top Domains
          </h3>

          <div className="space-y-3">
            {normalizedDomains.map((domain, index) => (
              <div
                key={index}
                className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div
                    className={`w-3 h-3 rounded-full flex-shrink-0 ${
                      colors[index % colors.length]
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 truncate">
                      {domain.domain}
                    </div>
                    <div className="text-xs text-gray-500">
                      Rank #{domain.rank} · Avg Pos: {domain.avgPosition.toFixed(1)}
                    </div>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-sm font-semibold text-gray-900">
                    {domain.normalizedShare.toFixed(1)}%
                  </div>
                  <div className="text-xs text-gray-500">
                    {domain.citationCount} citations
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* HHI Explanation */}
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
        <h4 className="text-xs font-semibold text-gray-700 mb-2">
          Market Concentration (HHI)
        </h4>
        <div className="flex items-center gap-4 text-xs text-gray-600">
          <div>
            <span className="font-medium text-green-600">Competitive:</span> HHI &lt; 1500
          </div>
          <div>
            <span className="font-medium text-yellow-600">Moderate:</span> 1500-2500
          </div>
          <div>
            <span className="font-medium text-red-600">Concentrated:</span> HHI &gt; 2500
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Metric Card Component
// ============================================================================

function MetricCard({
  label,
  value,
  color,
  subtitle,
}: {
  label: string;
  value: string;
  color: string;
  subtitle?: string;
}) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="text-xs font-medium text-gray-500 mb-1">{label}</div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
      {subtitle && <div className="text-xs text-gray-500 mt-1">{subtitle}</div>}
    </div>
  );
}
