/**
 * Content Editor Page
 * Phase 5, Week 15-16: UI Components
 *
 * Edit generated content with AEO readiness score display.
 */

'use client';

import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { ContentEditor } from '@/components/content-generation/content-editor';
import { AEOReadinessDisplay } from '@/components/content-generation/aeo-readiness-display';
import type { ContentBrief } from '@/types/content-brief';
import type { AEOScore } from '@/types/aeo-score';

interface GeneratedContent {
  id: string;
  content: string;
  aeoScore: AEOScore | null;
  createdAt: string;
  updatedAt: string;
}

export default function ContentEditorPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const briefId = params.id as string;
  const contentId = searchParams.get('contentId');

  const [brief, setBrief] = useState<ContentBrief | null>(null);
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (briefId && contentId) {
      fetchData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [briefId, contentId]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Fetch brief and content in parallel
      const [briefResponse, contentResponse] = await Promise.all([
        fetch(`/api/content/briefs/${briefId}`),
        fetch(`/api/content/${contentId}`),
      ]);

      if (!briefResponse.ok) {
        throw new Error('Failed to fetch content brief');
      }

      if (!contentResponse.ok) {
        throw new Error('Failed to fetch generated content');
      }

      const [briefData, contentData] = await Promise.all([
        briefResponse.json(),
        contentResponse.json(),
      ]);

      setBrief(briefData);
      setGeneratedContent(contentData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load content');
    } finally {
      setIsLoading(false);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="container max-w-7xl py-8">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" aria-hidden="true" />
          <span className="ml-3 text-body-lg text-muted-foreground">
            Loading content...
          </span>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !brief || !generatedContent) {
    return (
      <div className="container max-w-7xl py-8 space-y-6">
        <Link href="/dashboard/content-briefs">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Briefs
          </Button>
        </Link>

        <Alert variant="destructive">
          <AlertTitle>Failed to Load Content</AlertTitle>
          <AlertDescription>
            <p>{error || 'Content not found'}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchData}
              className="mt-3"
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container max-w-7xl py-8 space-y-6">
      {/* Back Navigation */}
      <Link href="/dashboard/content-briefs">
        <Button variant="ghost" size="sm" className="gap-2">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Briefs
        </Button>
      </Link>

      {/* Page Header */}
      <div className="space-y-2">
        <h1 className="text-heading-2xl font-bold">
          Edit Content
        </h1>
        <p className="text-body-lg text-muted-foreground max-w-3xl">
          Refine your AI-generated content with real-time AEO readiness scoring.
          Changes are automatically saved as you type.
        </p>
      </div>

      {/* Editor Layout - Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Content Editor - Takes 2 columns on desktop */}
        <div className="lg:col-span-2">
          <ContentEditor
            contentId={generatedContent.id}
            initialContent={generatedContent.content}
            briefTitle={brief.targetQuery}
            wordCountTarget={{
              min: brief.wordCountMin,
              max: brief.wordCountMax,
            }}
          />
        </div>

        {/* AEO Score Display - Takes 1 column on desktop */}
        <div className="lg:col-span-1">
          <AEOReadinessDisplay
            score={generatedContent.aeoScore}
            isLoading={false}
          />
        </div>
      </div>
    </div>
  );
}
