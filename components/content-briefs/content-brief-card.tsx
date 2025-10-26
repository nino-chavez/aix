/**
 * Content Brief Card
 * Phase 5, Week 15-16: UI Components
 *
 * Displays a single content brief with priority score, funnel stage, and competitive insights.
 */

import { Loader2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { ContentBrief } from '@/types/content-brief';

interface ContentBriefCardProps {
  brief: ContentBrief;
  onGenerateContent: (briefId: string) => void;
  isGenerating?: boolean;
}

export function ContentBriefCard({ brief, onGenerateContent, isGenerating = false }: ContentBriefCardProps) {
  return (
    <Card className="rounded-xl hover:border-brand-500/50 hover:shadow-xl transition-all duration-200 motion-reduce:transition-none">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 space-y-1 min-w-0">
            <CardTitle className="text-heading-lg line-clamp-2">
              {brief.targetQuery}
            </CardTitle>
            <CardDescription className="text-body-sm text-muted-foreground">
              {brief.keyTopics.join(', ')}
            </CardDescription>
          </div>

          {/* Priority Badge - Color Coded */}
          <Badge
            className={cn(
              'shrink-0',
              brief.priorityScore >= 80 && 'bg-semantic-success/10 text-semantic-success border-semantic-success/20',
              brief.priorityScore >= 60 && brief.priorityScore < 80 && 'bg-semantic-warning/10 text-semantic-warning border-semantic-warning/20',
              brief.priorityScore < 60 && 'bg-semantic-error/10 text-semantic-error border-semantic-error/20'
            )}
          >
            Priority {brief.priorityScore}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Funnel Stage & Word Count */}
        <div className="flex items-center gap-2 flex-wrap">
          <Badge
            variant="outline"
            className={cn(
              brief.funnelStage === 'decision' && 'border-blue-500 text-blue-700',
              brief.funnelStage === 'consideration' && 'border-purple-500 text-purple-700',
              brief.funnelStage === 'awareness' && 'border-gray-500 text-gray-700'
            )}
          >
            {brief.funnelStage}
          </Badge>
          <span className="text-body-sm text-muted-foreground">
            {brief.wordCountMin}-{brief.wordCountMax} words
          </span>
        </div>

        {/* Competitive Insight */}
        {brief.competitiveInsight && (
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-body-sm text-muted-foreground">
              Gap: <span className="text-semantic-error font-medium">{brief.competitiveInsight.gap} citations</span>
              {' '}(leader: <span className="text-foreground font-medium">{brief.competitiveInsight.leaderDomain}</span>)
            </p>
          </div>
        )}
      </CardContent>

      <CardFooter>
        <Button
          className="w-full"
          onClick={() => onGenerateContent(brief.id)}
          disabled={isGenerating}
          aria-label={`Generate content for "${brief.targetQuery}"`}
        >
          {isGenerating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Generating...
            </>
          ) : (
            'Generate Content'
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}
