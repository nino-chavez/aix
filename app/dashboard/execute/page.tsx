/**
 * Query Execution Page
 * Interface for running queries against multiple LLM providers
 */

// Force dynamic rendering (server actions need dynamic context)
export const dynamic = 'force-dynamic';

import { QueryExecutionForm } from '@/components/dashboard/execute/QueryExecutionForm';
import { ApiKeyStatus } from '@/components/dashboard/execute/ApiKeyStatus';
import { validateApiKeys } from '@/app/actions/queries';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata = {
  title: 'Execute Query | AEO GEO Analytics',
  description: 'Run queries across multiple LLM providers and analyze citations',
};

interface PageProps {
  searchParams: Promise<{ setId?: string }>;
}

export default async function ExecuteQueryPage({ searchParams }: PageProps) {
  const { setId } = await searchParams;

  // Check API key status
  const apiKeyResult = await validateApiKeys();

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Execute Query</h1>
        <p className="text-muted-foreground mt-2">
          Run queries across multiple LLM providers to analyze citation patterns and gather AEO/GEO
          insights
        </p>
      </div>

      {/* API Key Status */}
      <ApiKeyStatus result={apiKeyResult} />

      {/* Query Execution Form */}
      {apiKeyResult.success && apiKeyResult.data && apiKeyResult.data.configured.length > 0 ? (
        <QueryExecutionForm
          configuredProviders={apiKeyResult.data.configured}
          querySetId={setId}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>No API Keys Configured</CardTitle>
            <CardDescription>
              You need to configure at least one LLM provider API key to execute queries.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Add API keys to your environment variables:
              </p>
              <pre className="bg-muted p-4 rounded-md text-xs overflow-x-auto">
                {`# .env.local
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
GOOGLE_AI_API_KEY=...
PERPLEXITY_API_KEY=pplx-...`}
              </pre>
              <p className="text-sm text-muted-foreground">
                After adding keys, restart your development server.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Query Types</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Problem-focused queries work best for AEO/GEO analysis. Focus on user problems,
              solutions, and decision-making queries.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Batch Execution</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Run multiple queries at once to build comprehensive datasets. Results are
              automatically saved to the database.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Cost Estimation</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Typical cost per query: $0.01-0.05 depending on provider and response length. Batch
              queries are executed in parallel for speed.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
