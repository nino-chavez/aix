/**
 * Content Briefs Page
 * Phase 5, Week 15-16: UI Components
 *
 * Main page for viewing and generating content briefs based on competitive benchmarks.
 */

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ContentBriefList } from '@/components/content-briefs/content-brief-list';
import { GenerateBriefsForm } from '@/components/content-briefs/generate-briefs-form';
import type { ContentBrief } from '@/types/content-brief';

export default function ContentBriefsPage() {
  const router = useRouter();
  const [briefs, setBriefs] = useState<ContentBrief[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [generatingBriefId, setGeneratingBriefId] = useState<string | undefined>();

  // Fetch content briefs on mount
  useEffect(() => {
    fetchBriefs();
  }, []);

  const fetchBriefs = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/content/briefs');
      if (!response.ok) {
        throw new Error(`Failed to fetch briefs: ${response.statusText}`);
      }

      const data = await response.json();
      setBriefs(data.briefs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load content briefs');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateBriefs = async (benchmarkId: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/content/briefs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ benchmarkId }),
      });

      if (!response.ok) {
        throw new Error(`Failed to generate briefs: ${response.statusText}`);
      }

      const data = await response.json();
      setBriefs(data.briefs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate content briefs');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateContent = async (briefId: string) => {
    try {
      setGeneratingBriefId(briefId);
      setError(null);

      const response = await fetch(`/api/content/briefs/${briefId}/generate`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error(`Failed to generate content: ${response.statusText}`);
      }

      // Navigate to editor after successful generation
      const data = await response.json();
      if (data.contentId) {
        router.push(`/content-briefs/${briefId}/edit?contentId=${data.contentId}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate content');
    } finally {
      setGeneratingBriefId(undefined);
    }
  };

  const handleRetry = () => {
    fetchBriefs();
  };

  return (
    <div className="container max-w-7xl py-8 space-y-8">
      {/* Page Header */}
      <div className="space-y-2">
        <h1 className="text-heading-2xl font-bold">
          Content Briefs
        </h1>
        <p className="text-body-lg text-muted-foreground max-w-3xl">
          Generate strategic content briefs based on competitive benchmarks. Each brief identifies high-value content opportunities with competitive insights and AEO optimization guidance.
        </p>
      </div>

      {/* Generate Briefs Form */}
      <GenerateBriefsForm
        onSubmit={handleGenerateBriefs}
        isLoading={isLoading}
      />

      {/* Content Briefs List */}
      <ContentBriefList
        briefs={briefs}
        isLoading={isLoading}
        error={error}
        onGenerateContent={handleGenerateContent}
        onRetry={handleRetry}
        onGenerateBriefs={() => {
          // Scroll to form when clicking "Generate Briefs" from empty state
          const form = document.querySelector('[data-generate-briefs-form]');
          form?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        generatingBriefId={generatingBriefId}
      />
    </div>
  );
}
