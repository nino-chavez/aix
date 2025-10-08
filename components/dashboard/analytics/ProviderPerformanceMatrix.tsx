/**
 * ProviderPerformanceMatrix component
 * Table displaying comprehensive provider metrics
 */

'use client';

import { TrendingUp, DollarSign, Clock, Globe } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { ProviderMetrics } from '@/app/actions/analytics';
import type { LLMProvider } from '@/lib/api/llm-client-base';

interface ProviderPerformanceMatrixProps {
  data: ProviderMetrics[];
}

const providerColors: Record<LLMProvider, string> = {
  claude: 'bg-blue-500',
  gemini: 'bg-green-500',
  gpt4: 'bg-purple-500',
  perplexity: 'bg-orange-500',
};

const providerNames: Record<LLMProvider, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

export function ProviderPerformanceMatrix({ data }: ProviderPerformanceMatrixProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No provider metrics available
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b">
            <th className="text-left py-3 px-4 font-semibold">Provider</th>
            <th className="text-right py-3 px-4 font-semibold">
              <div className="flex items-center justify-end gap-2">
                <TrendingUp className="h-4 w-4" />
                Citations/Query
              </div>
            </th>
            <th className="text-right py-3 px-4 font-semibold">
              <div className="flex items-center justify-end gap-2">
                <DollarSign className="h-4 w-4" />
                Cost/Citation
              </div>
            </th>
            <th className="text-right py-3 px-4 font-semibold">
              <div className="flex items-center justify-end gap-2">
                <Clock className="h-4 w-4" />
                Avg Latency
              </div>
            </th>
            <th className="text-right py-3 px-4 font-semibold">
              <div className="flex items-center justify-end gap-2">
                <Globe className="h-4 w-4" />
                Unique Domains
              </div>
            </th>
            <th className="text-right py-3 px-4 font-semibold">Total Citations</th>
            <th className="text-right py-3 px-4 font-semibold">Total Cost</th>
          </tr>
        </thead>
        <tbody>
          {data.map((metric) => (
            <tr key={metric.provider} className="border-b hover:bg-muted/50">
              <td className="py-4 px-4">
                <Badge
                  className={`${providerColors[metric.provider]} text-white`}
                >
                  {providerNames[metric.provider]}
                </Badge>
              </td>
              <td className="text-right py-4 px-4 font-semibold">
                {metric.citationsPerQuery.toFixed(2)}
              </td>
              <td className="text-right py-4 px-4 font-mono text-sm">
                ${metric.costPerCitation.toFixed(4)}
              </td>
              <td className="text-right py-4 px-4 text-sm">
                {metric.avgLatency.toLocaleString()}ms
              </td>
              <td className="text-right py-4 px-4">
                {metric.uniqueDomains}
              </td>
              <td className="text-right py-4 px-4 font-semibold">
                {metric.totalCitations.toLocaleString()}
              </td>
              <td className="text-right py-4 px-4 font-mono text-sm">
                ${metric.totalCost.toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Summary Row */}
      <div className="mt-4 pt-4 border-t">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Total Citations:</span>{' '}
            <span className="font-semibold">
              {data.reduce((sum, m) => sum + m.totalCitations, 0).toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Total Cost:</span>{' '}
            <span className="font-semibold font-mono">
              ${data.reduce((sum, m) => sum + m.totalCost, 0).toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Unique Domains:</span>{' '}
            <span className="font-semibold">
              {Math.max(...data.map(m => m.uniqueDomains))}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
