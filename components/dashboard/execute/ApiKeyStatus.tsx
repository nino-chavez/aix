/**
 * API Key Status Component
 * Shows which LLM provider API keys are configured
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import type { LLMProvider } from '@/lib/api/llm-client-base';

interface ApiKeyStatusProps {
  result: {
    success: boolean;
    data?: {
      configured: LLMProvider[];
      missing: LLMProvider[];
    };
    error?: string;
  };
}

const PROVIDER_LABELS: Record<LLMProvider, string> = {
  claude: 'Claude (Anthropic)',
  gemini: 'Gemini (Google)',
  gpt4: 'GPT-4 (OpenAI)',
  perplexity: 'Perplexity',
};

export function ApiKeyStatus({ result }: ApiKeyStatusProps) {
  if (!result.success || !result.data) {
    return (
      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <XCircle className="h-5 w-5" />
            API Key Validation Failed
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{result.error || 'Unknown error'}</p>
        </CardContent>
      </Card>
    );
  }

  const { configured, missing } = result.data;
  const hasAnyConfigured = configured.length > 0;

  return (
    <Card className={hasAnyConfigured ? 'border-green-500' : 'border-yellow-500'}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {hasAnyConfigured ? (
            <>
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              API Keys Configured
            </>
          ) : (
            <>
              <AlertCircle className="h-5 w-5 text-yellow-500" />
              No API Keys Found
            </>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {/* Configured Providers */}
          {configured.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">Ready to use:</p>
              <div className="flex flex-wrap gap-2">
                {configured.map((provider) => (
                  <Badge key={provider} variant="default" className="bg-green-500">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    {PROVIDER_LABELS[provider]}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Missing Providers */}
          {missing.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2 text-muted-foreground">Not configured:</p>
              <div className="flex flex-wrap gap-2">
                {missing.map((provider) => (
                  <Badge key={provider} variant="outline" className="text-muted-foreground">
                    <XCircle className="h-3 w-3 mr-1" />
                    {PROVIDER_LABELS[provider]}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
