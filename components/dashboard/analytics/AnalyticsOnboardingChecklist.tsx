/**
 * AnalyticsOnboardingChecklist component
 * Progressive onboarding checklist for new users
 */

'use client';

import Link from 'next/link';
import { CheckCircle2, Circle, ArrowRight, Settings, Play, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  action?: {
    label: string;
    href: string;
  };
}

interface AnalyticsOnboardingChecklistProps {
  hasProviders: boolean;
  hasQueries: boolean;
  hasMetrics: boolean;
}

export function AnalyticsOnboardingChecklist({
  hasProviders,
  hasQueries,
  hasMetrics,
}: AnalyticsOnboardingChecklistProps) {
  const items: ChecklistItem[] = [
    {
      id: 'account',
      label: 'Account created',
      completed: true, // Always true if they're viewing this page
    },
    {
      id: 'providers',
      label: 'Configure API providers',
      completed: hasProviders,
      action: hasProviders
        ? undefined
        : {
            label: 'Start here →',
            href: '/dashboard/settings/api-keys',
          },
    },
    {
      id: 'queries',
      label: 'Run your first query',
      completed: hasQueries,
      action: hasQueries
        ? undefined
        : {
            label: 'Execute queries →',
            href: '/dashboard/execute',
          },
    },
    {
      id: 'metrics',
      label: 'Create custom metrics',
      completed: hasMetrics,
      action: hasMetrics
        ? undefined
        : {
            label: 'Create metric →',
            href: '#custom-metrics', // Scroll to custom metrics section
          },
    },
  ];

  // Find the first incomplete item
  const nextAction = items.find((item) => !item.completed && item.action);

  return (
    <div className="rounded-lg border bg-card p-6 space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-foreground mb-2">Getting Started</h3>
        <p className="text-sm text-zinc-300 leading-relaxed">
          Complete these steps to unlock the full power of your analytics dashboard.
        </p>
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              'flex items-center gap-3 p-3 rounded-lg transition-colors',
              item.completed
                ? 'bg-green-500/10 border border-green-500/20'
                : 'bg-white/5 border border-white/10'
            )}
          >
            {item.completed ? (
              <CheckCircle2 className="h-5 w-5 text-green-400 flex-shrink-0" />
            ) : (
              <Circle className="h-5 w-5 text-zinc-500 flex-shrink-0" />
            )}
            <span
              className={cn(
                'flex-1 text-sm',
                item.completed ? 'text-zinc-300 line-through' : 'text-foreground'
              )}
            >
              {item.label}
            </span>
            {item.action && (
              <Link href={item.action.href}>
                <Button
                  size="sm"
                  variant={item.id === 'providers' ? 'default' : 'outline'}
                  className="text-xs"
                >
                  {item.action.label}
                  <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
              </Link>
            )}
          </div>
        ))}
      </div>

      {nextAction && (
        <div className="pt-4 border-t border-border">
          <p className="text-xs text-zinc-400 mb-3">Next step:</p>
          <Link href={nextAction.action!.href}>
            <Button className="w-full bg-brand-500 hover:bg-brand-600">
              {nextAction.id === 'providers' && <Settings className="h-4 w-4 mr-2" />}
              {nextAction.id === 'queries' && <Play className="h-4 w-4 mr-2" />}
              {nextAction.id === 'metrics' && <BarChart3 className="h-4 w-4 mr-2" />}
              {nextAction.action!.label}
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}

