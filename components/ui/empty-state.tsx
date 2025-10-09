/**
 * EmptyState component
 * Professional empty state with icon, message, and optional action
 */

import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
}: EmptyStateProps) {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-secondary/30 p-12 text-center">
      <div className="mb-4 inline-flex rounded-full bg-brand-500/10 p-6">
        <Icon className="h-12 w-12 text-brand-500" />
      </div>

      <h3 className="text-heading-md text-foreground mb-2">
        {title}
      </h3>

      <p className="max-w-sm text-body-md text-muted-foreground mb-6">
        {description}
      </p>

      {(action || secondaryAction) && (
        <div className="flex gap-3">
          {action && (
            <Button
              onClick={action.onClick}
              size="lg"
            >
              {action.label}
            </Button>
          )}
          {secondaryAction && (
            <Button
              onClick={secondaryAction.onClick}
              variant="outline"
              size="lg"
            >
              {secondaryAction.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
