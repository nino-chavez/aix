'use client';

/**
 * Share Query Dialog Component
 * Allows users to create and manage shareable links for queries
 * P0-006: Share Query Results via Link
 */

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/lib/hooks/use-toast';
import {
  createShareableLink,
  getQueryShareLinks,
  revokeShareLink,
  deleteShareLink,
} from '@/app/actions/sharing';
import {
  Share2,
  Copy,
  Check,
  Trash2,
  Ban,
  Clock,
  Lock,
  ExternalLink,
  Loader2,
  Calendar,
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

interface ShareQueryDialogProps {
  queryId: string;
  children: React.ReactNode;
}

interface ShareLink {
  id: string;
  token: string;
  url: string;
  expiresAt: string | null;
  accessCount: number;
  lastAccessedAt: string | null;
  isActive: boolean;
  isPasswordProtected: boolean;
  createdAt: string;
}

export function ShareQueryDialog({ queryId, children }: ShareQueryDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [links, setLinks] = useState<ShareLink[]>([]);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const { toast } = useToast();

  // Form state for creating new link
  const [password, setPassword] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [usePassword, setUsePassword] = useState(false);
  const [useExpiration, setUseExpiration] = useState(false);

  // Load existing links when dialog opens
  useEffect(() => {
    if (open) {
      loadLinks();
    }
  }, [open]);

  const loadLinks = async () => {
    setLoading(true);
    try {
      const result = await getQueryShareLinks(queryId);
      if (result.success && result.links) {
        setLinks(result.links);
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to load share links',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load share links',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateLink = async () => {
    setLoading(true);
    try {
      const result = await createShareableLink({
        queryId,
        password: usePassword && password ? password : undefined,
        expiresAt: useExpiration && expiresAt ? expiresAt : undefined,
      });

      if (result.success && result.link) {
        toast({
          title: 'Share link created',
          description: 'Your shareable link has been created successfully',
        });

        // Reset form
        setPassword('');
        setExpiresAt('');
        setUsePassword(false);
        setUseExpiration(false);

        // Reload links
        await loadLinks();

        // Auto-copy the new link
        await handleCopyLink(result.link.url, result.link.id);
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to create share link',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create share link',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = async (url: string, linkId: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLinkId(linkId);
      toast({
        title: 'Link copied',
        description: 'Share link copied to clipboard',
      });

      // Reset copied state after 2 seconds
      setTimeout(() => setCopiedLinkId(null), 2000);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to copy link to clipboard',
        variant: 'destructive',
      });
    }
  };

  const handleRevokeLink = async (linkId: string) => {
    setLoading(true);
    try {
      const result = await revokeShareLink(linkId);
      if (result.success) {
        toast({
          title: 'Link revoked',
          description: 'The share link has been revoked',
        });
        await loadLinks();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to revoke link',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to revoke link',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteLink = async (linkId: string) => {
    setLoading(true);
    try {
      const result = await deleteShareLink(linkId);
      if (result.success) {
        toast({
          title: 'Link deleted',
          description: 'The share link has been permanently deleted',
        });
        await loadLinks();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to delete link',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete link',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const activeLinks = links.filter((link) => link.isActive);
  const revokedLinks = links.filter((link) => !link.isActive);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Share Query Results</DialogTitle>
          <DialogDescription>
            Create a shareable link to this query's results. Anyone with the link can view the
            query and responses.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Create New Link Section */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h3 className="font-semibold text-sm">Create New Share Link</h3>

            <div className="space-y-4">
              {/* Password Protection */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="use-password"
                    checked={usePassword}
                    onChange={(e) => setUsePassword(e.target.checked)}
                    className="rounded border-input"
                  />
                  <Label htmlFor="use-password" className="text-sm cursor-pointer">
                    Password protect this link
                  </Label>
                </div>
                {usePassword && (
                  <Input
                    type="password"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-2"
                  />
                )}
              </div>

              {/* Expiration Date */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="use-expiration"
                    checked={useExpiration}
                    onChange={(e) => setUseExpiration(e.target.checked)}
                    className="rounded border-input"
                  />
                  <Label htmlFor="use-expiration" className="text-sm cursor-pointer">
                    Set expiration date
                  </Label>
                </div>
                {useExpiration && (
                  <Input
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    min={new Date().toISOString().slice(0, 16)}
                    className="mt-2"
                  />
                )}
              </div>

              <Button onClick={handleCreateLink} disabled={loading} className="w-full">
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4 mr-2" />
                    Create Share Link
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Active Links */}
          {activeLinks.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-semibold text-sm">Active Share Links</h3>
              <div className="space-y-2">
                {activeLinks.map((link) => (
                  <div
                    key={link.id}
                    className="p-3 border rounded-lg space-y-2 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <code className="text-xs bg-muted px-2 py-1 rounded truncate max-w-xs">
                            {link.url}
                          </code>
                          {link.isPasswordProtected && (
                            <Badge variant="secondary" className="text-xs">
                              <Lock className="h-3 w-3 mr-1" />
                              Password
                            </Badge>
                          )}
                          {link.expiresAt && (
                            <Badge variant="secondary" className="text-xs">
                              <Clock className="h-3 w-3 mr-1" />
                              Expires {formatDistanceToNow(new Date(link.expiresAt), { addSuffix: true })}
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Created {formatDistanceToNow(new Date(link.createdAt), { addSuffix: true })}
                          </span>
                          <span>
                            Viewed {link.accessCount} {link.accessCount === 1 ? 'time' : 'times'}
                          </span>
                          {link.lastAccessedAt && (
                            <span>
                              Last viewed {formatDistanceToNow(new Date(link.lastAccessedAt), { addSuffix: true })}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopyLink(link.url, link.id)}
                          title="Copy link"
                        >
                          {copiedLinkId === link.id ? (
                            <Check className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => window.open(link.url, '_blank')}
                          title="Open in new tab"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRevokeLink(link.id)}
                          title="Revoke link"
                        >
                          <Ban className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteLink(link.id)}
                          title="Delete link"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Revoked Links */}
          {revokedLinks.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-semibold text-sm text-muted-foreground">Revoked Links</h3>
              <div className="space-y-2">
                {revokedLinks.map((link) => (
                  <div
                    key={link.id}
                    className="p-3 border rounded-lg space-y-2 opacity-60"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="destructive" className="text-xs">
                            Revoked
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            Created {formatDistanceToNow(new Date(link.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteLink(link.id)}
                        title="Delete permanently"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeLinks.length === 0 && revokedLinks.length === 0 && !loading && (
            <div className="text-center py-8 text-muted-foreground">
              <Share2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm">No share links created yet</p>
              <p className="text-xs mt-1">Create your first share link above</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
