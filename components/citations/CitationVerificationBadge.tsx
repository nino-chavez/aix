'use client';

import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import {
  ShieldCheck,
  ShieldX,
  AlertTriangle,
  HelpCircle,
  Clock,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

type VerificationStatus = 'unverified' | 'valid' | 'invalid' | 'inaccessible' | 'error';

interface CitationVerificationBadgeProps {
  status?: VerificationStatus | null;
  verifiedAt?: string | null;
  verificationError?: string | null;
  className?: string;
  compact?: boolean;
}

const STATUS_CONFIG: Record<VerificationStatus, {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  variant: 'default' | 'secondary' | 'outline' | 'destructive';
  iconClass: string;
  description: string;
}> = {
  valid: {
    label: 'Verified',
    icon: ShieldCheck,
    variant: 'default',
    iconClass: 'text-green-500',
    description: 'Citation has been verified and is considered valid.',
  },
  invalid: {
    label: 'Invalid',
    icon: ShieldX,
    variant: 'destructive',
    iconClass: 'text-red-500',
    description: 'Citation was verified but could not be confirmed as valid.',
  },
  inaccessible: {
    label: 'Inaccessible',
    icon: AlertTriangle,
    variant: 'outline',
    iconClass: 'text-amber-500',
    description: 'Citation URL was inaccessible during verification.',
  },
  error: {
    label: 'Error',
    icon: AlertTriangle,
    variant: 'destructive',
    iconClass: 'text-red-500',
    description: 'An error occurred while verifying this citation.',
  },
  unverified: {
    label: 'Unverified',
    icon: HelpCircle,
    variant: 'secondary',
    iconClass: 'text-muted-foreground',
    description: 'Citation has not been verified yet.',
  },
};

export function CitationVerificationBadge({
  status = 'unverified',
  verifiedAt,
  verificationError,
  className,
  compact = false,
}: CitationVerificationBadgeProps) {
  const normalizedStatus: VerificationStatus = (status && STATUS_CONFIG[status]) ? status : 'unverified';
  const config = STATUS_CONFIG[normalizedStatus];
  const Icon = config.icon;

  const verifiedLabel = (() => {
    if (!verifiedAt || normalizedStatus === 'unverified') return null;

    try {
      return formatDistanceToNow(new Date(verifiedAt), { addSuffix: true });
    } catch {
      return null;
    }
  })();

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge
            variant={config.variant}
            className={cn(
              'gap-1 flex items-center text-xs',
              compact ? 'px-1.5 py-0.5' : 'px-2 py-1',
              className
            )}
          >
            <Icon className={cn('h-3 w-3', config.iconClass)} />
            {!compact && config.label}
            {compact && config.label}
          </Badge>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs space-y-1 text-xs">
          <p className="font-semibold">Status: {config.label}</p>
          <p>{config.description}</p>
          {verifiedLabel && (
            <p className="flex items-center gap-1 text-muted-foreground">
              <Clock className="h-3 w-3" />
              Verified {verifiedLabel}
            </p>
          )}
          {verificationError && normalizedStatus !== 'valid' && (
            <div className="pt-1 border-t border-border/50">
              <p className="font-semibold text-amber-600">Details</p>
              <p>{verificationError}</p>
            </div>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

