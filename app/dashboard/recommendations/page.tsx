/**
 * Query Recommendations Dashboard Page
 */

export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Lightbulb,
  TrendingUp,
  Star,
  Brain,
} from 'lucide-react';
import {
  listRecommendations,
  getRecommendationStats,
} from '@/app/actions/query-recommendations';
import { RecommendationCard } from './_components/recommendation-card';
import { RecommendationStats } from './_components/recommendation-stats';
import { GenerateRecommendationsButton } from './_components/generate-recommendations-button';

// =====================================================
// Recommendations List Component
// =====================================================

async function RecommendationsList() {
  const result = await listRecommendations({ status: 'active', limit: 20 });

  if (!result.success || !result.data) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">
            {result.error || 'Failed to load recommendations'}
          </p>
        </CardContent>
      </Card>
    );
  }

  const recommendations = result.data;

  if (recommendations.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6 text-center">
          <Lightbulb className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Recommendations Yet</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Generate personalized query recommendations based on your business context.
          </p>
          <GenerateRecommendationsButton />
        </CardContent>
      </Card>
    );
  }

  // Group by type
  const byType = recommendations.reduce((acc, rec) => {
    if (!acc[rec.recommendation_type]) {
      acc[rec.recommendation_type] = [];
    }
    acc[rec.recommendation_type].push(rec);
    return acc;
  }, {} as Record<string, typeof recommendations>);

  return (
    <div className="space-y-6">
      {Object.entries(byType).map(([type, recs]) => (
        <div key={type}>
          <div className="flex items-center gap-2 mb-4">
            {type === 'ai_generated' && <Brain className="h-5 w-5 text-purple-600" />}
            {type === 'trending' && <TrendingUp className="h-5 w-5 text-blue-600" />}
            {type === 'performance_based' && <Star className="h-5 w-5 text-yellow-600" />}
            <h3 className="text-lg font-semibold capitalize">
              {type.replace('_', ' ')} Recommendations
            </h3>
            <Badge variant="secondary">{recs.length}</Badge>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {recs.map((rec) => (
              <RecommendationCard key={rec.id} recommendation={rec} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// =====================================================
// Stats Component
// =====================================================

async function StatsOverview() {
  const result = await getRecommendationStats(30);

  if (!result.success || !result.data) {
    return null;
  }

  return <RecommendationStats stats={result.data} />;
}

// =====================================================
// Main Page Component
// =====================================================

export default function RecommendationsPage() {
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Query Recommendations</h1>
          <p className="text-white/70">
            AI-powered query suggestions to maximize your citation opportunities
          </p>
        </div>
        <GenerateRecommendationsButton />
      </div>

      {/* Stats */}
      <Suspense fallback={<StatsLoadingSkeleton />}>
        <StatsOverview />
      </Suspense>

      {/* Recommendations */}
      <Suspense fallback={<RecommendationsLoadingSkeleton />}>
        <RecommendationsList />
      </Suspense>
    </div>
  );
}

// =====================================================
// Loading States
// =====================================================

function StatsLoadingSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-4 rounded-full" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-8 w-16 mb-2" />
            <Skeleton className="h-3 w-32" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function RecommendationsLoadingSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <Skeleton className="h-6 w-3/4 mb-2" />
            <Skeleton className="h-4 w-full" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
