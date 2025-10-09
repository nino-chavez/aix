'use client';

/**
 * Topic Clustering View Component
 *
 * Displays auto-generated topics with query assignments and metrics.
 */

import { useState, useEffect } from 'react';
import { getTopicMetrics, type TopicMetrics } from '@/app/actions/topic-clustering';
import { Layers, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface TopicClusteringViewProps {
  orgId: string;
}

export function TopicClusteringView({ orgId }: TopicClusteringViewProps) {
  const [topics, setTopics] = useState<TopicMetrics[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTopics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId]);

  async function loadTopics() {
    setLoading(true);
    const result = await getTopicMetrics(orgId);

    if (result.success && result.metrics) {
      setTopics(result.metrics);
    }
    setLoading(false);
  }

  function getTrendIcon(direction?: string) {
    switch (direction) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-600" />;
      default:
        return <Minus className="h-4 w-4 text-gray-400" />;
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (topics.length === 0) {
    return (
      <div className="text-center py-12">
        <Layers className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">No topics yet</h3>
        <p className="mt-1 text-sm text-gray-500">
          Run auto-clustering to organize your queries into semantic topics
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {topics.map((topic) => (
          <div
            key={topic.topic_id}
            className="bg-white overflow-hidden shadow rounded-lg border-2 border-gray-200 hover:border-blue-400 transition-colors"
          >
            <div className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
                  <span className="text-2xl">{/* topic.emoji will go here */}📁</span>
                  {topic.topic_name}
                </h3>
                {getTrendIcon(topic.trending_direction)}
              </div>

              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Queries</span>
                  <span className="font-medium text-gray-900">{topic.query_count}</span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Total Citations</span>
                  <span className="font-medium text-gray-900">
                    {topic.total_citations || 0}
                  </span>
                </div>

                {topic.avg_citation_rate !== undefined && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Avg Citation Rate</span>
                    <span className="font-medium text-gray-900">
                      {topic.avg_citation_rate.toFixed(1)}%
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4">
                <button
                  className="w-full text-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                  onClick={() => {
                    // TODO: Navigate to topic detail view
                    console.log('View topic:', topic.topic_id);
                  }}
                >
                  View Queries
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
