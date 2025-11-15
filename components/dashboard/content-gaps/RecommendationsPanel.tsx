/**
 * RecommendationsPanel Component
 * Feature 4: Week 6-7 Implementation
 *
 * Displays prioritized content recommendations:
 * - Immediate actions (critical gaps)
 * - Short-term actions (high priority: _priority, next 30 days)
 * - Long-term actions (medium priority: _priority, next 90 days)
 *
 * Design System: shadcn/ui + Tailwind, dark mode-first
 */

'use client';

import { motion } from 'framer-motion';
import { AlertTriangleIcon, ClockIcon, CalendarIcon, CheckCircle2Icon } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import type { ContentGapAnalysisResult } from '@/types/content-gap';

export interface RecommendationsPanelProps {
  recommendations: ContentGapAnalysisResult['recommendations'];
  className?: string;
}

/**
 * Recommendation item component
 */
interface RecommendationItemProps {
  text: string;
  index: number;
  priority: 'immediate' | 'short-term' | 'long-term';
}

function RecommendationItem({ text, index, priority: _priority }: RecommendationItemProps) {
  // Extract query and action from recommendation text
  const parts = text.split(' - ');
  const query = parts[0] || text;
  const action = parts[1] || '';

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, delay: index * 0.05 }}
      className="group flex items-start gap-3 rounded-lg border border-border bg-bg-primary p-4 transition-all hover:border-brand-500/30 hover:bg-bg-secondary/50"
    >
      {/* Index Badge */}
      <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-brand-500/10 text-body-xs font-semibold text-brand-400">
        {index + 1}
      </div>

      {/* Content */}
      <div className="flex-1">
        <p className="text-body-base font-medium text-foreground group-hover:text-brand-400">
          {query}
        </p>
        {action && (
          <p className="mt-1 text-body-sm text-muted-foreground">{action}</p>
        )}
      </div>

      {/* Check Icon (hover state) */}
      <CheckCircle2Icon className="h-5 w-5 flex-shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
    </motion.div>
  );
}

/**
 * Empty state component
 */
interface EmptyStateProps {
  message: string;
  icon: React.ReactNode;
}

function EmptyState({ message, icon }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-bg-secondary/30 py-12">
      <div className="mb-4 text-muted-foreground">{icon}</div>
      <p className="text-body-base text-muted-foreground">{message}</p>
    </div>
  );
}

/**
 * Recommendations panel with tabs for different timeframes
 */
export function RecommendationsPanel({ recommendations, className }: RecommendationsPanelProps) {
  const { immediate, shortTerm, longTerm } = recommendations;

  const totalRecommendations = immediate.length + shortTerm.length + longTerm.length;

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-heading-lg">Content Recommendations</CardTitle>
            <CardDescription>
              Prioritized actions to close content gaps ({totalRecommendations} total)
            </CardDescription>
          </div>
          <Badge variant="outline" className="text-body-xs">
            {totalRecommendations} actions
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="immediate" className="w-full">
          {/* Tabs List */}
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="immediate" className="flex items-center gap-2">
              <AlertTriangleIcon className="h-4 w-4" />
              Immediate
              {immediate.length > 0 && (
                <Badge variant="destructive" className="ml-1 h-5 px-1.5 text-xs">
                  {immediate.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="short-term" className="flex items-center gap-2">
              <ClockIcon className="h-4 w-4" />
              Short-term
              {shortTerm.length > 0 && (
                <Badge variant="default" className="ml-1 h-5 px-1.5 text-xs">
                  {shortTerm.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="long-term" className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4" />
              Long-term
              {longTerm.length > 0 && (
                <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                  {longTerm.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Immediate Actions */}
          <TabsContent value="immediate" className="mt-4">
            {immediate.length > 0 ? (
              <div className="space-y-3">
                <div className="rounded-md bg-semantic-error/5 p-3">
                  <p className="text-body-sm text-semantic-error">
                    <AlertTriangleIcon className="mr-2 inline-block h-4 w-4" />
                    Critical gaps requiring immediate attention
                  </p>
                </div>
                {immediate.map((rec, index) => (
                  <RecommendationItem
                    key={index}
                    text={rec}
                    index={index}
                    priority="immediate"
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                message="No critical gaps found"
                icon={<CheckCircle2Icon className="h-12 w-12" />}
              />
            )}
          </TabsContent>

          {/* Short-term Actions */}
          <TabsContent value="short-term" className="mt-4">
            {shortTerm.length > 0 ? (
              <div className="space-y-3">
                <div className="rounded-md bg-semantic-warning/5 p-3">
                  <p className="text-body-sm text-semantic-warning">
                    <ClockIcon className="mr-2 inline-block h-4 w-4" />
                    High priority gaps to address in the next 30 days
                  </p>
                </div>
                {shortTerm.map((rec, index) => (
                  <RecommendationItem
                    key={index}
                    text={rec}
                    index={index}
                    priority="short-term"
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                message="No short-term recommendations"
                icon={<CheckCircle2Icon className="h-12 w-12" />}
              />
            )}
          </TabsContent>

          {/* Long-term Actions */}
          <TabsContent value="long-term" className="mt-4">
            {longTerm.length > 0 ? (
              <div className="space-y-3">
                <div className="rounded-md bg-brand-500/5 p-3">
                  <p className="text-body-sm text-brand-400">
                    <CalendarIcon className="mr-2 inline-block h-4 w-4" />
                    Medium priority gaps to address in the next 90 days
                  </p>
                </div>
                {longTerm.map((rec, index) => (
                  <RecommendationItem
                    key={index}
                    text={rec}
                    index={index}
                    priority="long-term"
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                message="No long-term recommendations"
                icon={<CheckCircle2Icon className="h-12 w-12" />}
              />
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
