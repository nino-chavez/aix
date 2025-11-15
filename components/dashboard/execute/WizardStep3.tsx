/**
 * Wizard Step 3: Results Review
 * Display execution results with option to refine/re-run
 */

'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2,
  XCircle,
  DollarSign,
  Clock,
  LinkIcon,
  FileText,
  RefreshCw,
} from 'lucide-react';
import Link from 'next/link';
import type { LLMProvider } from '@/lib/api/llm-client-base';

const PROVIDER_LABELS: Record<LLMProvider, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

interface WizardStep3Props {
  result: {
    success: boolean;
    data?: {
      totalResponses?: number;
      completedQueries?: number;
      totalCitations: number;
      totalCost: number;
      executionTimeMs: number;
      batchId?: string;
      results?: Array<{
        provider: LLMProvider;
        responseText: string;
        citationCount: number;
        cost: number;
        latencyMs: number;
      }>;
    };
    error?: string;
  };
  mode: 'single' | 'batch';
  onRefine: () => void;
}

export function WizardStep3({
  result,
  mode,
  onRefine,
}: WizardStep3Props) {
  if (!result) return null;

  return (
    <Card className={result.success ? 'border-green-500' : 'border-destructive'}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {result.success ? (
            <>
              {mode === 'batch' && result.data?.batchId ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-blue-500" />
                  Batch Queued
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  Execution Complete
                </>
              )}
            </>
          ) : (
            <>
              <XCircle className="h-5 w-5 text-destructive" />
              Execution Failed
            </>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {result.success && result.data ? (
          <div className="space-y-4">
            {/* Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-gray-300">Responses</p>
                <p className="text-2xl font-bold">
                  {result.data.totalResponses || result.data.completedQueries || 0}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-300">Citations</p>
                <p className="text-2xl font-bold">{result.data.totalCitations || 0}</p>
              </div>
              <div>
                <p className="text-sm text-gray-300 flex items-center gap-1">
                  <DollarSign className="h-3 w-3" />
                  Total Cost
                </p>
                <p className="text-2xl font-bold">${(result.data.totalCost || 0).toFixed(4)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-300 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Time
                </p>
                <p className="text-2xl font-bold">
                  {((result.data.executionTimeMs || 0) / 1000).toFixed(1)}s
                </p>
              </div>
            </div>

            {/* Single Query Results */}
            {mode === 'single' && result.data.results && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Provider Results:</p>
                {result.data.results.map((providerResult) => (
                  <div
                    key={providerResult.provider}
                    className="border rounded-md p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <Badge>{PROVIDER_LABELS[providerResult.provider]}</Badge>
                      <div className="flex gap-3 text-sm text-gray-300">
                        <span>
                          <LinkIcon className="h-3 w-3 inline mr-1" />
                          {providerResult.citationCount} citations
                        </span>
                        <span>
                          <DollarSign className="h-3 w-3 inline mr-1" />
                          ${providerResult.cost.toFixed(4)}
                        </span>
                        <span>
                          <Clock className="h-3 w-3 inline mr-1" />
                          {providerResult.latencyMs}ms
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-300 line-clamp-3">
                      {providerResult.responseText}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-4 border-t">
              <Button onClick={onRefine} variant="outline" className="flex-1">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refine & Re-run
              </Button>
              <Link href="/dashboard/analytics" className="flex-1">
                <Button variant="default" className="w-full">
                  <FileText className="h-4 w-4 mr-2" />
                  View in Analytics
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-destructive">{result.error || 'Unknown error'}</p>
            <Button onClick={onRefine} variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

