/**
 * API Key Status Wrapper
 * Server component that validates API keys and renders appropriate UI
 * Used with Suspense boundary for progressive loading
 */

import { Suspense } from 'react';
import { QueryExecutionForm } from './QueryExecutionForm';
import { validateApiKeys } from '@/app/actions/queries';

interface ApiKeyStatusWrapperProps {
  querySetId?: string;
  initialQuery?: string;
  initialProviders?: string;
}

async function ApiKeyStatusContent({ 
  querySetId, 
  initialQuery, 
  initialProviders 
}: ApiKeyStatusWrapperProps) {
  const apiKeyResult = await validateApiKeys();

  if (apiKeyResult.success && apiKeyResult.data && apiKeyResult.data.configured.length > 0) {
    return (
      <QueryExecutionForm
        configuredProviders={apiKeyResult.data.configured}
        querySetId={querySetId}
        initialQuery={initialQuery}
        initialProviders={initialProviders}
      />
    );
  }

  return (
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
  );
}

function ApiKeyStatusSkeleton() {
  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-xl p-8 backdrop-blur-sm animate-pulse">
      <div className="h-6 w-64 bg-white/10 rounded mb-4" />
      <div className="h-4 w-96 bg-white/10 rounded mb-6" />
      <div className="space-y-3">
        <div className="h-4 w-48 bg-white/10 rounded" />
        <div className="h-32 w-full bg-white/10 rounded" />
        <div className="h-4 w-64 bg-white/10 rounded" />
      </div>
    </div>
  );
}

export function ApiKeyStatusWrapper(props: ApiKeyStatusWrapperProps) {
  return (
    <Suspense fallback={<ApiKeyStatusSkeleton />}>
      <ApiKeyStatusContent {...props} />
    </Suspense>
  );
}

