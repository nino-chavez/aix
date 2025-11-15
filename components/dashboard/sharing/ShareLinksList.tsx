/**
 * Share Links List
 * Display and manage existing share links
 */

'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Link2,
  Copy,
  MoreVertical,
  Eye,
  Play,
  FileDown,
  Calendar,
  Users,
  BarChart3,
  Edit,
  Trash2,
  Power,
  PowerOff,
  ExternalLink,
  Clock,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface ShareLink {
  id: string;
  shareToken: string;
  publicUrl: string;
  title: string | null;
  description: string | null;
  permissionLevel: 'view' | 'execute' | 'copy';
  isActive: boolean;
  expiresAt: string | null;
  currentAccessCount: number;
  maxAccessCount: number | null;
  createdAt: string;
  lastAccessedAt: string | null;
}

interface ShareLinksListProps {
  shareLinks: ShareLink[];
  onCopy: (url: string) => void;
  onViewAnalytics: (linkId: string) => void;
  onEdit: (linkId: string) => void;
  onToggleActive: (linkId: string, isActive: boolean) => void;
  onDelete: (linkId: string) => void;
  loading?: boolean;
}

export function ShareLinksList({
  shareLinks,
  onCopy,
  onViewAnalytics,
  onEdit,
  onToggleActive,
  onDelete,
  loading,
}: ShareLinksListProps) {
  const [_copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (link: ShareLink) => {
    try {
      await navigator.clipboard.writeText(link.publicUrl);
      setCopiedId(link.id);
      toast.success('Link copied to clipboard');
      setTimeout(() => setCopiedId(null), 2000);
      onCopy(link.publicUrl);
    } catch (_error) {
      toast.error('Failed to copy link');
    }
  };

  const getPermissionIcon = (level: string) => {
    switch (level) {
      case 'view':
        return <Eye className="h-3.5 w-3.5" />;
      case 'execute':
        return <Play className="h-3.5 w-3.5" />;
      case 'copy':
        return <FileDown className="h-3.5 w-3.5" />;
      default:
        return null;
    }
  };

  const getPermissionColor = (level: string) => {
    switch (level) {
      case 'view':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'execute':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'copy':
        return 'bg-purple-500/10 text-purple-500 border-purple-500/20';
      default:
        return 'bg-white/10 text-white/70 border-white/20';
    }
  };

  const isExpired = (expiresAt: string | null) => {
    if (!expiresAt) return false;
    return new Date(expiresAt) < new Date();
  };

  const isLimitReached = (link: ShareLink) => {
    return link.maxAccessCount !== null && link.currentAccessCount >= link.maxAccessCount;
  };

  if (loading) {
    return (
      <Card className="bg-white/[0.03] border-white/10">
        <CardHeader>
          <div className="h-5 bg-white/10 rounded w-40 mb-2" />
          <div className="h-4 bg-white/10 rounded w-64" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 bg-white/5 rounded animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!shareLinks || shareLinks.length === 0) {
    return (
      <Card className="bg-white/[0.03] border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Link2 className="h-5 w-5" />
            Share Links
          </CardTitle>
          <CardDescription>Manage public share links</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-white/40">
            No share links created yet
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/[0.03] border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Link2 className="h-5 w-5" />
          Share Links
        </CardTitle>
        <CardDescription>{shareLinks.length} active link(s)</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {shareLinks.map((link) => {
            const expired = isExpired(link.expiresAt);
            const limitReached = isLimitReached(link);
            const isDisabled = !link.isActive || expired || limitReached;

            return (
              <div
                key={link.id}
                className={cn(
                  'rounded-lg border p-4 transition-all',
                  isDisabled
                    ? 'bg-white/[0.01] border-white/5 opacity-60'
                    : 'bg-white/[0.03] border-white/10 hover:border-white/20'
                )}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold text-white truncate">
                        {link.title || 'Untitled Share Link'}
                      </h4>
                      <Badge
                        variant="outline"
                        className={cn('text-xs flex items-center gap-1', getPermissionColor(link.permissionLevel))}
                      >
                        {getPermissionIcon(link.permissionLevel)}
                        {link.permissionLevel}
                      </Badge>
                      {!link.isActive && (
                        <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20 text-xs">
                          Inactive
                        </Badge>
                      )}
                      {expired && (
                        <Badge variant="outline" className="bg-orange-500/10 text-orange-500 border-orange-500/20 text-xs">
                          Expired
                        </Badge>
                      )}
                      {limitReached && (
                        <Badge variant="outline" className="bg-orange-500/10 text-orange-500 border-orange-500/20 text-xs">
                          Limit Reached
                        </Badge>
                      )}
                    </div>
                    {link.description && (
                      <p className="text-sm text-white/60 mb-2 line-clamp-1">{link.description}</p>
                    )}
                  </div>

                  {/* Actions menu */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-white/60 hover:text-white">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem onClick={() => handleCopy(link)}>
                        <Copy className="h-4 w-4 mr-2" />
                        Copy Link
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => window.open(link.publicUrl, '_blank')}>
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Open Link
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onViewAnalytics(link.id)}>
                        <BarChart3 className="h-4 w-4 mr-2" />
                        View Analytics
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => onEdit(link.id)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onToggleActive(link.id, !link.isActive)}>
                        {link.isActive ? (
                          <>
                            <PowerOff className="h-4 w-4 mr-2" />
                            Deactivate
                          </>
                        ) : (
                          <>
                            <Power className="h-4 w-4 mr-2" />
                            Activate
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => onDelete(link.id)} className="text-red-500">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* URL */}
                <div className="flex items-center gap-2 mb-3 p-2 rounded bg-white/[0.02] border border-white/10">
                  <code className="flex-1 text-xs text-white/60 truncate font-mono">{link.publicUrl}</code>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopy(link)}
                    className="h-6 px-2 text-white/60 hover:text-white"
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 text-xs text-white/60">
                  <div className="flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    <span>
                      {link.currentAccessCount}
                      {link.maxAccessCount && ` / ${link.maxAccessCount}`} accesses
                    </span>
                  </div>

                  {link.expiresAt && (
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <span>
                        {expired
                          ? 'Expired'
                          : `Expires ${formatDistanceToNow(new Date(link.expiresAt), { addSuffix: true })}`}
                      </span>
                    </div>
                  )}

                  {link.lastAccessedAt && (
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      <span>Last used {formatDistanceToNow(new Date(link.lastAccessedAt), { addSuffix: true })}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
