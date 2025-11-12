/**
 * Prompt Library Dashboard
 *
 * Manage and organize reusable prompt templates.
 */

export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import type { Metadata } from 'next';
import { listPromptTemplates, getPopularTemplates } from '@/app/actions/prompt-templates';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Star, Clock, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { PromptLibraryExportButton } from '@/components/dashboard/prompts/PromptLibraryExportButton';

export const metadata: Metadata = {
  title: 'Prompt Library | AIQ',
  description: 'Manage reusable prompt templates with versioning',
};

async function PromptTemplateList() {
  const result = await listPromptTemplates({ limit: 50 });

  if (!result.success || !result.data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Your Templates</CardTitle>
          <CardDescription>Reusable prompt templates</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {result.error || 'Failed to load templates'}
          </p>
        </CardContent>
      </Card>
    );
  }

  const templates = result.data;

  if (templates.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Your Templates</CardTitle>
          <CardDescription>Reusable prompt templates</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <div className="mx-auto h-12 w-12 text-muted-foreground mb-4">
              <svg
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold mb-2">No templates yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Create your first prompt template to get started
            </p>
            <Button asChild>
              <Link href="/dashboard/prompts/new">
                <Plus className="mr-2 h-4 w-4" />
                Create Template
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Your Templates</CardTitle>
            <CardDescription>
              {templates.length} reusable prompt{templates.length !== 1 ? 's' : ''}
            </CardDescription>
          </div>
          <Button asChild>
            <Link href="/dashboard/prompts/new">
              <Plus className="mr-2 h-4 w-4" />
              New Template
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {templates.map((template) => (
            <Link
              key={template.id}
              href={`/dashboard/prompts/${template.id}`}
              className="block"
            >
              <div className="rounded-lg border p-4 hover:bg-muted/50 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold">{template.name}</h3>
                      {template.category && (
                        <Badge variant="outline" className="text-xs">
                          {template.category}
                        </Badge>
                      )}
                      {template.version > 1 && (
                        <Badge variant="secondary" className="text-xs">
                          v{template.version}
                        </Badge>
                      )}
                    </div>
                    {template.description && (
                      <p className="text-sm text-muted-foreground mb-2">
                        {template.description}
                      </p>
                    )}
                    <p className="text-sm font-mono bg-muted/50 p-2 rounded">
                      {template.template.length > 100
                        ? `${template.template.substring(0, 100)}...`
                        : template.template}
                    </p>
                    <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                      {template.usage_count > 0 && (
                        <span className="flex items-center gap-1">
                          <TrendingUp className="h-3 w-3" />
                          {template.usage_count} uses
                        </span>
                      )}
                      {Array.isArray(template.variables) && template.variables.length > 0 && (
                        <span>
                          {template.variables.length} variable
                          {template.variables.length !== 1 ? 's' : ''}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(template.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

async function PopularTemplates() {
  const result = await getPopularTemplates(5);

  if (!result.success || !result.data || result.data.length === 0) {
    return null;
  }

  const templates = result.data;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="h-5 w-5 text-yellow-500" />
          Popular Templates
        </CardTitle>
        <CardDescription>Most used templates in your organization</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {templates.map((template, index) => (
            <Link
              key={template.id}
              href={`/dashboard/prompts/${template.id}`}
              className="block"
            >
              <div className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {index + 1}
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm">{template.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {template.usage_count} uses
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function PromptsPage() {
  return (
    <div className="space-y-8 p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Prompt Library</h1>
          <p className="mt-2 text-white/70">
            Create, version, and reuse prompt templates for systematic prompt engineering
          </p>
        </div>
        <div className="flex gap-2">
          <PromptLibraryExportButton latestOnly={true} />
          <Button asChild>
            <Link href="/dashboard/prompts/new">
              <Plus className="mr-2 h-4 w-4" />
              New Template
            </Link>
          </Button>
        </div>
      </div>

      {/* Layout */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main content - spans 2 columns */}
        <div className="lg:col-span-2">
          <Suspense
            fallback={
              <div className="h-96 animate-pulse rounded-lg bg-muted" />
            }
          >
            <PromptTemplateList />
          </Suspense>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Suspense
            fallback={
              <div className="h-64 animate-pulse rounded-lg bg-muted" />
            }
          >
            <PopularTemplates />
          </Suspense>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/dashboard/prompts/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Create Template
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/dashboard/prompts/tests">
                  <TrendingUp className="mr-2 h-4 w-4" />
                  A/B Tests
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
