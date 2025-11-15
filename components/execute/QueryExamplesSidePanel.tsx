/**
 * Query Examples Side Panel Component
 * Progressive disclosure side panel for query examples
 * Replaces modal Dialog with right-aligned Sheet
 */

'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Eye,
  Target,
  FileText,
  TrendingUp,
  Package,
  ArrowRight,
  Lightbulb,
  Search,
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

interface QueryExamplesSidePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectExample: (query: string) => void;
}

export function QueryExamplesSidePanel({
  open,
  onOpenChange,
  onSelectExample,
}: QueryExamplesSidePanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedExamples, setExpandedExamples] = useState<Record<string, boolean>>({});
  const { toast } = useToast();

  // Filter examples based on search query
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) {
      return QUERY_CATEGORIES;
    }

    const query = searchQuery.toLowerCase();
    return QUERY_CATEGORIES.filter((category) => {
      const examples = QUERY_EXAMPLES.filter((e) => e.category === category.id);
      return (
        category.name.toLowerCase().includes(query) ||
        category.description.toLowerCase().includes(query) ||
        examples.some(
          (e) =>
            e.title.toLowerCase().includes(query) ||
            e.query.toLowerCase().includes(query) ||
            e.description.toLowerCase().includes(query) ||
            e.tags.some((tag) => tag.toLowerCase().includes(query))
        )
      );
    });
  }, [searchQuery]);

  // Get examples for a category
  const getCategoryExamples = (categoryId: string) => {
    return QUERY_EXAMPLES.filter((e) => e.category === categoryId);
  };

  // Toggle expanded state for a category
  const toggleCategoryExpanded = (categoryId: string) => {
    setExpandedExamples((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  const handleUseExample = (example: QueryExample) => {
    onSelectExample(example.query);
    toast({
      title: 'Example loaded',
      description: 'Example query loaded into the query input',
    });

    // Close panel and scroll to query input
    onOpenChange(false);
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
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-[320px] max-w-[320px] overflow-y-auto bg-gray-900 border-white/10"
      >
        <SheetHeader>
          <SheetTitle className="text-white">Query Examples</SheetTitle>
          <SheetDescription className="text-gray-300">
            Browse example queries organized by category
          </SheetDescription>
        </SheetHeader>

        {/* Search Input */}
        <div className="mt-6 mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search examples..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-white/5 border-white/10 text-white placeholder:text-gray-400"
            />
          </div>
        </div>

        {/* Info Banner */}
        <div className="flex items-start gap-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg mb-4">
          <Lightbulb className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-gray-300">
            Not sure where to start? Try these example queries to see how AI models respond to
            different types of questions.
          </p>
        </div>

        {/* Accordion Categories */}
        <Accordion type="multiple" className="w-full">
          {filteredCategories.map((category) => {
            const examples = getCategoryExamples(category.id);
            const visibleCount = expandedExamples[category.id] ? examples.length : 2;
            const visibleExamples = examples.slice(0, visibleCount);
            const Icon = ICON_MAP[category.icon as keyof typeof ICON_MAP];

            if (examples.length === 0) return null;

            return (
              <AccordionItem key={category.id} value={category.id} className="border-white/10">
                <AccordionTrigger className="text-white hover:text-gray-200 py-3">
                  <div className="flex items-center gap-2 flex-1">
                    <Icon className="h-4 w-4" />
                    <span className="font-medium text-sm">{category.name}</span>
                    <Badge variant="secondary" className="text-xs">
                      {examples.length}
                    </Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-2">
                  <p className="text-xs text-gray-300 mb-3">{category.description}</p>
                  <div className="space-y-3">
                    {visibleExamples.map((example) => (
                      <Card
                        key={example.id}
                        className="bg-white/5 border-white/10 hover:border-brand-500/50 transition-colors"
                      >
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between gap-2">
                            <CardTitle className="text-sm font-medium text-white">
                              {example.title}
                            </CardTitle>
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
                          <CardDescription className="text-xs text-gray-300">
                            {example.description}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {/* Query Text - High Contrast */}
                          <div className="p-2 bg-white/5 rounded border border-white/10">
                            <p className="text-sm font-medium text-white leading-relaxed">
                              {example.query}
                            </p>
                          </div>

                          {/* Expected Insights - Secondary Text */}
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-gray-400">
                              Expected Insights:
                            </p>
                            <ul className="space-y-1">
                              {example.expectedInsights.map((insight, idx) => (
                                <li
                                  key={idx}
                                  className="text-xs text-gray-400 flex items-start gap-2"
                                >
                                  <span className="text-brand-400 mt-0.5">•</span>
                                  <span>{insight}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Use Example Button */}
                          <Button
                            onClick={() => handleUseExample(example)}
                            className="w-full bg-brand-500 hover:bg-brand-600 text-white text-xs"
                            size="sm"
                          >
                            Use Example
                            <ArrowRight className="h-3 w-3 ml-2" />
                          </Button>

                          {/* Tags - Reduced Opacity */}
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

                    {/* Show More Button */}
                    {examples.length > 2 && !expandedExamples[category.id] && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleCategoryExpanded(category.id)}
                        className="w-full text-xs text-gray-400 hover:text-white"
                      >
                        Show {examples.length - 2} more examples
                      </Button>
                    )}

                    {expandedExamples[category.id] && examples.length > 2 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleCategoryExpanded(category.id)}
                        className="w-full text-xs text-gray-400 hover:text-white"
                      >
                        Show less
                      </Button>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>

        {filteredCategories.length === 0 && (
          <div className="text-center py-8">
            <p className="text-sm text-gray-400">No examples found matching "{searchQuery}"</p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

