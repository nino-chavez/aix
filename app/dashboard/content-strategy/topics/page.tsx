'use client';

export const dynamic = 'force-dynamic';


/**
 * Topic Clustering Dashboard
 *
 * Auto-cluster queries by semantic similarity for better organization.
 */

import { useState } from 'react';
import { TopicClusteringView } from '@/components/content-strategy/TopicClusteringView';
import {
  autoClusterQueries,
  batchGenerateEmbeddings,
} from '@/app/actions/topic-clustering';
import { Sparkles, Layers, AlertCircle } from 'lucide-react';

export default function TopicClusteringPage() {
  const [orgId] = useState('default-org'); // TODO: Get from auth context
  const [isClustering, setIsClustering] = useState(false);
  const [isGeneratingEmbeddings, setIsGeneratingEmbeddings] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleGenerateEmbeddings() {
    setIsGeneratingEmbeddings(true);
    setError(null);
    setSuccess(null);

    try {
      // TODO: Fetch queries that need embeddings
      // For now, this is a placeholder
      const queries: Array<{ id: string; query_text: string }> = [];

      const result = await batchGenerateEmbeddings(queries);

      if (result.success) {
        setSuccess(`Generated ${result.count} embeddings`);
      } else {
        setError(result.error || 'Failed to generate embeddings');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsGeneratingEmbeddings(false);
    }
  }

  async function handleAutoClustering() {
    setIsClustering(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await autoClusterQueries({
        orgId,
        numClusters: undefined, // Auto-detect optimal number
      });

      if (result.success && result.topics) {
        setSuccess(`Created ${result.topics.length} topics`);
        // Refresh the topic view
        window.location.reload();
      } else {
        setError(result.error || 'Failed to cluster queries');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsClustering(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Topic Clustering</h1>
        <p className="mt-1 text-sm text-gray-500">
          Organize queries into semantic topics using AI
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleGenerateEmbeddings}
          disabled={isGeneratingEmbeddings}
          className="inline-flex items-center gap-2 px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isGeneratingEmbeddings ? (
            <>
              <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
              Generating Embeddings...
            </>
          ) : (
            <>
              <Layers className="h-4 w-4" />
              Generate Embeddings
            </>
          )}
        </button>

        <button
          onClick={handleAutoClustering}
          disabled={isClustering}
          className="inline-flex items-center gap-2 px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isClustering ? (
            <>
              <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
              Clustering...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Auto-Cluster Queries
            </>
          )}
        </button>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertCircle className="h-5 w-5 text-red-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border-l-4 border-green-400 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <Sparkles className="h-5 w-5 text-green-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-green-700">{success}</p>
            </div>
          </div>
        </div>
      )}

      {/* How It Works */}
      <div className="bg-blue-50 border-l-4 border-blue-400 p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <Layers className="h-5 w-5 text-blue-400" />
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">How Topic Clustering Works</h3>
            <div className="mt-2 text-sm text-blue-700">
              <ol className="list-decimal pl-5 space-y-1">
                <li>
                  <strong>Generate Embeddings:</strong> Create semantic vectors for each
                  query using OpenAI embeddings
                </li>
                <li>
                  <strong>Auto-Cluster:</strong> Group similar queries using k-means
                  clustering algorithm
                </li>
                <li>
                  <strong>AI-Generated Labels:</strong> Automatically name topics based on
                  common themes
                </li>
                <li>
                  <strong>Track Performance:</strong> Monitor topic-level citation metrics
                  and trends
                </li>
              </ol>
            </div>
          </div>
        </div>
      </div>

      {/* Topics Grid */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Your Topics</h2>
          <p className="mt-1 text-sm text-gray-500">
            Semantic clusters of related queries
          </p>
        </div>
        <div className="p-6">
          <TopicClusteringView orgId={orgId} />
        </div>
      </div>
    </div>
  );
}
