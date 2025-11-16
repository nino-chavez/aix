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
import { Plus, Star, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { PromptLibraryExportButton } from '@/components/dashboard/prompts/PromptLibraryExportButton';
import { PromptLibraryContent } from '@/components/dashboard/prompts/PromptLibraryContent';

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

  return <PromptLibraryContent initialTemplates={result.data} />;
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
          <Star className="h-5 w-5 text-amber-400" />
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
          <Button asChild className="bg-purple-500 hover:bg-purple-600 text-white">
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
