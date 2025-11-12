/**
 * Version View Dialog
 * Modal to view full content of a specific version
 */

'use client';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Clock, User, Tag, FileText } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

interface VersionViewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  version: {
    versionNumber: number;
    name: string;
    description?: string | null;
    content: Record<string, any>;
    tags?: string[];
    changeSummary?: string | null;
    changedBy?: string | null;
    changeType?: string | null;
    createdAt: string;
    isCurrent: boolean;
  } | null;
  loading?: boolean;
}

export function VersionViewDialog({ open, onOpenChange, version, loading }: VersionViewDialogProps) {
  if (!version && !loading) {
    return null;
  }

  const getChangeTypeColor = (changeType: string | null | undefined) => {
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

  const renderContent = (content: Record<string, any>) => {
    return (
      <div className="space-y-4">
        {Object.entries(content).map(([key, value]) => (
          <div key={key} className="space-y-2">
            <div className="text-sm font-medium text-white/80 capitalize">
              {key.replace(/_/g, ' ')}
            </div>
            <div className="bg-white/[0.03] border border-white/10 rounded-lg p-3">
              <pre className="text-sm text-white/70 whitespace-pre-wrap break-words font-mono">
                {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
              </pre>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-gray-950 border-white/10">
        {loading ? (
          <>
            <DialogHeader>
              <div className="h-6 bg-white/10 rounded w-48 mb-2" />
              <div className="h-4 bg-white/10 rounded w-96" />
            </DialogHeader>
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-32 bg-white/5 rounded animate-pulse" />
              ))}
            </div>
          </>
        ) : version ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Version {version.versionNumber}
                {version.isCurrent && (
                  <Badge className="bg-brand-500 text-white text-xs ml-2">Current</Badge>
                )}
              </DialogTitle>
              <DialogDescription>{version.name}</DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Metadata */}
              <div className="grid grid-cols-2 gap-4 pb-6 border-b border-white/10">
                {/* Left column */}
                <div className="space-y-3">
                  {version.changeSummary && (
                    <div className="space-y-1">
                      <div className="text-xs text-white/40 uppercase tracking-wide">Change Summary</div>
                      <div className="text-sm text-white/80">{version.changeSummary}</div>
                    </div>
                  )}

                  {version.changeType && (
                    <div className="space-y-1">
                      <div className="text-xs text-white/40 uppercase tracking-wide">Change Type</div>
                      <Badge variant="outline" className={cn('text-xs', getChangeTypeColor(version.changeType))}>
                        {version.changeType}
                      </Badge>
                    </div>
                  )}
                </div>

                {/* Right column */}
                <div className="space-y-3">
                  {version.changedBy && (
                    <div className="space-y-1">
                      <div className="text-xs text-white/40 uppercase tracking-wide flex items-center gap-1">
                        <User className="h-3 w-3" />
                        Changed By
                      </div>
                      <div className="text-sm text-white/80">User</div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="text-xs text-white/40 uppercase tracking-wide flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Created
                    </div>
                    <div className="text-sm text-white/80">
                      {formatDistanceToNow(new Date(version.createdAt), { addSuffix: true })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Description */}
              {version.description && (
                <div className="space-y-2">
                  <div className="text-sm font-medium text-white/80">Description</div>
                  <p className="text-sm text-white/60 leading-relaxed">{version.description}</p>
                </div>
              )}

              {/* Tags */}
              {version.tags && version.tags.length > 0 && (
                <div className="space-y-2">
                  <div className="text-sm font-medium text-white/80 flex items-center gap-2">
                    <Tag className="h-4 w-4" />
                    Tags
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {version.tags.map((tag, index) => (
                      <Badge key={index} variant="outline" className="bg-white/5 text-white/70 border-white/20">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Content */}
              <div className="space-y-2">
                <div className="text-sm font-medium text-white/80">Content Snapshot</div>
                {renderContent(version.content)}
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end pt-4 border-t border-white/10">
              <Button variant="outline" onClick={() => onOpenChange(false)} className="text-white/70 hover:text-white">
                Close
              </Button>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
