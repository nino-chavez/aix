'use client';

import { useState, useEffect } from 'react';
import {
  getContentGapRecommendations,
  dismissContentGap,
  exportContentGaps,
} from '@/app/actions/content-gaps';
import type { ContentRecommendation, Difficulty } from '@/lib/services/content-gap-analyzer';

// ============================================================================
// Types
// ============================================================================

interface ContentGapAnalysisProps {
  orgId: string;
  yourDomain?: string;
}

// ============================================================================
// Component
// ============================================================================

export function ContentGapAnalysis({ orgId }: ContentGapAnalysisProps) {
  const [recommendations, setRecommendations] = useState<ContentRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | 'all'>('all');
  const [minOpportunityScore, setMinOpportunityScore] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadRecommendations();
  }, [orgId, difficultyFilter, minOpportunityScore]);

  async function loadRecommendations() {
    try {
      setLoading(true);
      setError(null);

      const result = await getContentGapRecommendations({
        orgId,
        limit: 50,
        minOpportunityScore,
        difficulty: difficultyFilter === 'all' ? undefined : difficultyFilter,
      });

      if (result.success && result.recommendations) {
        setRecommendations(result.recommendations);
      } else {
        setError(result.error || 'Failed to load recommendations');
      }
    } catch (err) {
      setError('Failed to load content gap recommendations');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDismissGap(gapId: string) {
    const result = await dismissContentGap({ gapId });
    if (result.success) {
      // Reload recommendations
      loadRecommendations();
    }
  }

  async function handleExport() {
    const result = await exportContentGaps({
      orgId,
      difficulty: difficultyFilter === 'all' ? undefined : difficultyFilter,
      minOpportunityScore,
    });

    if (result.success && result.csv) {
      // Download CSV
      const blob = new Blob([result.csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `content-gaps-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  }

  // Filter by search query
  const filteredRecommendations = searchQuery
    ? recommendations.filter((rec) =>
        rec.gap.queryText.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : recommendations;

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

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label
              htmlFor="difficulty"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Difficulty
            </label>
            <select
              id="difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as Difficulty | 'all')}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All Difficulties</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="minScore"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Min. Opportunity Score
            </label>
            <input
              type="number"
              id="minScore"
              value={minOpportunityScore}
              onChange={(e) => setMinOpportunityScore(Number(e.target.value))}
              min="0"
              max="100"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="search"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Search Queries
            </label>
            <input
              type="text"
              id="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={handleExport}
              className="w-full px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors"
            >
              Export CSV
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {filteredRecommendations.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <div className="text-5xl mb-4">🎯</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No Content Gaps Found
          </h3>
          <p className="text-sm text-gray-600">
            Try adjusting your filters or running a new gap analysis.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Opportunity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Query & Content Type
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Competitors
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Difficulty
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredRecommendations.map((recommendation) => (
                  <tr key={recommendation.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <OpportunityBadge score={recommendation.gap.opportunityScore} />
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900 mb-1">
                        {recommendation.gap.queryText}
                      </div>
                      <div className="flex items-center gap-2">
                        <ContentTypeBadge type={recommendation.gap.suggestedContentType} />
                        <span className="text-xs text-gray-500">
                          {recommendation.estimatedEffortHours}h effort
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="text-sm font-semibold text-gray-900">
                        {recommendation.gap.competitorCitations}
                      </div>
                      <div className="text-xs text-gray-500">
                        {recommendation.gap.competitorCount} domains
                      </div>
                      {recommendation.gap.topCompetitorDomain && (
                        <div className="text-xs text-gray-400 mt-1">
                          Top: {recommendation.gap.topCompetitorDomain}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <DifficultyBadge difficulty={recommendation.gap.difficulty} />
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => handleDismissGap(recommendation.gap.id)}
                        className="text-xs text-gray-600 hover:text-gray-900 underline"
                      >
                        Dismiss
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
            <div className="text-sm text-gray-600">
              Showing <span className="font-semibold">{filteredRecommendations.length}</span> content
              opportunities
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

function OpportunityBadge({ score }: { score: number }) {
  const color =
    score >= 80
      ? 'bg-purple-100 text-purple-800 border-purple-200'
      : score >= 60
      ? 'bg-blue-100 text-blue-800 border-blue-200'
      : score >= 40
      ? 'bg-green-100 text-green-800 border-green-200'
      : 'bg-gray-100 text-gray-800 border-gray-200';

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border ${color}`}>
      <span className="text-lg font-bold">{Math.round(score)}</span>
      <span className="text-xs font-medium">Score</span>
    </div>
  );
}

function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  const config = {
    low: { color: 'bg-green-100 text-green-800', label: 'Low', icon: '✓' },
    medium: { color: 'bg-yellow-100 text-yellow-800', label: 'Medium', icon: '~' },
    high: { color: 'bg-red-100 text-red-800', label: 'High', icon: '!' },
  };

  const { color, label, icon } = config[difficulty];

  return (
    <div className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${color}`}>
      <span>{icon}</span>
      <span>{label}</span>
    </div>
  );
}

function ContentTypeBadge({ type }: { type: string | null }) {
  if (!type) return null;

  const label = type.replace('_', ' ');

  return (
    <div className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
      {label}
    </div>
  );
}
