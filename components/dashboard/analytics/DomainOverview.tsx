/**
 * DomainOverview component
 * Displays key statistics and metrics for a specific domain
 */

'use client';

import { TrendingUp, Calendar, Target, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { DomainDetail } from '@/app/actions/analytics';
import type { LLMProvider } from '@/lib/api/llm-client-base';

interface DomainOverviewProps {
  data: DomainDetail;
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

export function DomainOverview({ data }: DomainOverviewProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Citations */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Total Citations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{data.totalCitations.toLocaleString()}</div>
          <p className="text-xs text-muted-foreground mt-1">
            {data.citationRate}% of all queries
          </p>
        </CardContent>
      </Card>

      {/* Average Position */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <Target className="h-4 w-4" />
            Average Position
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">#{data.avgPosition}</div>
          <p className="text-xs text-muted-foreground mt-1">
            In citation lists
          </p>
        </CardContent>
      </Card>

      {/* Date Range */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Activity Period
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm font-semibold">
            {new Date(data.firstSeen).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Last seen: {new Date(data.lastSeen).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            })}
          </p>
        </CardContent>
      </Card>

      {/* Providers */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <Users className="h-4 w-4" />
            Citing Providers
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{data.providers.length}/4</div>
          <div className="flex gap-1 mt-2">
            {data.providers.map((provider) => (
              <Badge
                key={provider}
                variant="secondary"
                className={`${providerColors[provider]} text-white text-xs px-2 py-0.5`}
              >
                {providerNames[provider]}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
