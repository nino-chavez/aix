/**
 * Content Opportunities Dashboard Page
 * Main page for viewing and managing content opportunities
 */

import { Suspense } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Lightbulb } from 'lucide-react';
import { ContentOpportunitiesBoard } from '@/components/content-strategy/ContentOpportunitiesBoard';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Content Opportunities | AIQ',
  description: 'Turn AI insights into actionable content strategy',
};

export default async function ContentOpportunitiesPage() {
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Content Opportunities</h1>
        <p className="text-white/70 mt-2">
          Turn AI insights into actionable content strategy. Identify gaps, track progress, and
          create content that improves your AI visibility.
        </p>
      </div>

      {/* Info Banner */}
      <Card className="border-blue-500/20 bg-blue-500/5">
        <CardContent className="flex items-start gap-3 p-4">
          <Lightbulb className="h-5 w-5 text-blue-500 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-sm text-blue-500 mb-1">
              How it works
            </h3>
            <p className="text-sm text-muted-foreground">
              Content opportunities are automatically detected when your brand is not mentioned in
              AI responses, or when you rank lower than competitors. Create content briefs, generate
              tasks, and track your progress to improve visibility.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Opportunities Board */}
      <Suspense
        fallback={
          <Card>
            <CardContent className="py-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
              <p className="text-sm text-muted-foreground">Loading opportunities...</p>
            </CardContent>
          </Card>
        }
      >
        <ContentOpportunitiesBoard />
      </Suspense>
    </div>
  );
}

