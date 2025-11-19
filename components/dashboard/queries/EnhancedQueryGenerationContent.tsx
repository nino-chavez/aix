/**
 * EnhancedQueryGenerationContent Component
 * Feature 3: Enhanced Query Generation
 *
 * Provides form for semantic-first query generation
 */

'use client';

import { useState, useEffect } from 'react';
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
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Loader2Icon, SparklesIcon, CheckCircle2Icon } from 'lucide-react';
import type { QueryGenerationResult } from '@/types/query-generation';
import { getQueryCollections } from '@/app/actions/query-collections';
import { QueryTagSelector } from '@/components/queries/QueryTagSelector';
import { VariableInput } from './VariableInput';
import type { QueryCollection } from '@/types/query-generation';

export function EnhancedQueryGenerationContent() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QueryGenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [collections, setCollections] = useState<QueryCollection[]>([]);
  const [formData, setFormData] = useState({
    domain: '',
    keyphrases: '',
    funnel: 'consideration',
    intent: 'compare_options',
    targetCount: 80,
    queriesPerKeyphrase: 5,
    crossStageRatio: 0.2,
    useTemplateGapFilling: false,
    collectionId: '',
    tagIds: [] as string[],
    variables: {} as Record<string, string[]>,
  });

  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollections = async () => {
    try {
      const result = await getQueryCollections();
      if (result.success && result.data) {
        setCollections(result.data);
      }
    } catch (error) {
      console.error('Error loading collections:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Parse keyphrases
      const keyphrases = formData.keyphrases
        .split('\n')
        .map((k) => k.trim())
        .filter((k) => k.length > 0);

      const response = await fetch('/api/queries/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organization_id: 'org-demo', // TODO: Get from context
          domain: formData.domain,
          keyphrases,
          taxonomy: {
            funnel: formData.funnel,
            intent: formData.intent,
          },
          target_count: formData.targetCount,
          queries_per_keyphrase: formData.queriesPerKeyphrase,
          cross_stage_ratio: formData.crossStageRatio,
          use_template_gap_filling: formData.useTemplateGapFilling,
          collection_id: formData.collectionId || undefined,
          tags: formData.tagIds.length > 0 ? formData.tagIds : undefined,
          variables: Object.keys(formData.variables).length > 0 ? formData.variables : undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate queries');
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
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Form */}
      <Card className="border-border bg-bg-secondary/50">
        <CardHeader>
          <CardTitle className="text-heading-lg">Generation Settings</CardTitle>
          <CardDescription>Configure query generation parameters</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Domain */}
            <div className="space-y-2">
              <Label htmlFor="domain">Organization Domain</Label>
              <Input
                id="domain"
                name="domain"
                placeholder="example.com"
                value={formData.domain}
                onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                required
              />
            </div>

            {/* Keyphrases */}
            <div className="space-y-2">
              <Label htmlFor="keyphrases">Keyphrases (one per line)</Label>
              <Textarea
                id="keyphrases"
                name="keyphrases"
                placeholder="solar panels&#10;renewable energy&#10;green technology"
                rows={6}
                value={formData.keyphrases}
                onChange={(e) => setFormData({ ...formData, keyphrases: e.target.value })}
                required
              />
            </div>

            {/* Taxonomy */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="funnel">Funnel Stage</Label>
                <Select
                  name="funnel"
                  value={formData.funnel}
                  onValueChange={(value) => setFormData({ ...formData, funnel: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="awareness">Awareness</SelectItem>
                    <SelectItem value="consideration">Consideration</SelectItem>
                    <SelectItem value="evaluation">Evaluation</SelectItem>
                    <SelectItem value="purchase">Purchase</SelectItem>
                    <SelectItem value="post_purchase">Post-Purchase</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="intent">User Intent</Label>
                <Select
                  name="intent"
                  value={formData.intent}
                  onValueChange={(value) => setFormData({ ...formData, intent: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="learn_concept">Learn Concept</SelectItem>
                    <SelectItem value="solve_problem">Solve Problem</SelectItem>
                    <SelectItem value="compare_options">Compare Options</SelectItem>
                    <SelectItem value="evaluate_product">Evaluate Product</SelectItem>
                    <SelectItem value="buy_product">Buy Product</SelectItem>
                    <SelectItem value="troubleshoot">Troubleshoot</SelectItem>
                    <SelectItem value="get_inspired">Get Inspired</SelectItem>
                    <SelectItem value="explore_topic">Explore Topic</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Target Count */}
            <div className="space-y-2">
              <Label htmlFor="targetCount">Target Query Count</Label>
              <Input
                id="targetCount"
                name="targetCount"
                type="number"
                min="10"
                max="500"
                value={formData.targetCount}
                onChange={(e) =>
                  setFormData({ ...formData, targetCount: parseInt(e.target.value) })
                }
              />
            </div>

            {/* Collection Selector */}
            <div className="space-y-2">
              <Label htmlFor="collection">Collection (Optional)</Label>
              <Select
                value={formData.collectionId}
                onValueChange={(value) =>
                  setFormData({ ...formData, collectionId: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a collection (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {collections.map((collection) => (
                    <SelectItem key={collection.id} value={collection.id}>
                      {collection.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Tags */}
            <div className="space-y-2">
              <Label>Tags (Optional)</Label>
              <QueryTagSelector
                selectedTagIds={formData.tagIds}
                onSelectionChange={(tagIds) =>
                  setFormData({ ...formData, tagIds })
                }
              />
            </div>

            {/* Variables */}
            <div className="space-y-2">
              <Label>Variables (Optional)</Label>
              <VariableInput
                variables={formData.variables}
                onVariablesChange={(variables) =>
                  setFormData({ ...formData, variables })
                }
              />
            </div>

            {/* Template Gap Filling */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="useTemplateGapFilling"
                name="useTemplateGapFilling"
                checked={formData.useTemplateGapFilling}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, useTemplateGapFilling: checked as boolean })
                }
              />
              <Label htmlFor="useTemplateGapFilling" className="font-normal">
                Enable template gap-filling (if semantic expansion falls short)
              </Label>
            </div>

            {/* Submit Button */}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <SparklesIcon className="mr-2 h-4 w-4" />
                  Generate Queries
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

      {/* Results */}
      {result && (
        <div className="space-y-6">
          {/* Metadata */}
          <Card className="border-border bg-bg-secondary/50" data-testid="generation-metadata">
            <CardHeader>
              <CardTitle className="text-heading-lg">Generation Results</CardTitle>
              <CardDescription>
                Generated {result.metadata.actualCount} queries in {result.metadata.generationTime}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-md bg-bg-primary p-3">
                  <p className="text-body-xs text-muted-foreground">Total Generated</p>
                  <p className="mt-1 text-heading-sm font-bold text-foreground">
                    {result.metadata.totalGenerated}
                  </p>
                </div>

                <div className="rounded-md bg-bg-primary p-3">
                  <p className="text-body-xs text-muted-foreground">Semantic Count</p>
                  <p className="mt-1 text-heading-sm font-bold text-brand-400">
                    {result.metadata.semanticCount}
                  </p>
                </div>

                <div className="rounded-md bg-bg-primary p-3">
                  <p className="text-body-xs text-muted-foreground">Template Count</p>
                  <p className="mt-1 text-heading-sm font-bold text-muted-foreground">
                    {result.metadata.templateCount}
                  </p>
                </div>

                <div className="rounded-md bg-bg-primary p-3">
                  <p className="text-body-xs text-muted-foreground">Deduplicated</p>
                  <p className="mt-1 text-heading-sm font-bold text-muted-foreground">
                    {result.metadata.deduplicatedCount}
                  </p>
                </div>
              </div>

              {/* Stage Allocation */}
              <div data-testid="stage-allocation">
                <p className="mb-2 text-body-sm font-medium text-foreground">Stage Allocation</p>
                <div className="space-y-2">
                  {Object.entries(result.stageAllocation).map(([stage, count]) => (
                    <div key={stage} className="flex items-center justify-between">
                      <span className="text-body-sm text-muted-foreground">{stage}</span>
                      <Badge variant="outline">{count} queries</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Query List */}
          <Card className="border-border bg-bg-secondary/50" data-testid="query-results">
            <CardHeader>
              <CardTitle className="text-heading-lg">
                Generated Queries ({result.queries.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2" data-testid="query-items">
                {result.queries.slice(0, 20).map((query, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 rounded-md border border-border bg-bg-primary p-3"
                    data-testid="query-item"
                  >
                    <CheckCircle2Icon className="mt-0.5 h-4 w-4 flex-shrink-0 text-semantic-success" />
                    <div className="flex-1">
                      <p className="text-body-sm text-foreground">{query.text}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs">
                          {query.taxonomy.funnel}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {query.taxonomy.intent}
                        </Badge>
                        <Badge
                          variant={query.source === 'semantic' ? 'default' : 'secondary'}
                          className="text-xs"
                        >
                          {query.source}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
                {result.queries.length > 20 && (
                  <p className="text-center text-body-sm text-muted-foreground">
                    +{result.queries.length - 20} more queries
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
