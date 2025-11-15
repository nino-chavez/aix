'use client';

export const dynamic = 'force-dynamic';


import { useState } from 'react';
import { QueryStatusLive } from '@/components/realtime/QueryStatusLive';

// ============================================================================
// Component
// ============================================================================

export default function RealtimeStatusPage() {
  const [queryId, setQueryId] = useState<string>('');
  const [monitoredQueryId, setMonitoredQueryId] = useState<string | null>(null);
  const [completedQueries, setCompletedQueries] = useState<string[]>([]);

  const handleStartMonitoring = () => {
    if (queryId.trim()) {
      setMonitoredQueryId(queryId.trim());
    }
  };

  const handleQueryComplete = () => {
    if (monitoredQueryId) {
      setCompletedQueries((prev) => [...prev, monitoredQueryId]);
    }
  };

  const handleStopMonitoring = () => {
    setMonitoredQueryId(null);
    setQueryId('');
  };

  return (
    <div className="space-y-8 py-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white">
            Real-time Query Status
          </h1>
          <p className="mt-2 text-sm text-white/70">
            Monitor live query execution with Server-Sent Events (SSE)
          </p>
        </div>

        {/* Query Input */}
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 mb-6 backdrop-blur-sm">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="queryId"
                className="block text-sm font-medium text-white mb-2"
              >
                Query ID
              </label>
              <input
                type="text"
                id="queryId"
                value={queryId}
                onChange={(e) => setQueryId(e.target.value)}
                placeholder="Enter query ID (UUID)"
                disabled={monitoredQueryId !== null}
                className="w-full rounded-md border border-white/20 bg-white/5 px-4 py-2 text-sm text-white placeholder:text-white/40 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-white/5 disabled:cursor-not-allowed"
              />
              <p className="mt-1 text-xs text-gray-400">
                Enter the UUID of a query to monitor its execution in real-time
              </p>
            </div>

            <div className="flex gap-2">
              {!monitoredQueryId ? (
                <button
                  onClick={handleStartMonitoring}
                  disabled={!queryId.trim()}
                  className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-white/10 disabled:text-white/40 disabled:cursor-not-allowed transition-colors"
                >
                  Start Monitoring
                </button>
              ) : (
                <button
                  onClick={handleStopMonitoring}
                  className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors"
                >
                  Stop Monitoring
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Live Status Display */}
        {monitoredQueryId && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-white mb-4">
              Live Status
            </h2>
            <QueryStatusLive
              queryId={monitoredQueryId}
              onComplete={handleQueryComplete}
            />
          </div>
        )}

        {/* Info Section */}
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-6 mb-6 backdrop-blur-sm">
          <h3 className="text-sm font-semibold text-blue-400 mb-3">
            How it works
          </h3>
          <div className="space-y-2 text-xs text-white/80">
            <div className="flex items-start gap-2">
              <span className="font-medium mt-0.5">📡</span>
              <div>
                <span className="font-medium">Server-Sent Events (SSE):</span> Uses
                uni-directional streaming for real-time updates from server to client
              </div>
            </div>
            <div className="flex items-start gap-2">
              <span className="font-medium mt-0.5">🔄</span>
              <div>
                <span className="font-medium">Auto-reconnect:</span> Browser
                automatically reconnects if connection is lost
              </div>
            </div>
            <div className="flex items-start gap-2">
              <span className="font-medium mt-0.5">⚡</span>
              <div>
                <span className="font-medium">Live updates:</span> Status, progress,
                and results update in real-time as query executes
              </div>
            </div>
            <div className="flex items-start gap-2">
              <span className="font-medium mt-0.5">🎯</span>
              <div>
                <span className="font-medium">Smart closure:</span> Connection
                automatically closes when query completes or fails
              </div>
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <FeatureCard
            icon="📊"
            title="Live Progress"
            description="Real-time progress bars show execution status for each provider"
          />
          <FeatureCard
            icon="🔔"
            title="Instant Notifications"
            description="Get notified immediately when queries complete or fail"
          />
          <FeatureCard
            icon="📈"
            title="Provider Updates"
            description="See which providers have completed and their token usage"
          />
          <FeatureCard
            icon="⚡"
            title="Low Latency"
            description="Sub-second updates using efficient SSE streaming"
          />
        </div>

        {/* Completed Queries */}
        {completedQueries.length > 0 && (
          <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-6 backdrop-blur-sm">
            <h3 className="text-sm font-semibold text-green-400 mb-3">
              Completed Queries ({completedQueries.length})
            </h3>
            <div className="space-y-2">
              {completedQueries.slice(-5).map((id, index) => (
                <div
                  key={`${id}-${index}`}
                  className="flex items-center gap-2 text-xs text-white/80"
                >
                  <span className="text-green-400">✅</span>
                  <span className="font-mono">{id}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* API Documentation */}
        <div className="mt-6 bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <h3 className="text-sm font-semibold text-white mb-3">API Endpoint</h3>
          <div className="space-y-3">
            <div>
              <div className="text-xs text-white/60 mb-1">Single Query Status</div>
              <code className="text-xs text-green-400">
                GET /api/stream/query-status/[queryId]
              </code>
            </div>
            <div>
              <div className="text-xs text-white/60 mb-1">Batch Status</div>
              <code className="text-xs text-green-400">
                GET /api/stream/batch-status/[batchId]
              </code>
            </div>
            <div className="text-xs text-white/60 mt-4">
              Returns: <code className="text-blue-400">text/event-stream</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
      <div className="text-3xl mb-3">{icon}</div>
      <h3 className="text-sm font-semibold text-white mb-2">{title}</h3>
      <p className="text-xs text-white/70">{description}</p>
    </div>
  );
}
