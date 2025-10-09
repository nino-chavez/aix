/**
 * Query Templates Component
 *
 * Displays pre-defined query templates for quick access.
 *
 * Part of Phase 22 Sprint 4: Natural Language Query Builder
 */

'use client';

import { useState, useEffect } from 'react';
import { Sparkles, TrendingUp, Heart, Target, BarChart3, Plus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  getQueryTemplates,
  useQueryTemplate,
} from '@/app/actions/nl-query-parser';
import type { QueryTemplate, TemplateCategory } from '@/lib/services/nl-query-parser-service';

export interface QueryTemplatesProps {
  onSelectTemplate?: (template: QueryTemplate) => void;
  onCreateCustom?: () => void;
}

const CATEGORY_ICONS: Record<TemplateCategory, React.ReactNode> = {
  brand: <Target className="h-4 w-4" />,
  sentiment: <Heart className="h-4 w-4" />,
  performance: <BarChart3 className="h-4 w-4" />,
  comparison: <TrendingUp className="h-4 w-4" />,
  trend: <TrendingUp className="h-4 w-4" />,
  custom: <Plus className="h-4 w-4" />,
};

const CATEGORY_LABELS: Record<TemplateCategory, string> = {
  brand: 'Brand',
  sentiment: 'Sentiment',
  performance: 'Performance',
  comparison: 'Comparison',
  trend: 'Trends',
  custom: 'Custom',
};

export function QueryTemplates({
  onSelectTemplate,
  onCreateCustom,
}: QueryTemplatesProps) {
  const [templates, setTemplates] = useState<QueryTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory | 'all'>('all');

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    setIsLoading(true);
    try {
      const result = await getQueryTemplates({ limit: 50 });
      if (result.success) {
        setTemplates(result.data);
      }
    } catch (error) {
      console.error('Failed to load templates:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectTemplate = async (template: QueryTemplate) => {
    // Increment usage count (server action, not a hook)
    await useQueryTemplate(template.id); // eslint-disable-line react-hooks/rules-of-hooks

    // Update local state
    setTemplates((prev) =>
      prev.map((t) =>
        t.id === template.id
          ? { ...t, usage_count: t.usage_count + 1, last_used_at: new Date().toISOString() }
          : t
      )
    );

    onSelectTemplate?.(template);
  };

  const filteredTemplates =
    selectedCategory === 'all'
      ? templates
      : templates.filter((t) => t.template_category === selectedCategory);

  const categories: Array<TemplateCategory | 'all'> = [
    'all',
    'brand',
    'sentiment',
    'performance',
    'comparison',
    'trend',
    'custom',
  ];

  const categoryCounts = templates.reduce(
    (acc, t) => {
      const category = t.template_category as TemplateCategory;
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    },
    {} as Record<TemplateCategory, number>
  );

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            <CardTitle>Query Templates</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-lg bg-muted"
              />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            <CardTitle>Query Templates</CardTitle>
          </div>
          {onCreateCustom && (
            <Button
              size="sm"
              variant="outline"
              onClick={onCreateCustom}
            >
              <Plus className="mr-1 h-4 w-4" />
              Create Custom
            </Button>
          )}
        </div>
        <CardDescription>
          Start with a pre-built query template or create your own
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs
          value={selectedCategory}
          onValueChange={(val) => setSelectedCategory(val as TemplateCategory | 'all')}
        >
          <TabsList className="grid w-full grid-cols-7">
            {categories.map((category) => (
              <TabsTrigger key={category} value={category} className="text-xs">
                {category === 'all' ? 'All' : CATEGORY_LABELS[category]}
                {category !== 'all' && categoryCounts[category] && (
                  <span className="ml-1 text-muted-foreground">
                    ({categoryCounts[category]})
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>

          {categories.map((category) => (
            <TabsContent
              key={category}
              value={category}
              className="space-y-2 mt-4"
            >
              {filteredTemplates.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No templates in this category yet
                </div>
              ) : (
                filteredTemplates.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => handleSelectTemplate(template)}
                    className="w-full text-left p-3 rounded-lg border hover:border-purple-300 hover:bg-purple-50/50 dark:hover:border-purple-700 dark:hover:bg-purple-950/20 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          {CATEGORY_ICONS[template.template_category as TemplateCategory]}
                          <span className="font-medium text-sm">
                            {template.template_name}
                          </span>
                          {template.is_system_template && (
                            <Badge variant="outline" className="text-xs">
                              System
                            </Badge>
                          )}
                        </div>
                        {template.description && (
                          <p className="text-xs text-muted-foreground">
                            {template.description}
                          </p>
                        )}
                        {template.example_queries.length > 0 && (
                          <p className="text-xs text-purple-600 dark:text-purple-400">
                            Example: &quot;{template.example_queries[0]}&quot;
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        {template.usage_count > 0 && (
                          <Badge variant="secondary" className="text-xs">
                            {template.usage_count} uses
                          </Badge>
                        )}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
