/**
 * Generate Briefs Form
 * Phase 5, Week 15-16: UI Components
 *
 * Form for selecting a competitive benchmark and generating content briefs.
 */

'use client';

import { useState, useEffect } from 'react';
import { Info, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface Benchmark {
  id: string;
  name: string;
  domain: string;
  createdAt: string;
}

interface GenerateBriefsFormProps {
  onSubmit: (benchmarkId: string) => void;
  isLoading: boolean;
  hasBriefs?: boolean;
}

export function GenerateBriefsForm({ onSubmit, isLoading, hasBriefs = false }: GenerateBriefsFormProps) {
  const [benchmarks, setBenchmarks] = useState<Benchmark[]>([]);
  const [selectedBenchmarkId, setSelectedBenchmarkId] = useState<string>('');
  const [isFetchingBenchmarks, setIsFetchingBenchmarks] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch available benchmarks on mount
  useEffect(() => {
    fetchBenchmarks();
  }, []);

  const fetchBenchmarks = async () => {
    try {
      setIsFetchingBenchmarks(true);
      const response = await fetch('/api/benchmarks');
      if (!response.ok) {
        throw new Error('Failed to fetch benchmarks');
      }
      const data = await response.json();
      setBenchmarks(data);
    } catch (err) {
      console.error('Failed to load benchmarks:', err);
    } finally {
      setIsFetchingBenchmarks(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBenchmarkId || isSubmitting) return;

    setIsSubmitting(true);
    onSubmit(selectedBenchmarkId);
  };

  const isDisabled = isLoading || isSubmitting || isFetchingBenchmarks || !selectedBenchmarkId;

  return (
    <Card
      className="rounded-xl border-2 border-brand-500/20"
      data-generate-briefs-form
    >
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-brand-500" aria-hidden="true" />
          <CardTitle className="text-heading-lg">
            Generate Content Briefs
          </CardTitle>
        </div>
        <CardDescription className="text-body-md text-muted-foreground">
          Select a competitive benchmark to identify high-value content opportunities.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Benchmark Selection */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <label
                htmlFor="benchmark-select"
                className="text-body-md font-medium"
              >
                Competitive Benchmark
              </label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/10 text-white/60 hover:text-white hover:border-white/40"
                      aria-label="What is a competitive benchmark?"
                    >
                      <Info className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    Choose a saved benchmark that compares your brand against key competitors or
                    industry leaders.
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>

            <Select
              value={selectedBenchmarkId}
              onValueChange={setSelectedBenchmarkId}
              disabled={isDisabled}
            >
              <SelectTrigger
                id="benchmark-select"
                className="w-full data-[placeholder]:text-slate-200"
                aria-label="Select competitive benchmark"
              >
                <SelectValue placeholder="Select a benchmark (e.g., “Brand X vs Competitors”)" />
              </SelectTrigger>
              <SelectContent>
                {isFetchingBenchmarks ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-body-sm text-muted-foreground">
                      Loading benchmarks...
                    </span>
                  </div>
                ) : benchmarks.length === 0 ? (
                  <div className="py-4 text-center text-body-sm text-muted-foreground">
                    No benchmarks available.{' '}
                    <a
                      href="/benchmarks"
                      className="text-brand-500 underline hover:text-brand-400"
                    >
                      Create one first
                    </a>
                    .
                  </div>
                ) : (
                  benchmarks.map((benchmark) => (
                    <SelectItem key={benchmark.id} value={benchmark.id}>
                      <div className="flex flex-col">
                        <span className="font-medium">{benchmark.name}</span>
                        <span className="text-body-sm text-muted-foreground">
                          {benchmark.domain}
                        </span>
                      </div>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            <p className="text-body-sm text-muted-foreground">
              Choose from your saved benchmarks to identify high-value gaps, such as{' '}
              <span className="font-medium">“Brand X vs Competitors”</span> or{' '}
              <span className="font-medium">“Industry Leaders”</span>.
            </p>
          </div>

          {/* Generate Button */}
          <Button
            type="submit"
            size="lg"
            className="w-full bg-brand-500 text-white shadow-[0_0_0_1px_rgba(91,124,255,0.65)] shadow-brand-500/30 hover:bg-brand-400 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            disabled={isDisabled}
            aria-label="Generate content briefs from selected benchmark"
          >
            {isLoading || isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Generating Briefs...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
                Generate Briefs
              </>
            )}
          </Button>
          {!hasBriefs && (
            <p className="text-body-sm text-muted-foreground">
              Your generated briefs will appear below. You can refine them or generate AI-ready
              content once they’re created.
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
