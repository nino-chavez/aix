/**
 * Recommendation Card Component
 */

'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ThumbsUp, ThumbsDown, X, Play } from 'lucide-react';
import {
  recordRecommendationClick,
  executeRecommendation,
  dismissRecommendation,
  submitRecommendationFeedback,
} from '@/app/actions/query-recommendations';
import type { QueryRecommendation } from '@/lib/services/query-recommendation-service';
import { useRouter } from 'next/navigation';

interface RecommendationCardProps {
  recommendation: QueryRecommendation;
}

export function RecommendationCard({ recommendation }: RecommendationCardProps) {
  const router = useRouter();
  const [isDismissed, setIsDismissed] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState<'helpful' | 'not_helpful' | null>(null);

  if (isDismissed) {
    return null;
  }

  const handleClick = async () => {
    await recordRecommendationClick(recommendation.id);
  };

  const handleExecute = async () => {
    setIsExecuting(true);
    await executeRecommendation(recommendation.id);
    // In a real implementation, this would navigate to query execution page
    // with the query text pre-filled
    router.push(`/dashboard/query?text=${encodeURIComponent(recommendation.query_text)}`);
  };

  const handleDismiss = async () => {
    await dismissRecommendation(recommendation.id);
    setIsDismissed(true);
  };

  const handleFeedback = async (type: 'helpful' | 'not_helpful') => {
    await submitRecommendationFeedback(recommendation.id, type);
    setFeedbackGiven(type);
  };

  const getTypeColor = () => {
    switch (recommendation.recommendation_type) {
      case 'ai_generated':
        return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'trending':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'performance_based':
        return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'similar':
        return 'bg-green-100 text-green-700 border-green-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getConfidenceColor = () => {
    if (recommendation.confidence_score >= 80) return 'text-green-600';
    if (recommendation.confidence_score >= 60) return 'text-yellow-600';
    return 'text-gray-600';
  };

  return (
    <Card className="relative hover:shadow-md transition-shadow" onClick={handleClick}>
      {/* Dismiss button */}
      <Button
        variant="ghost"
        size="sm"
        className="absolute top-2 right-2"
        onClick={(e) => {
          e.stopPropagation();
          handleDismiss();
        }}
      >
        <X className="h-4 w-4" />
      </Button>

      <CardHeader>
        <div className="flex items-start justify-between pr-8">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline" className={getTypeColor()}>
                {recommendation.recommendation_type.replace('_', ' ')}
              </Badge>
              <span className={`text-sm font-medium ${getConfidenceColor()}`}>
                {recommendation.confidence_score}% confidence
              </span>
            </div>
            <CardTitle className="text-lg leading-tight mb-2">
              {recommendation.query_text}
            </CardTitle>
          </div>
        </div>

        {recommendation.rationale && (
          <CardDescription className="text-sm">
            {recommendation.rationale}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Expected metrics */}
        <div className="flex gap-4 text-sm">
          {recommendation.expected_citation_count !== undefined && (
            <div>
              <span className="text-muted-foreground">Expected citations:</span>{' '}
              <span className="font-medium">{recommendation.expected_citation_count}</span>
            </div>
          )}
          {recommendation.expected_quality_score !== undefined && (
            <div>
              <span className="text-muted-foreground">Quality score:</span>{' '}
              <span className="font-medium">{recommendation.expected_quality_score}</span>
            </div>
          )}
        </div>

        {/* Target context */}
        {(recommendation.target_persona || recommendation.target_industry) && (
          <div className="flex gap-2 flex-wrap">
            {recommendation.target_persona && (
              <Badge variant="secondary" className="text-xs">
                {recommendation.target_persona}
              </Badge>
            )}
            {recommendation.target_industry && (
              <Badge variant="secondary" className="text-xs">
                {recommendation.target_industry}
              </Badge>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-2 border-t">
          <div className="flex gap-2">
            {feedbackGiven === null ? (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFeedback('helpful');
                  }}
                >
                  <ThumbsUp className="h-4 w-4 mr-1" />
                  Helpful
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFeedback('not_helpful');
                  }}
                >
                  <ThumbsDown className="h-4 w-4 mr-1" />
                  Not helpful
                </Button>
              </>
            ) : (
              <div className="text-sm text-muted-foreground">
                Thanks for your feedback!
              </div>
            )}
          </div>

          <Button
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleExecute();
            }}
            disabled={isExecuting}
          >
            <Play className="h-4 w-4 mr-1" />
            Execute Query
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
