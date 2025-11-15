/**
 * PriorityBadge component
 * Visual hierarchy badges for feature cards with SVG icons
 */

'use client';

import { Zap, TrendingUp, Lightbulb } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export type PriorityType = 'realtime' | 'trend' | 'insight';

interface PriorityBadgeProps {
  type: PriorityType;
  className?: string;
}

const badgeConfig = {
  realtime: {
    icon: Zap,
    label: 'REAL-TIME',
    className: 'bg-green-500/20 text-green-400 border-green-500/30',
    iconClassName: 'text-green-400',
  },
  trend: {
    icon: TrendingUp,
    label: 'TREND',
    className: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    iconClassName: 'text-blue-400',
  },
  insight: {
    icon: Lightbulb,
    label: 'INSIGHT',
    className: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    iconClassName: 'text-purple-400',
  },
};

export function PriorityBadge({ type, className = '' }: PriorityBadgeProps) {
  const config = badgeConfig[type];
  const Icon = config.icon;

  return (
    <Badge
      className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border ${config.className} ${className}`}
    >
      <Icon className={`h-3 w-3 ${config.iconClassName}`} />
      {config.label}
    </Badge>
  );
}

