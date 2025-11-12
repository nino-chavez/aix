/**
 * Version Comparison Viewer
 * Shows detailed diff between two versions
 */

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { GitCompare, Plus, Minus, Edit } from 'lucide-react';
import type { VersionDiff } from '@/lib/services/library-versioning-service';
import { cn } from '@/lib/utils';

interface VersionComparisonViewerProps {
  fromVersion: {
    versionNumber: number;
    name: string;
    createdAt: string;
  };
  toVersion: {
    versionNumber: number;
    name: string;
    createdAt: string;
  };
  diffs: VersionDiff[];
  loading?: boolean;
}

export function VersionComparisonViewer({
  fromVersion,
  toVersion,
  diffs,
  loading,
}: VersionComparisonViewerProps) {
  if (loading) {
    return (
      <Card className="bg-white/[0.03] border-white/10">
        <CardHeader>
          <div className="h-6 bg-white/10 rounded w-48 mb-2" />
          <div className="h-4 bg-white/10 rounded w-96" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-white/5 rounded animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const getDiffIcon = (diffType: string) => {
    switch (diffType) {
      case 'added':
        return <Plus className="h-4 w-4" />;
      case 'removed':
        return <Minus className="h-4 w-4" />;
      case 'modified':
        return <Edit className="h-4 w-4" />;
      default:
        return null;
    }
  };

  const getDiffColor = (diffType: string) => {
    switch (diffType) {
      case 'added':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'removed':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'modified':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      default:
        return 'bg-white/10 text-white/70 border-white/20';
    }
  };

  const formatValue = (value: any): string => {
    if (value === null || value === undefined) {
      return 'null';
    }
    if (typeof value === 'object') {
      return JSON.stringify(value, null, 2);
    }
    return String(value);
  };

  return (
    <Card className="bg-white/[0.03] border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <GitCompare className="h-5 w-5" />
          Version Comparison
        </CardTitle>
        <CardDescription>
          Comparing Version {fromVersion.versionNumber} → Version {toVersion.versionNumber}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Version headers */}
        <div className="grid grid-cols-2 gap-4 mb-6 pb-6 border-b border-white/10">
          <div className="space-y-1">
            <div className="text-sm text-white/40">From</div>
            <div className="font-semibold text-white">Version {fromVersion.versionNumber}</div>
            <div className="text-sm text-white/60">{fromVersion.name}</div>
          </div>
          <div className="space-y-1">
            <div className="text-sm text-white/40">To</div>
            <div className="font-semibold text-white">Version {toVersion.versionNumber}</div>
            <div className="text-sm text-white/60">{toVersion.name}</div>
          </div>
        </div>

        {/* Diff list */}
        {diffs.length === 0 ? (
          <div className="text-center py-8 text-white/40">
            No differences found between these versions
          </div>
        ) : (
          <div className="space-y-3">
            {diffs.map((diff, index) => (
              <div
                key={index}
                className={cn(
                  'rounded-lg border p-4 transition-colors',
                  'bg-white/[0.02] border-white/10 hover:border-white/20'
                )}
              >
                {/* Diff header */}
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <Badge
                      variant="outline"
                      className={cn('text-xs flex items-center gap-1', getDiffColor(diff.diffType))}
                    >
                      {getDiffIcon(diff.diffType)}
                      {diff.diffType}
                    </Badge>
                    <span className="text-sm font-medium text-white truncate">{diff.field}</span>
                  </div>
                </div>

                {/* Diff content */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Old value */}
                  <div className="space-y-1">
                    <div className="text-xs text-white/40 uppercase tracking-wide">
                      {diff.diffType === 'added' ? 'N/A' : 'Old Value'}
                    </div>
                    {diff.diffType !== 'added' && (
                      <div className="text-sm text-white/80 bg-red-500/5 border border-red-500/20 rounded p-2 font-mono whitespace-pre-wrap break-words">
                        {formatValue(diff.oldValue)}
                      </div>
                    )}
                  </div>

                  {/* New value */}
                  <div className="space-y-1">
                    <div className="text-xs text-white/40 uppercase tracking-wide">
                      {diff.diffType === 'removed' ? 'N/A' : 'New Value'}
                    </div>
                    {diff.diffType !== 'removed' && (
                      <div className="text-sm text-white/80 bg-green-500/5 border border-green-500/20 rounded p-2 font-mono whitespace-pre-wrap break-words">
                        {formatValue(diff.newValue)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Summary */}
        <div className="mt-6 pt-6 border-t border-white/10">
          <div className="flex items-center justify-between text-sm">
            <span className="text-white/60">{diffs.length} change(s) detected</span>
            <div className="flex items-center gap-4">
              <span className="text-green-500">
                {diffs.filter((d) => d.diffType === 'added').length} added
              </span>
              <span className="text-red-500">
                {diffs.filter((d) => d.diffType === 'removed').length} removed
              </span>
              <span className="text-yellow-500">
                {diffs.filter((d) => d.diffType === 'modified').length} modified
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
