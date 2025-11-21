'use client';

import { useState, useEffect } from 'react';
import { getCitationChanges } from '@/app/actions/citation-tracking';
import type {
  CitationChange,
  ChangeType,
  Severity,
} from '@/app/actions/citation-tracking';
import type { LLMProvider } from '@/lib/api/llm-client-base';

// ============================================================================
// Types
// ============================================================================

interface CitationChangesTimelineProps {
  queryId: string;
  provider?: LLMProvider; // Deprecated: use providers instead
  providers?: LLMProvider[]; // Support multiple providers
  limit?: number;
  showFilters?: boolean;
}

// ============================================================================
// Component
// ============================================================================

export function CitationChangesTimeline({
  queryId,
  provider, // Deprecated: kept for backward compatibility
  providers, // New: support multiple providers
  limit = 20,
  showFilters = true,
}: CitationChangesTimelineProps) {
  const [changes, setChanges] = useState<CitationChange[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<ChangeType | 'all'>('all');
  const [filterSeverity, setFilterSeverity] = useState<Severity | 'all'>('all');

  // Use providers array if provided, otherwise fall back to single provider for backward compatibility
  const effectiveProviders = providers || (provider ? [provider] : undefined);
  // Stringify providers array for useEffect dependency (arrays are compared by reference)
  const providersKey = effectiveProviders ? effectiveProviders.sort().join(',') : '';

  useEffect(() => {
    loadChanges();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryId, providersKey, filterType, filterSeverity]);

  async function loadChanges() {
    try {
      setLoading(true);
      setError(null);

      const result = await getCitationChanges({
        queryId,
        providers: effectiveProviders, // Pass array of providers
        changeType: filterType !== 'all' ? filterType : undefined,
        severity: filterSeverity !== 'all' ? filterSeverity : undefined,
        limit,
      });

      if (result.success && result.changes) {
        setChanges(result.changes);
      } else {
        setError(result.error || 'Failed to load changes');
      }
    } catch (err) {
      setError('Failed to load citation changes');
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

  if (changes.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-8 text-center">
        <p className="text-sm text-gray-600">No citation changes found</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      {showFilters && (
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Change Type
            </label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as ChangeType | 'all')}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All Types</option>
              <option value="gained">Gained</option>
              <option value="lost">Lost</option>
              <option value="rank_up">Rank Up</option>
              <option value="rank_down">Rank Down</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Severity
            </label>
            <select
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value as Severity | 'all')}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="significant">Significant</option>
              <option value="moderate">Moderate</option>
              <option value="minor">Minor</option>
            </select>
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200" />

        {/* Changes */}
        <div className="space-y-4">
          {changes.map((change, index) => (
            <ChangeItem key={index} change={change} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Change Item Component
// ============================================================================

function ChangeItem({ change }: { change: CitationChange }) {
  const icon = getChangeIcon(change.changeType);
  const iconBg = getChangeIconBg(change.changeType);
  const severityBadge = getSeverityBadge(change.severity);

  return (
    <div className="relative pl-10">
      {/* Timeline dot */}
      <div
        className={`absolute left-0 w-8 h-8 rounded-full flex items-center justify-center ${iconBg}`}
      >
        <span className="text-sm">{icon}</span>
      </div>

      {/* Change card */}
      <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            {/* Domain and type */}
            <div className="flex items-center gap-2 mb-2">
              <h4 className="text-sm font-semibold text-gray-900 truncate">
                {change.domain}
              </h4>
              {severityBadge}
            </div>

            {/* Change details */}
            <div className="text-sm text-gray-600 mb-2">
              {change.changeType === 'gained' && (
                <p>
                  New citation at position{' '}
                  <span className="font-semibold text-green-600">
                    #{change.newPosition}
                  </span>
                </p>
              )}
              {change.changeType === 'lost' && (
                <p>
                  Lost citation from position{' '}
                  <span className="font-semibold text-red-600">
                    #{change.oldPosition}
                  </span>
                </p>
              )}
              {(change.changeType === 'rank_up' || change.changeType === 'rank_down') && (
                <p>
                  Moved from{' '}
                  <span className="font-semibold">#{change.oldPosition}</span> to{' '}
                  <span className="font-semibold">#{change.newPosition}</span>
                  <span
                    className={`ml-2 font-semibold ${
                      change.changeType === 'rank_up'
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}
                  >
                    {change.changeType === 'rank_up' ? '↑' : '↓'}{' '}
                    {Math.abs(change.positionChange || 0)} positions
                  </span>
                </p>
              )}
            </div>

            {/* Potential causes */}
            {change.potentialCauses && change.potentialCauses.length > 0 && (
              <details className="mt-3">
                <summary className="cursor-pointer text-xs font-medium text-gray-500 hover:text-gray-700">
                  Potential causes ({change.potentialCauses.length})
                </summary>
                <ul className="mt-2 space-y-1 pl-4">
                  {change.potentialCauses.slice(0, 3).map((cause, i) => (
                    <li key={i} className="text-xs text-gray-600 list-disc">
                      {cause}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>

          {/* URL link */}
          {change.url && (
            <a
              href={change.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-600 hover:text-blue-800 hover:underline flex-shrink-0"
            >
              View →
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Helper Functions
// ============================================================================

function getChangeIcon(type: ChangeType): string {
  const icons: Record<ChangeType, string> = {
    gained: '✅',
    lost: '❌',
    rank_up: '📈',
    rank_down: '📉',
    rank_stable: '➡️',
  };
  return icons[type];
}

function getChangeIconBg(type: ChangeType): string {
  const backgrounds: Record<ChangeType, string> = {
    gained: 'bg-green-100',
    lost: 'bg-red-100',
    rank_up: 'bg-blue-100',
    rank_down: 'bg-orange-100',
    rank_stable: 'bg-gray-100',
  };
  return backgrounds[type];
}

function getSeverityBadge(severity: Severity) {
  const styles: Record<
    Severity,
    { bg: string; text: string; label: string }
  > = {
    minor: { bg: 'bg-gray-100', text: 'text-gray-700', label: 'Minor' },
    moderate: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Moderate' },
    significant: {
      bg: 'bg-orange-100',
      text: 'text-orange-800',
      label: 'Significant',
    },
    critical: { bg: 'bg-red-100', text: 'text-red-800', label: 'Critical' },
  };

  const style = styles[severity];

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${style.bg} ${style.text}`}
    >
      {style.label}
    </span>
  );
}
