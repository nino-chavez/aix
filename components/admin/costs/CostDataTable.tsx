/**
 * Cost Data Table Component
 * Displays recent cost records in a table format
 */

'use client';

import type { LLMProvider } from '@/lib/api/llm-client-base';

interface CostRecord {
  id: string;
  provider: LLMProvider;
  cost: number;
  queryText: string;
  createdAt: string;
}

interface CostDataTableProps {
  data: CostRecord[];
}

const PROVIDER_NAMES: Record<LLMProvider, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

const PROVIDER_COLORS: Record<LLMProvider, string> = {
  claude: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  gemini: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  gpt4: 'bg-green-500/10 text-green-400 border-green-500/20',
  perplexity: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
};

export function CostDataTable({ data }: CostDataTableProps) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-background-secondary border border-border-primary rounded-lg p-6">
        <h3 className="text-heading-sm mb-6">Recent Queries</h3>
        <div className="flex items-center justify-center h-32">
          <p className="text-body-md text-text-tertiary">No recent queries</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background-secondary border border-border-primary rounded-lg p-6">
      <h3 className="text-heading-sm mb-6">Recent Queries</h3>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border-primary">
              <th className="text-left py-3 px-4 text-body-sm font-medium text-text-secondary">
                Date
              </th>
              <th className="text-left py-3 px-4 text-body-sm font-medium text-text-secondary">
                Provider
              </th>
              <th className="text-left py-3 px-4 text-body-sm font-medium text-text-secondary">
                Query
              </th>
              <th className="text-right py-3 px-4 text-body-sm font-medium text-text-secondary">
                Cost
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((record) => (
              <tr
                key={record.id}
                className="border-b border-border-primary last:border-0 hover:bg-background-primary/50 transition-colors duration-150"
              >
                <td className="py-3 px-4 text-body-sm text-text-tertiary">
                  {new Date(record.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-body-xs font-medium ${
                      PROVIDER_COLORS[record.provider]
                    }`}
                  >
                    {PROVIDER_NAMES[record.provider]}
                  </span>
                </td>
                <td className="py-3 px-4 text-body-sm text-text-primary max-w-md truncate">
                  {record.queryText}
                </td>
                <td className="py-3 px-4 text-body-sm font-medium text-text-primary text-right">
                  ${record.cost.toFixed(4)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.length >= 10 && (
        <div className="mt-4 text-center">
          <p className="text-body-sm text-text-tertiary">
            Showing 10 most recent queries
          </p>
        </div>
      )}
    </div>
  );
}
