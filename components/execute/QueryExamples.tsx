/**
 * Query Examples Component
 * Displays example queries organized by category to help users get started
 */

'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Eye,
  Target,
  FileText,
  TrendingUp,
  Package,
  ArrowRight,
  Lightbulb,
  Copy,
  Check,
} from 'lucide-react';
import { QUERY_EXAMPLES, QUERY_CATEGORIES, type QueryExample } from '@/lib/config/query-examples';
import { useToast } from '@/lib/hooks/use-toast';

const ICON_MAP = {
  Eye,
  Target,
  FileText,
  TrendingUp,
  Package,
};

interface QueryExamplesProps {
  onSelectExample: (query: string) => void;
}

export function QueryExamples({ onSelectExample }: QueryExamplesProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { toast } = useToast();

  const handleCopyQuery = async (example: QueryExample) => {
    try {
      await navigator.clipboard.writeText(example.query);
      setCopiedId(example.id);
      toast({
        title: 'Query copied',
        description: 'Example query copied to clipboard',
      });
      setTimeout(() => setCopiedId(null), 2000);
    } catch (_error) {
      toast({
        title: 'Copy failed',
        description: 'Failed to copy query to clipboard',
        variant: 'destructive',
      });
    }
  };

  const handleUseExample = (example: QueryExample) => {
    onSelectExample(example.query);
    toast({
      title: 'Example loaded',
      description: 'Example query loaded into the query input',
    });
    
    // Scroll to query input after a short delay
    setTimeout(() => {
      const queryInput = document.querySelector('[data-onboarding="query-input"]');
      if (queryInput) {
        queryInput.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }
    }, 100);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
        <Lightbulb className="h-5 w-5 text-blue-500 mt-0.5" />
        <div className="flex-1">
          <h3 className="font-semibold text-sm text-blue-500 mb-1">Query Examples</h3>
          <p className="text-sm text-gray-300">
            Not sure where to start? Try these example queries to see how AI models respond to
            different types of questions.
          </p>
        </div>
      </div>

      <Tabs defaultValue="brand-visibility" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          {QUERY_CATEGORIES.map((category) => {
            const Icon = ICON_MAP[category.icon as keyof typeof ICON_MAP];
            return (
              <TabsTrigger
                key={category.id}
                value={category.id}
                className="flex items-center gap-2"
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{category.name}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {QUERY_CATEGORIES.map((category) => {
          const examples = QUERY_EXAMPLES.filter((e) => e.category === category.id);

          return (
            <TabsContent key={category.id} value={category.id} className="space-y-4 mt-4">
              <div className="mb-4">
                <h3 className="font-semibold text-lg">{category.name}</h3>
                <p className="text-sm text-gray-300">{category.description}</p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {examples.map((example) => (
                  <Card
                    key={example.id}
                    className="hover:border-primary/50 transition-colors"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base">{example.title}</CardTitle>
                        <Badge
                          variant={
                            example.difficulty === 'beginner'
                              ? 'default'
                              : example.difficulty === 'intermediate'
                              ? 'secondary'
                              : 'outline'
                          }
                          className="text-xs"
                        >
                          {example.difficulty}
                        </Badge>
                      </div>
                      <CardDescription className="text-sm">
                        {example.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Query Text - High Contrast (#FFFFFF) */}
                      <div className="p-3 bg-muted/50 rounded-lg border border-white/10">
                        <p className="text-base font-medium text-white leading-relaxed">
                          {example.query}
                        </p>
                      </div>

                      {/* Expected Insights - Secondary Text (#9CA3AF) */}
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-gray-400">
                          Expected Insights:
                        </p>
                        <ul className="space-y-1">
                          {example.expectedInsights.map((insight, idx) => (
                            <li
                              key={idx}
                              className="text-xs text-gray-400 flex items-start gap-2"
                            >
                              <span className="text-primary mt-0.5">•</span>
                              <span>{insight}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          onClick={() => handleUseExample(example)}
                          className="flex-1"
                          size="sm"
                        >
                          Use Example
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyQuery(example)}
                        >
                          {copiedId === example.id ? (
                            <Check className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>

                      {/* Tags - Reduced Opacity (40%) */}
                      <div className="flex flex-wrap gap-1">
                        {example.tags.map((tag) => (
                          <Badge
                            key={tag}
                            variant="outline"
                            className="text-xs opacity-40 border-white/20"
                          >
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}

