/**
 * Generate Briefs Form
 * Phase 5, Week 15-16: UI Components
 *
 * Form for selecting a competitive benchmark and generating content briefs.
 */

'use client';

import { useState, useEffect } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

interface Benchmark {
  id: string;
  name: string;
  domain: string;
  createdAt: string;
}

interface GenerateBriefsFormProps {
  onSubmit: (benchmarkId: string) => void;
  isLoading: boolean;
}

export function GenerateBriefsForm({ onSubmit, isLoading }: GenerateBriefsFormProps) {
  const [benchmarks, setBenchmarks] = useState<Benchmark[]>([]);
  const [selectedBenchmarkId, setSelectedBenchmarkId] = useState<string>('');
  const [isFetchingBenchmarks, setIsFetchingBenchmarks] = useState(true);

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
    if (selectedBenchmarkId) {
      onSubmit(selectedBenchmarkId);
    }
  };

  const isDisabled = isLoading || isFetchingBenchmarks || !selectedBenchmarkId;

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
        <CardDescription className="text-body-md">
          Select a competitive benchmark to identify high-value content opportunities.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Benchmark Selection */}
          <div className="space-y-2">
            <label
              htmlFor="benchmark-select"
              className="text-body-md font-medium"
            >
              Competitive Benchmark
            </label>
            <Select
              value={selectedBenchmarkId}
              onValueChange={setSelectedBenchmarkId}
              disabled={isDisabled}
            >
              <SelectTrigger
                id="benchmark-select"
                className="w-full"
                aria-label="Select competitive benchmark"
              >
                <SelectValue placeholder="Select a benchmark..." />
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
                      className="text-brand-500 underline hover:text-brand-600"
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
          </div>

          {/* Generate Button */}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={isDisabled}
            aria-label="Generate content briefs from selected benchmark"
          >
            {isLoading ? (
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
        </form>
      </CardContent>
    </Card>
  );
}
