'use client';

/**
 * Citation Source Type Badge Component
 * Displays colored badge for citation source categorization
 */

import { Badge } from '@/components/ui/badge';
import type { CitationSourceType } from '@/packages/llm-clients/src/llm-client-base';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Users,
  Building,
  GraduationCap,
  ShoppingCart,
  Newspaper,
  BookOpen,
  HelpCircle,
} from 'lucide-react';

interface CitationSourceBadgeProps {
  sourceType: CitationSourceType;
  showIcon?: boolean;
  showTooltip?: boolean;
  size?: 'sm' | 'md';
}

const SOURCE_TYPE_CONFIG: Record<
  CitationSourceType,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    description: string;
    className: string;
  }
> = {
  consumer: {
    label: 'Consumer',
    icon: Users,
    description: 'Consumer-facing content: reviews, forums, social media, user-generated content',
    className: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  },
  commercial: {
    label: 'Commercial',
    icon: Building,
    description: 'Commercial/business content: company websites, product pages, business docs',
    className: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
  },
  academic: {
    label: 'Academic',
    icon: GraduationCap,
    description: 'Academic/research content: papers, journals, .edu/.gov sites',
    className: 'bg-green-500/10 text-green-400 border-green-500/30',
  },
  marketplace: {
    label: 'Marketplace',
    icon: ShoppingCart,
    description: 'Marketplace/review platforms: Amazon, G2, Capterra, Yelp, app stores',
    className: 'bg-orange-500/10 text-orange-400 border-orange-500/30',
  },
  media: {
    label: 'Media',
    icon: Newspaper,
    description: 'News and media: news outlets, press releases, magazines',
    className: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
  },
  reference: {
    label: 'Reference',
    icon: BookOpen,
    description: 'Reference content: Wikipedia, dictionaries, documentation sites',
    className: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
  },
  unknown: {
    label: 'Unknown',
    icon: HelpCircle,
    description: 'Uncategorized source type',
    className: 'bg-gray-500/10 text-gray-400 border-gray-500/30',
  },
};

export function CitationSourceBadge({
  sourceType,
  showIcon = true,
  showTooltip = true,
  size = 'sm',
}: CitationSourceBadgeProps) {
  const config = SOURCE_TYPE_CONFIG[sourceType];
  const Icon = config.icon;

  const badge = (
    <Badge
      variant="outline"
      className={`${config.className} ${size === 'sm' ? 'text-xs' : 'text-sm'}`}
    >
      {showIcon && <Icon className={`${size === 'sm' ? 'h-3 w-3' : 'h-4 w-4'} mr-1`} />}
      {config.label}
    </Badge>
  );

  if (!showTooltip) {
    return badge;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{badge}</TooltipTrigger>
        <TooltipContent>
          <p className="text-sm max-w-xs">{config.description}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/**
 * Citation Source Type Distribution Component
 * Shows a breakdown of source types with counts and percentages
 */
interface CitationSourceDistributionProps {
  sourceCounts: Partial<Record<CitationSourceType, number>>;
  totalCitations: number;
}

export function CitationSourceDistribution({
  sourceCounts,
  totalCitations,
}: CitationSourceDistributionProps) {
  // Sort by count descending
  const sortedSources = (Object.entries(sourceCounts) as [CitationSourceType, number][])
    .sort(([, a], [, b]) => b - a)
    .filter(([, count]) => count > 0);

  if (sortedSources.length === 0) {
    return (
      <div className="text-sm text-muted-foreground">
        No citations available
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {sortedSources.map(([sourceType, count]) => {
        const percentage = totalCitations > 0 ? (count / totalCitations) * 100 : 0;
        const config = SOURCE_TYPE_CONFIG[sourceType];
        const Icon = config.icon;

        return (
          <div key={sourceType} className="flex items-center gap-3">
            <div className="flex items-center gap-2 flex-1">
              <Icon className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">{config.label}</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full ${config.className.split(' ')[0]} opacity-50`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <span className="text-sm text-muted-foreground w-16 text-right">
                {count} ({percentage.toFixed(1)}%)
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
