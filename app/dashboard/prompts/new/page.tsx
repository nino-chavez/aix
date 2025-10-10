/**

export const dynamic = 'force-dynamic';

 * New Prompt Template Page
 *
 * Form for creating new prompt templates.
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPromptTemplate, validatePromptTemplate } from '@/app/actions/prompt-templates';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Save, Check, X } from 'lucide-react';
import Link from 'next/link';

export default function NewTemplatePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validation, setValidation] = useState<{
    valid: boolean;
    variables: string[];
    errors: string[];
  } | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    tags: '',
    template: '',
  });

  const handleTemplateChange = async (template: string) => {
    setFormData({ ...formData, template });

    if (template.trim()) {
      const result = await validatePromptTemplate(template);
      if (result.success && result.data) {
        setValidation(result.data);
      }
    } else {
      setValidation(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const tags = formData.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const result = await createPromptTemplate({
        name: formData.name,
        description: formData.description || undefined,
        category: formData.category || undefined,
        tags: tags.length > 0 ? tags : undefined,
        template: formData.template,
      });

      if (result.success && result.data) {
        router.push(`/dashboard/prompts/${result.data.id}`);
      } else {
        setError(result.error || 'Failed to create template');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Create Prompt Template
          </h1>
          <p className="mt-2 text-muted-foreground">
            Define a reusable prompt template with dynamic variables
          </p>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/prompts">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Library
          </Link>
        </Button>
      </div>

      {/* Error Message */}
      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-destructive">
              <X className="h-5 w-5" />
              <p>{error}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit}>
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Template Details</CardTitle>
                <CardDescription>
                  Basic information about your prompt template
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Name */}
                <div className="space-y-2">
                  <Label htmlFor="name">
                    Template Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="e.g., Product Comparison Query"
                    required
                  />
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder="Describe when and how to use this template"
                    rows={3}
                  />
                </div>

                {/* Category */}
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Input
                    id="category"
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value })
                    }
                    placeholder="e.g., comparison, how_to, research"
                  />
                </div>

                {/* Tags */}
                <div className="space-y-2">
                  <Label htmlFor="tags">Tags</Label>
                  <Input
                    id="tags"
                    value={formData.tags}
                    onChange={(e) =>
                      setFormData({ ...formData, tags: e.target.value })
                    }
                    placeholder="e.g., ecommerce, seo, marketing (comma-separated)"
                  />
                  <p className="text-xs text-muted-foreground">
                    Separate multiple tags with commas
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Template Content</CardTitle>
                <CardDescription>
                  Write your prompt using {'{'}variable_name{'}'} for dynamic
                  content
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Template */}
                <div className="space-y-2">
                  <Label htmlFor="template">
                    Prompt Template <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    id="template"
                    value={formData.template}
                    onChange={(e) => handleTemplateChange(e.target.value)}
                    placeholder="What are the best {category} for {use_case}?"
                    rows={8}
                    className="font-mono"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Use {'{'}curly braces{'}'} to define variables that can be
                    replaced dynamically
                  </p>
                </div>

                {/* Validation */}
                {validation && (
                  <div className="space-y-2">
                    {validation.valid ? (
                      <div className="flex items-center gap-2 text-sm text-green-600">
                        <Check className="h-4 w-4" />
                        <span>Template is valid</span>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {validation.errors.map((err, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2 text-sm text-destructive"
                          >
                            <X className="h-4 w-4" />
                            <span>{err}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="flex items-center justify-end gap-4">
              <Button variant="outline" type="button" asChild>
                <Link href="/dashboard/prompts">Cancel</Link>
              </Button>
              <Button
                type="submit"
                disabled={loading || !validation?.valid}
              >
                <Save className="mr-2 h-4 w-4" />
                {loading ? 'Creating...' : 'Create Template'}
              </Button>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Variables Preview */}
            {validation && validation.variables.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Detected Variables
                  </CardTitle>
                  <CardDescription>
                    {validation.variables.length} variable
                    {validation.variables.length !== 1 ? 's' : ''} found
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {validation.variables.map((variable) => (
                      <Badge key={variable} variant="secondary">
                        {'{'}
                        {variable}
                        {'}'}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Help */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Variable Syntax</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <h4 className="font-semibold mb-1">Valid Variables:</h4>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• {'{'}category{'}'}</li>
                    <li>• {'{'}use_case{'}'}</li>
                    <li>• {'{'}target_audience{'}'}</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Rules:</h4>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• Start with letter or underscore</li>
                    <li>• Use only letters, numbers, underscores</li>
                    <li>• Balanced opening/closing braces</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Examples */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Example Templates</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <h4 className="font-semibold mb-1">Comparison:</h4>
                  <p className="text-muted-foreground font-mono text-xs bg-muted p-2 rounded">
                    Compare {'{'}product_a{'}'} vs {'{'}product_b{'}'} for{' '}
                    {'{'}use_case{'}'}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold mb-1">How-To:</h4>
                  <p className="text-muted-foreground font-mono text-xs bg-muted p-2 rounded">
                    How to {'{'}action{'}'} for {'{'}audience{'}'}?
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Best-Of:</h4>
                  <p className="text-muted-foreground font-mono text-xs bg-muted p-2 rounded">
                    What are the best {'{'}category{'}'} for {'{'}purpose{'}'}
                    ?
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
