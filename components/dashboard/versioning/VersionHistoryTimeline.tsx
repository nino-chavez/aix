/**
 * Version History Timeline
 * Displays version history with restore capability
 */

'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { History, RotateCcw, Eye, GitCompare, User, Clock } from 'lucide-react';
import type { VersionHistoryItem } from '@/lib/services/library-versioning-service';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

interface VersionHistoryTimelineProps {
  versions: VersionHistoryItem[];
  onRestore: (versionId: string) => Promise<void>;
  onCompare: (fromId: string, toId: string) => void;
  onView: (versionId: string) => void;
  loading?: boolean;
}

export function VersionHistoryTimeline({
  versions,
  onRestore,
  onCompare,
  onView,
  loading,
}: VersionHistoryTimelineProps) {
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [selectedForCompare, setSelectedForCompare] = useState<string | null>(null);

  const handleRestore = async (versionId: string) => {
    if (!confirm('Restore this version? This will create a new version with the old content.')) {
      return;
    }

    setRestoringId(versionId);
    try {
      await onRestore(versionId);
    } finally {
      setRestoringId(null);
    }
  };

  const handleCompareSelect = (versionId: string) => {
    if (selectedForCompare === versionId) {
      setSelectedForCompare(null);
    } else if (selectedForCompare) {
      onCompare(selectedForCompare, versionId);
      setSelectedForCompare(null);
    } else {
      setSelectedForCompare(versionId);
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/[0.03] border-white/10">
        <CardHeader>
          <div className="h-5 bg-white/10 rounded w-40 mb-2" />
          <div className="h-4 bg-white/10 rounded w-64" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 bg-white/5 rounded animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!versions || versions.length === 0) {
    return (
      <Card className="bg-white/[0.03] border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <History className="h-5 w-5" />
            Version History
          </CardTitle>
          <CardDescription>Track changes and restore previous versions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-white/40">
            No version history available
          </div>
        </CardContent>
      </Card>
    );
  }

  const getChangeTypeColor = (changeType: string | null) => {
    switch (changeType) {
      case 'create':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'restore':
        return 'bg-purple-500/10 text-purple-500 border-purple-500/20';
      case 'auto_save':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      default:
        return 'bg-white/10 text-white/70 border-white/20';
    }
  };

  return (
    <Card className="bg-white/[0.03] border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <History className="h-5 w-5" />
          Version History
        </CardTitle>
        <CardDescription>
          {selectedForCompare
            ? 'Select another version to compare'
            : 'Track changes and restore previous versions'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="relative space-y-4">
          {/* Timeline line */}
          <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-white/10" />

          {versions.map((version, index) => (
            <div
              key={version.versionId}
              className={cn(
                'relative pl-12 pr-4 py-4 rounded-lg border transition-all',
                selectedForCompare === version.versionId
                  ? 'bg-brand-500/10 border-brand-500/30'
                  : 'bg-white/[0.03] border-white/10 hover:border-white/20'
              )}
            >
              {/* Timeline dot */}
              <div
                className={cn(
                  'absolute left-2.5 top-6 h-3 w-3 rounded-full border-2 border-background',
                  version.isCurrent
                    ? 'bg-brand-500'
                    : selectedForCompare === version.versionId
                      ? 'bg-brand-400'
                      : 'bg-white/40'
                )}
              />

              {/* Version info */}
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold text-white">
                      Version {version.versionNumber}
                    </h4>
                    {version.isCurrent && (
                      <Badge className="bg-brand-500 text-white text-xs">
                        Current
                      </Badge>
                    )}
                    {version.changeType && (
                      <Badge
                        variant="outline"
                        className={cn('text-xs', getChangeTypeColor(version.changeType))}
                      >
                        {version.changeType}
                      </Badge>
                    )}
                  </div>

                  <p className="text-sm text-white/60 mb-2 line-clamp-2">
                    {version.changeSummary || 'No description'}
                  </p>

                  <div className="flex items-center gap-4 text-xs text-white/40">
                    {version.changedBy && (
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        User
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDistanceToNow(new Date(version.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 flex-shrink-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onView(version.versionId)}
                    className="h-8 px-2 text-white/60 hover:text-white"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCompareSelect(version.versionId)}
                    className={cn(
                      'h-8 px-2',
                      selectedForCompare === version.versionId
                        ? 'text-brand-500'
                        : 'text-white/60 hover:text-white'
                    )}
                  >
                    <GitCompare className="h-3.5 w-3.5" />
                  </Button>

                  {!version.isCurrent && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRestore(version.versionId)}
                      disabled={restoringId === version.versionId}
                      className="h-8 px-2 text-white/60 hover:text-green-500"
                    >
                      <RotateCcw
                        className={cn(
                          'h-3.5 w-3.5',
                          restoringId === version.versionId && 'animate-spin'
                        )}
                      />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {selectedForCompare && (
          <div className="mt-4 p-3 rounded-lg bg-brand-500/10 border border-brand-500/20 text-sm text-white/80">
            Select another version to compare changes
          </div>
        )}
      </CardContent>
    </Card>
  );
}
