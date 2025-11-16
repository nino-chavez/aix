/**
 * Query Execution Page
 * Interface for running queries against multiple LLM providers
 */

// Force dynamic rendering (server actions need dynamic context)
export const dynamic = 'force-dynamic';

import { BrandContextIndicator } from '@/components/navigation/BrandContextIndicator';
import { ApiKeyStatusWrapper } from '@/components/dashboard/execute/ApiKeyStatusWrapper';

export const metadata = {
  title: 'Execute Query | AIQ',
  description: 'Run queries across multiple LLM providers and analyze citations',
};

interface PageProps {
  searchParams: Promise<{
    setId?: string;
    query?: string;
    providers?: string; // Comma-separated list: "claude,gpt4,gemini"
  }>;
}

export default async function ExecuteQueryPage({ searchParams }: PageProps) {
  const { setId, query, providers } = await searchParams;

  return (
    <div className="space-y-6 p-6 pb-32 min-h-screen">
      {/* Brand Context Indicator */}
      <BrandContextIndicator showDismiss />

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Execute Query</h1>
        <p className="text-white/70 mt-2">
          Run queries across multiple LLM providers to analyze citation patterns and competitive intelligence
        </p>
      </div>

      {/* Query Execution Form - Loaded with Suspense for progressive rendering */}
      <ApiKeyStatusWrapper
        querySetId={setId}
        initialQuery={query}
        initialProviders={providers}
      />
    </div>
  );
}
