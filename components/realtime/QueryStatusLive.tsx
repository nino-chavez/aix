'use client';

import { useQueryStatus, QueryStatus } from '@/lib/hooks/useQueryStatus';

// ============================================================================
// Types
// ============================================================================

interface QueryStatusLiveProps {
  queryId: string;
  onComplete?: () => void;
}

// ============================================================================
// Component
// ============================================================================

export function QueryStatusLive({ queryId, onComplete }: QueryStatusLiveProps) {
  const { status, error, isConnected } = useQueryStatus(queryId, {
    enabled: true,
    onComplete,
  });

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4">
        <div className="flex items-center gap-2">
          <span className="text-red-600">❌</span>
          <p className="text-sm text-red-800">{error}</p>
        </div>
      </div>
    );
  }

  if (!status) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600" />
          <span className="text-sm text-gray-600">Connecting...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
      {/* Status Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StatusIcon status={status.status} />
          <span className="text-sm font-medium text-gray-900">
            {getStatusLabel(status.status)}
          </span>
        </div>
        {isConnected && (
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs text-gray-500">Live</span>
          </div>
        )}
      </div>

      {/* Message */}
      <p className="text-sm text-gray-600">{status.message}</p>

      {/* Progress Bar */}
      {status.progress !== undefined && status.status === QueryStatus.PROCESSING && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-gray-500">
            <span>Progress</span>
            <span>{status.progress.toFixed(0)}%</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all duration-300 ease-out"
              style={{ width: `${status.progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Results Summary */}
      {status.status === QueryStatus.COMPLETED && status.results && (
        <div className="border-t border-gray-200 pt-3 mt-3">
          <p className="text-xs font-medium text-gray-700 mb-2">
            Completed Providers ({status.results.length})
          </p>
          <div className="space-y-1">
            {status.results.map((result, index) => (
              <div
                key={index}
                className="flex items-center justify-between text-xs"
              >
                <span className="text-gray-600 capitalize">{result.provider}</span>
                <span className="text-gray-500">
                  {result.tokensUsed.toLocaleString()} tokens
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error Details */}
      {status.status === QueryStatus.FAILED && status.error && (
        <div className="border-t border-red-200 pt-3 mt-3">
          <p className="text-xs font-medium text-red-700 mb-1">Error Details</p>
          <p className="text-xs text-red-600">{status.error}</p>
        </div>
      )}

      {/* Timestamps */}
      {(status.startedAt || status.completedAt) && (
        <div className="border-t border-gray-200 pt-2 mt-2 text-xs text-gray-500">
          {status.startedAt && (
            <div>Started: {new Date(status.startedAt).toLocaleTimeString()}</div>
          )}
          {status.completedAt && (
            <div>
              Completed: {new Date(status.completedAt).toLocaleTimeString()}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

function StatusIcon({ status }: { status: QueryStatus }) {
  switch (status) {
    case QueryStatus.QUEUED:
      return <span className="text-gray-500">⏳</span>;
    case QueryStatus.PROCESSING:
      return (
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" />
      );
    case QueryStatus.COMPLETED:
      return <span className="text-green-600">✅</span>;
    case QueryStatus.FAILED:
      return <span className="text-red-600">❌</span>;
    case QueryStatus.CANCELLED:
      return <span className="text-orange-600">🚫</span>;
    default:
      return <span className="text-gray-500">❓</span>;
  }
}

function getStatusLabel(status: QueryStatus): string {
  const labels: Record<QueryStatus, string> = {
    [QueryStatus.QUEUED]: 'Queued',
    [QueryStatus.PROCESSING]: 'Processing',
    [QueryStatus.COMPLETED]: 'Completed',
    [QueryStatus.FAILED]: 'Failed',
    [QueryStatus.CANCELLED]: 'Cancelled',
  };
  return labels[status];
}
