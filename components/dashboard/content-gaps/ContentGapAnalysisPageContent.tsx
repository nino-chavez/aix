/**
 * ContentGapAnalysisPageContent Component
 * Feature 4: Content Gap Analysis
 *
 * Provides form for analyzing content gaps and displays results
 */

'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2Icon, TargetIcon } from 'lucide-react';
import { GapAnalysisDashboard } from './GapAnalysisDashboard';
import type { ContentGapAnalysisResult } from '@/types/content-gap';

export function ContentGapAnalysisPageContent() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ContentGapAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    organizationDomain: '',
    competitorDomains: '',
    queries: '',
    dateRangeDays: 90,
    minGapThreshold: 30,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Parse domains and queries
      const competitorDomains = formData.competitorDomains
        .split('\n')
        .map((d) => d.trim())
        .filter((d) => d.length > 0);

      const queries = formData.queries
        .split('\n')
        .map((q) => q.trim())
        .filter((q) => q.length > 0);

      const response = await fetch('/api/content-gaps/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organization_id: 'org-demo', // TODO: Get from context
          organization_domain: formData.organizationDomain,
          competitor_domains: competitorDomains,
          queries,
          date_range_days: formData.dateRangeDays,
          min_gap_threshold: formData.minGapThreshold,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to analyze content gaps');
      }

      const data = await response.json();
      setResult(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Analysis Form */}
      <Card className="border-border bg-bg-secondary/50">
        <CardHeader>
          <CardTitle className="text-heading-lg">Analysis Settings</CardTitle>
          <CardDescription>Configure content gap analysis parameters</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Organization Domain */}
            <div className="space-y-2">
              <Label htmlFor="organizationDomain">Your Organization Domain</Label>
              <Input
                id="organizationDomain"
                name="organizationDomain"
                placeholder="example.com"
                value={formData.organizationDomain}
                onChange={(e) =>
                  setFormData({ ...formData, organizationDomain: e.target.value })
                }
                required
              />
            </div>

            {/* Competitor Domains */}
            <div className="space-y-2">
              <Label htmlFor="competitorDomains">Competitor Domains (one per line)</Label>
              <Textarea
                id="competitorDomains"
                name="competitorDomains"
                placeholder="competitor1.com&#10;competitor2.com&#10;competitor3.com"
                rows={4}
                value={formData.competitorDomains}
                onChange={(e) =>
                  setFormData({ ...formData, competitorDomains: e.target.value })
                }
                required
              />
              <p className="text-body-xs text-muted-foreground">
                Add 3-5 competitors for best results
              </p>
            </div>

            {/* Queries */}
            <div className="space-y-2">
              <Label htmlFor="queries">Queries to Analyze (one per line)</Label>
              <Textarea
                id="queries"
                name="queries"
                placeholder="how much do solar panels cost&#10;what is renewable energy&#10;solar panel installation guide"
                rows={6}
                value={formData.queries}
                onChange={(e) => setFormData({ ...formData, queries: e.target.value })}
                required
              />
              <p className="text-body-xs text-muted-foreground">
                Minimum 10 queries recommended for meaningful analysis
              </p>
            </div>

            {/* Date Range & Threshold */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="dateRangeDays">Date Range (days)</Label>
                <Select
                  name="dateRangeDays"
                  value={formData.dateRangeDays.toString()}
                  onValueChange={(value) =>
                    setFormData({ ...formData, dateRangeDays: parseInt(value) })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">Last 30 days</SelectItem>
                    <SelectItem value="60">Last 60 days</SelectItem>
                    <SelectItem value="90">Last 90 days</SelectItem>
                    <SelectItem value="180">Last 180 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="minGapThreshold">Min Gap Threshold (%)</Label>
                <Input
                  id="minGapThreshold"
                  name="minGapThreshold"
                  type="number"
                  min="0"
                  max="100"
                  value={formData.minGapThreshold}
                  onChange={(e) =>
                    setFormData({ ...formData, minGapThreshold: parseInt(e.target.value) })
                  }
                />
                <p className="text-body-xs text-muted-foreground">
                  Only show queries with coverage below this %
                </p>
              </div>
            </div>

            {/* Submit Button */}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <TargetIcon className="mr-2 h-4 w-4" />
                  Analyze Content Gaps
                </>
              )}
            </Button>

            {/* Error */}
            {error && (
              <div className="rounded-md bg-semantic-error/10 p-3 text-body-sm text-semantic-error">
                {error}
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Results Dashboard */}
      {result && (
        <div data-testid="gap-analysis-results">
          <GapAnalysisDashboard analysis={result} />
        </div>
      )}
    </div>
  );
}
