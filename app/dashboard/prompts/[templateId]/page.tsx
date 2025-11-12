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
} from '@/app/actions/prompt-templates';
import { createClient } from '@/lib/supabase/server';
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
import { PromptTemplateDetailContainer } from '@/components/dashboard/prompts/PromptTemplateDetailContainer';

export const metadata: Metadata = {
  title: 'Template Details | AIQ',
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

  // Get user and organization info
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  const { data: userOrg } = await supabase
    .from('user_organizations')
    .select('organization_id')
    .eq('user_id', user.id)
    .single();

  if (!userOrg) {
    notFound();
  }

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

      {/* Tabbed Interface with Data Loading */}
      <PromptTemplateDetailContainer
        templateId={templateId}
        template={{
          template: template.template,
          variables: template.variables,
          tags: template.tags,
          description: template.description,
        }}
        templateName={template.name}
        organizationId={userOrg.organization_id}
        userId={user.id}
      />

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
