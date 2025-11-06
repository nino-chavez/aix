/**
 * Citation Quality Badge Component
 * Displays quality indicator badge for citations
 * P1-017: Citation Quality Indicators
 */

'use client';

import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Shield, ShieldCheck, ShieldAlert, ShieldX, AlertTriangle } from 'lucide-react';
import type { CitationQualityScore } from '@/lib/services/citation-quality-service';

interface CitationQualityBadgeProps {
  quality: CitationQualityScore;
  showScore?: boolean;
}

const GRADE_CONFIG = {
  excellent: {
    label: 'Excellent',
    icon: ShieldCheck,
    variant: 'default' as const,
    color: 'text-green-500',
  },
  good: {
    label: 'Good',
    icon: Shield,
    variant: 'secondary' as const,
    color: 'text-blue-500',
  },
  fair: {
    label: 'Fair',
    icon: ShieldAlert,
    variant: 'outline' as const,
    color: 'text-yellow-500',
  },
  poor: {
    label: 'Poor',
    icon: ShieldX,
    variant: 'destructive' as const,
    color: 'text-red-500',
  },
};

export function CitationQualityBadge({ quality, showScore = false }: CitationQualityBadgeProps) {
  const config = GRADE_CONFIG[quality.qualityGrade];
  const Icon = config.icon;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge variant={config.variant} className="gap-1 cursor-help">
            <Icon className={`h-3 w-3 ${config.color}`} />
            {config.label}
            {showScore && ` (${quality.qualityScore})`}
          </Badge>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">
          <div className="space-y-2">
            <div>
              <p className="font-semibold text-sm">Quality Score: {quality.qualityScore}/100</p>
              <p className="text-xs text-muted-foreground">Grade: {config.label}</p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold">Indicators:</p>
              <ul className="text-xs space-y-0.5">
                <li>✓ Verification: {quality.verificationStatus}</li>
                <li>✓ HTTPS: {quality.hasHTTPS ? 'Yes' : 'No'}</li>
                <li>
                  ✓ Metadata:{' '}
                  {quality.hasTitle && quality.hasSnippet
                    ? 'Complete'
                    : quality.hasTitle || quality.hasSnippet
                    ? 'Partial'
                    : 'Missing'}
                </li>
                <li>✓ Citations: {quality.citationCount}</li>
                <li>✓ Recency: {quality.recency}</li>
              </ul>
            </div>

            {quality.warnings.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-yellow-500">Warnings:</p>
                <ul className="text-xs space-y-0.5">
                  {quality.warnings.map((warning, idx) => (
                    <li key={idx} className="flex items-start gap-1">
                      <AlertTriangle className="h-3 w-3 text-yellow-500 mt-0.5 flex-shrink-0" />
                      <span>{warning}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-xs">
              {quality.trustworthy ? (
                <span className="text-green-500">✓ Trustworthy source</span>
              ) : (
                <span className="text-yellow-500">⚠ Use with caution</span>
              )}
            </p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

