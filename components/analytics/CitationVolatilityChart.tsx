'use client';

import { useState, useEffect } from 'react';
import { getVolatilityHistory } from '@/app/actions/citation-tracking';
import type { VolatilityRecord, Stability } from '@/app/actions/citation-tracking';
import type { LLMProvider } from '@/lib/api/llm-client-base';

// ============================================================================
// Types
// ============================================================================

interface CitationVolatilityChartProps {
  queryId: string;
  provider?: LLMProvider; // Deprecated: use providers instead
  providers?: LLMProvider[]; // Support multiple providers
  limit?: number;
}

// ============================================================================
// Component
// ============================================================================

export function CitationVolatilityChart({
  queryId,
  provider, // Deprecated: kept for backward compatibility
  providers, // New: support multiple providers
  limit = 10,
}: CitationVolatilityChartProps) {
  const [history, setHistory] = useState<VolatilityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Use providers array if provided, otherwise fall back to single provider for backward compatibility
  const effectiveProviders = providers || (provider ? [provider] : undefined);

  useEffect(() => {
    loadHistory();
  }, [queryId, effectiveProviders]);

  async function loadHistory() {
    try {
      setLoading(true);
      setError(null);

      // For volatility, we'll use the first provider for now (volatility is per-provider)
      // TODO: Consider aggregating volatility across providers
      const providerToUse = effectiveProviders?.[0] || provider;

      const result = await getVolatilityHistory({
        queryId,
        provider: providerToUse,
        limit,
      });

      if (result.success && result.history) {
        // Reverse to show oldest first (left to right)
        setHistory(result.history.reverse());
      } else {
        setError(result.error || 'Failed to load volatility history');
      }
    } catch (err) {
      setError('Failed to load volatility history');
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

  if (history.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-8 text-center">
        <p className="text-sm text-gray-600">No volatility data available</p>
        <p className="text-xs text-gray-500 mt-1">
          Volatility metrics will appear after tracking citation changes over time
        </p>
      </div>
    );
  }

  // Calculate max score for scaling
  const maxScore = Math.max(...history.map((h) => h.volatilityScore), 100);

  return (
    <div className="space-y-6">
      {/* Current Status */}
      {history.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard
            label="Current Score"
            value={history[history.length - 1].volatilityScore.toFixed(0)}
            color={getStabilityColor(history[history.length - 1].stability)}
          />
          <MetricCard
            label="Stability"
            value={formatStability(history[history.length - 1].stability)}
            color={getStabilityColor(history[history.length - 1].stability)}
          />
          <MetricCard
            label="Total Changes"
            value={history[history.length - 1].changeFrequency.toString()}
            color="text-gray-900"
          />
          <MetricCard
            label="Unique Domains"
            value={history[history.length - 1].uniqueDomains.toString()}
            color="text-gray-900"
          />
        </div>
      )}

      {/* Chart */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">
          Volatility Over Time
        </h3>

        {/* Bar chart */}
        <div className="relative h-64">
          <div className="absolute inset-0 flex items-end justify-between gap-2">
            {history.map((record, index) => {
              const height = (record.volatilityScore / maxScore) * 100;
              const color = getStabilityBarColor(record.stability);

              return (
                <div
                  key={index}
                  className="flex-1 flex flex-col items-center group relative"
                >
                  {/* Bar */}
                  <div
                    className={`w-full rounded-t transition-all hover:opacity-80 cursor-pointer ${color}`}
                    style={{ height: `${height}%` }}
                  >
                    {/* Tooltip */}
                    <div className="invisible group-hover:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-10">
                      <div className="bg-gray-900 text-white text-xs rounded-lg p-3 shadow-lg whitespace-nowrap">
                        <div className="font-semibold mb-1">
                          Score: {record.volatilityScore.toFixed(0)}
                        </div>
                        <div className="text-gray-300">
                          {formatStability(record.stability)}
                        </div>
                        <div className="text-gray-400 mt-1">
                          {record.changeFrequency} changes
                        </div>
                        <div className="text-gray-400">
                          {new Date(record.periodEnd).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Y-axis labels */}
          <div className="absolute left-0 top-0 bottom-0 w-8 flex flex-col justify-between text-xs text-gray-500 -ml-10">
            <span>100</span>
            <span>75</span>
            <span>50</span>
            <span>25</span>
            <span>0</span>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-6 flex flex-wrap gap-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-emerald-500" />
            <span className="text-gray-600">Very Stable (0-20)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-green-500" />
            <span className="text-gray-600">Stable (21-40)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-yellow-500" />
            <span className="text-gray-600">Moderate (41-60)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-orange-500" />
            <span className="text-gray-600">Volatile (61-80)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-red-500" />
            <span className="text-gray-600">Highly Volatile (81-100)</span>
          </div>
        </div>
      </div>

      {/* Breakdown Table */}
      <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Period End
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Score
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Stability
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Changes
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Gained
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Lost
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {history.slice().reverse().map((record, index) => (
              <tr key={index} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm text-gray-900">
                  {new Date(record.periodEnd).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                  {record.volatilityScore.toFixed(0)}
                </td>
                <td className="px-4 py-3 text-sm">
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getStabilityBadgeStyle(
                      record.stability
                    )}`}
                  >
                    {formatStability(record.stability)}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {record.changeFrequency}
                </td>
                <td className="px-4 py-3 text-sm text-green-600 font-medium">
                  +{record.gainedCount}
                </td>
                <td className="px-4 py-3 text-sm text-red-600 font-medium">
                  -{record.lostCount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="text-xs font-medium text-gray-500 mb-1">{label}</div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatStability(stability: Stability): string {
  const labels: Record<Stability, string> = {
    very_stable: 'Very Stable',
    stable: 'Stable',
    moderate: 'Moderate',
    volatile: 'Volatile',
    highly_volatile: 'Highly Volatile',
  };
  return labels[stability];
}

function getStabilityColor(stability: Stability): string {
  const colors: Record<Stability, string> = {
    very_stable: 'text-emerald-600',
    stable: 'text-green-600',
    moderate: 'text-yellow-600',
    volatile: 'text-orange-600',
    highly_volatile: 'text-red-600',
  };
  return colors[stability];
}

function getStabilityBarColor(stability: Stability): string {
  const colors: Record<Stability, string> = {
    very_stable: 'bg-emerald-500',
    stable: 'bg-green-500',
    moderate: 'bg-yellow-500',
    volatile: 'bg-orange-500',
    highly_volatile: 'bg-red-500',
  };
  return colors[stability];
}

function getStabilityBadgeStyle(stability: Stability): string {
  const styles: Record<Stability, string> = {
    very_stable: 'bg-emerald-100 text-emerald-800',
    stable: 'bg-green-100 text-green-800',
    moderate: 'bg-yellow-100 text-yellow-800',
    volatile: 'bg-orange-100 text-orange-800',
    highly_volatile: 'bg-red-100 text-red-800',
  };
  return styles[stability];
}
