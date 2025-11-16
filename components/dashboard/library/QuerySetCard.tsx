'use client';

import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import type { SavedQuery } from '@/app/actions/query-library';
import { Target, Sparkles, CheckCircle2 } from 'lucide-react';

interface QuerySetCardProps {
  query: SavedQuery;
  selected: boolean;
  onToggleSelected: () => void;
}

const stageStyles: Record<
  NonNullable<SavedQuery['journeyStage']>,
  { label: string; bg: string; text: string; icon: React.ComponentType<{ className?: string }> }
> = {
  awareness: {
    label: 'Awareness',
    bg: 'bg-[rgba(59,130,246,0.12)]',
    text: 'text-[rgb(147,197,253)]',
    icon: Sparkles,
  },
  consideration: {
    label: 'Consideration',
    bg: 'bg-[rgba(245,158,11,0.14)]',
    text: 'text-[rgb(252,211,77)]',
    icon: Target,
  },
  decision: {
    label: 'Decision',
    bg: 'bg-[rgba(16,185,129,0.14)]',
    text: 'text-[rgb(110,231,183)]',
    icon: CheckCircle2,
  },
};

export function QuerySetCard({ query, selected, onToggleSelected }: QuerySetCardProps) {
  const stage = query.journeyStage && stageStyles[query.journeyStage];

  return (
    <div
      className={cn(
        'flex gap-4 rounded-xl border border-[#1F2937] bg-[#020617] px-4 py-4 shadow-sm transition-colors',
        'hover:bg-[#020617]/80',
        selected && 'border-brand-500/80 bg-[#020617]/90'
      )}
    >
      <div className="pt-1">
        <Checkbox
          checked={selected}
          onCheckedChange={onToggleSelected}
          aria-label={selected ? 'Deselect query' : 'Select query'}
          className="h-5 w-5"
        />
      </div>

      <div className="flex-1 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-[15px] font-medium leading-snug text-white">{query.queryText}</p>
            {query.intent && (
              <p className="max-w-2xl text-sm leading-relaxed text-[#9CA3AF] line-clamp-2">
                {query.intent}
              </p>
            )}
          </div>

          {typeof query.executionCount === 'number' && (
            <div className="flex flex-col items-end gap-1 text-xs text-muted-foreground">
              <span className="rounded-full bg-[#020617]/80 px-2 py-1 text-[11px] uppercase tracking-wide text-[#9CA3AF]">
                {query.executionCount} executed
              </span>
              {query.lastExecutedAt && (
                <span className="text-[11px] text-[#6B7280]">
                  Last run {new Date(query.lastExecutedAt).toLocaleDateString()}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {query.persona && (
            <Badge
              variant="outline"
              className="border-transparent bg-[#374151] px-2.5 py-1 text-[11px] font-medium capitalize text-[#D1D5DB]"
            >
              {query.persona}
            </Badge>
          )}

          {stage && (
            <div
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium',
                stage.bg,
                stage.text
              )}
            >
              <stage.icon className="h-3 w-3" />
              <span>{stage.label}</span>
            </div>
          )}

          {query.category && (
            <span className="ml-1 text-[11px] text-[#9CA3AF]">
              {query.category.replace(/-/g, ' ')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}


