/**
 * Query Execution Page
 * Interface for running queries against multiple LLM providers
 */

// Force dynamic rendering (server actions need dynamic context)
export const dynamic = 'force-dynamic';

import { QueryExecutionForm } from '@/components/dashboard/execute/QueryExecutionForm';
import { ApiKeyStatus } from '@/components/dashboard/execute/ApiKeyStatus';
import { BrandContextIndicator } from '@/components/navigation/BrandContextIndicator';
import { validateApiKeys } from '@/app/actions/queries';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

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

  // Check API key status
  const apiKeyResult = await validateApiKeys();

  return (
    <div className="space-y-6 p-6">
      {/* Brand Context Indicator */}
      <BrandContextIndicator showDismiss />

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Execute Query</h1>
        <p className="text-white/70 mt-2">
          Run queries across multiple LLM providers to analyze citation patterns and competitive intelligence
        </p>
      </div>

      {/* API Key Status */}
      <ApiKeyStatus result={apiKeyResult} />

      {/* Query Execution Form */}
      {apiKeyResult.success && apiKeyResult.data && apiKeyResult.data.configured.length > 0 ? (
        <QueryExecutionForm
          configuredProviders={apiKeyResult.data.configured}
          querySetId={setId}
          initialQuery={query}
          initialProviders={providers}
        />
      ) : (
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-8 backdrop-blur-sm">
          <h2 className="text-xl font-semibold text-white mb-2">No API Keys Configured</h2>
          <p className="text-sm text-white/60 mb-6">
            You need to configure at least one LLM provider API key to execute queries.
          </p>

          <div className="space-y-4">
            <p className="text-sm text-white/70">
              Add API keys to your environment variables:
            </p>
            <pre className="bg-black/40 border border-white/10 p-4 rounded-md text-xs overflow-x-auto text-white/80">
              {`# .env.local
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
GOOGLE_AI_API_KEY=...
PERPLEXITY_API_KEY=pplx-...`}
            </pre>
            <p className="text-sm text-white/60">
              After adding keys, restart your development server.
            </p>
          </div>
        </div>
      )}

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <h3 className="text-sm font-semibold text-white mb-3">Query Types</h3>
          <p className="text-xs text-white/60">
            Problem-focused queries work best for citation analysis. Focus on user problems,
            solutions, and decision-making queries.
          </p>
        </div>

        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <h3 className="text-sm font-semibold text-white mb-3">Batch Execution</h3>
          <p className="text-xs text-white/60">
            Run multiple queries at once to build comprehensive datasets. Results are
            automatically saved to the database.
          </p>
        </div>

        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <h3 className="text-sm font-semibold text-white mb-3">Cost Estimation</h3>
          <p className="text-xs text-white/60">
            Typical cost per query: $0.01-0.05 depending on provider and response length. Batch
            queries are executed in parallel for speed.
          </p>
        </div>
      </div>
    </div>
  );
}
