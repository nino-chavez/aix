/**
 * Prompt Template Detail Page
 *
 * View and manage individual prompt templates with version history.
 */

export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  getPromptTemplate,
  getTemplateVersionHistory,
} from '@/app/actions/prompt-templates';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeft,
  Edit,
  Trash2,
  Copy,
  Star,
  Clock,
  TrendingUp,
  GitBranch,
} from 'lucide-react';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Template Details | AEO/GEO Platform',
  description: 'View and manage prompt template',
};

interface PageProps {
  params: Promise<{
    templateId: string;
  }>;
}

async function TemplateDetails({ templateId }: { templateId: string }) {
  const result = await getPromptTemplate(templateId);

  if (!result.success || !result.data) {
    notFound();
  }

  const template = result.data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold">{template.name}</h1>
            {template.category && (
              <Badge variant="outline">{template.category}</Badge>
            )}
            {template.version > 1 && (
              <Badge variant="secondary">v{template.version}</Badge>
            )}
          </div>
          {template.description && (
            <p className="text-muted-foreground">{template.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/dashboard/prompts/${templateId}/edit`}>
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
          <Button variant="outline" size="sm">
            <Star className="mr-2 h-4 w-4" />
            Favorite
          </Button>
          <Button variant="outline" size="sm">
            <Copy className="mr-2 h-4 w-4" />
            Duplicate
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Usage Count
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-2xl font-bold">{template.usage_count}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Version
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-muted-foreground" />
              <span className="text-2xl font-bold">v{template.version}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Variables
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold">
                {Array.isArray(template.variables) ? template.variables.length : 0}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Created
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">
                {new Date(template.created_at).toLocaleDateString()}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Template Content */}
      <Card>
        <CardHeader>
          <CardTitle>Template</CardTitle>
          <CardDescription>
            Use variables in {'{'}curly braces{'}'} for dynamic content
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg bg-muted p-4">
            <pre className="whitespace-pre-wrap font-mono text-sm">
              {template.template}
            </pre>
          </div>

          {/* Variables */}
          {Array.isArray(template.variables) && template.variables.length > 0 && (
            <div className="mt-4">
              <h4 className="text-sm font-semibold mb-2">Variables:</h4>
              <div className="flex flex-wrap gap-2">
                {template.variables.map((variable) => (
                  <Badge key={variable} variant="secondary">
                    {'{'}
                    {variable}
                    {'}'}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Tags */}
          {template.tags && template.tags.length > 0 && (
            <div className="mt-4">
              <h4 className="text-sm font-semibold mb-2">Tags:</h4>
              <div className="flex flex-wrap gap-2">
                {template.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Version History */}
      <Suspense
        fallback={<div className="h-64 animate-pulse rounded-lg bg-muted" />}
      >
        <VersionHistory templateId={templateId} />
      </Suspense>

      {/* Danger Zone */}
      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="text-destructive">Danger Zone</CardTitle>
          <CardDescription>
            Irreversible actions - proceed with caution
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" size="sm">
            <Trash2 className="mr-2 h-4 w-4" />
            Delete Template
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

async function VersionHistory({ templateId }: { templateId: string }) {
  const result = await getTemplateVersionHistory(templateId);

  if (!result.success || !result.data || result.data.length === 0) {
    return null;
  }

  const versions = result.data;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Version History</CardTitle>
            <CardDescription>
              {versions.length} version{versions.length !== 1 ? 's' : ''}
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href={`/dashboard/prompts/${templateId}/new-version`}>
              <GitBranch className="mr-2 h-4 w-4" />
              New Version
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {versions.map((version) => (
            <div
              key={version.id}
              className="rounded-lg border p-4 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-semibold">{version.name}</h4>
                    <Badge variant={version.is_latest ? 'default' : 'secondary'}>
                      v{version.version}
                    </Badge>
                    {version.is_latest && (
                      <Badge variant="outline" className="text-xs">
                        Latest
                      </Badge>
                    )}
                  </div>
                  {version.description && (
                    <p className="text-sm text-muted-foreground mb-2">
                      {version.description}
                    </p>
                  )}
                  <p className="text-sm font-mono bg-muted/50 p-2 rounded">
                    {version.template.length > 150
                      ? `${version.template.substring(0, 150)}...`
                      : version.template}
                  </p>
                  <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {new Date(version.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!version.is_latest && (
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/dashboard/prompts/${version.id}`}>
                        View
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default async function TemplateDetailPage({ params }: PageProps) {
  const { templateId } = await params;

  return (
    <div className="space-y-8">
      {/* Back Button */}
      <Button variant="ghost" size="sm" asChild>
        <Link href="/dashboard/prompts">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Library
        </Link>
      </Button>

      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-lg bg-muted" />}
      >
        <TemplateDetails templateId={templateId} />
      </Suspense>
    </div>
  );
}
