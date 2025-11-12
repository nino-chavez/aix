/**
 * Share Link Dialog
 * Create and configure shareable public links
 */

'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Link2, Copy, Check, Eye, Play, FileDown, Lock, Calendar, Users, Hash } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface ShareLinkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemType: 'query_set' | 'prompt_template';
  itemId: string;
  itemName: string;
  onShareLinkCreated?: (shareLink: { id: string; publicUrl: string }) => void;
}

export function ShareLinkDialog({
  open,
  onOpenChange,
  itemType,
  itemId,
  itemName,
  onShareLinkCreated,
}: ShareLinkDialogProps) {
  const [creating, setCreating] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [permissionLevel, setPermissionLevel] = useState<'view' | 'execute' | 'copy'>('view');
  const [expiresDays, setExpiresDays] = useState<string>('30');
  const [requireAuth, setRequireAuth] = useState(false);
  const [allowDownloads, setAllowDownloads] = useState(false);
  const [maxAccessCount, setMaxAccessCount] = useState<string>('');
  const [allowedDomains, setAllowedDomains] = useState<string>('');
  const [password, setPassword] = useState<string>('');

  const handleCreateShareLink = async () => {
    setCreating(true);

    try {
      // TODO: Replace with actual API call
      // const response = await createShareLink(organizationId, {
      //   itemType,
      //   itemId,
      //   createdBy: userId,
      //   title: title || itemName,
      //   description,
      //   permissionLevel,
      //   expiresDays: expiresDays ? parseInt(expiresDays) : undefined,
      //   requireAuth,
      //   allowDownloads,
      //   maxAccessCount: maxAccessCount ? parseInt(maxAccessCount) : undefined,
      //   allowedDomains: allowedDomains ? allowedDomains.split(',').map(d => d.trim()) : undefined,
      //   password: password || undefined,
      // });

      // Mock response for now
      const mockUrl = `${window.location.origin}/share/abc123def456`;
      setShareUrl(mockUrl);

      toast.success('Share link created successfully');

      if (onShareLinkCreated) {
        onShareLinkCreated({ id: 'mock-id', publicUrl: mockUrl });
      }
    } catch (error) {
      console.error('Failed to create share link:', error);
      toast.error('Failed to create share link');
    } finally {
      setCreating(false);
    }
  };

  const handleCopyUrl = async () => {
    if (!shareUrl) return;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success('Link copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  const handleClose = () => {
    setShareUrl(null);
    setTitle('');
    setDescription('');
    setPermissionLevel('view');
    setExpiresDays('30');
    setRequireAuth(false);
    setAllowDownloads(false);
    setMaxAccessCount('');
    setAllowedDomains('');
    setPassword('');
    onOpenChange(false);
  };

  const getPermissionIcon = (level: string) => {
    switch (level) {
      case 'view':
        return <Eye className="h-4 w-4" />;
      case 'execute':
        return <Play className="h-4 w-4" />;
      case 'copy':
        return <FileDown className="h-4 w-4" />;
      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl bg-gray-950 border-white/10">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Link2 className="h-5 w-5" />
            Create Share Link
          </DialogTitle>
          <DialogDescription>Share "{itemName}" with a public link</DialogDescription>
        </DialogHeader>

        {shareUrl ? (
          /* Success state - show the generated link */
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20">
              <div className="text-sm font-medium text-green-500 mb-2">Share link created successfully!</div>
              <div className="flex items-center gap-2">
                <Input
                  value={shareUrl}
                  readOnly
                  className="flex-1 bg-white/5 border-white/10 text-white font-mono text-sm"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyUrl}
                  className="flex items-center gap-2 text-white/70 hover:text-white"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="flex justify-end">
              <Button onClick={handleClose}>Done</Button>
            </div>
          </div>
        ) : (
          /* Configuration form */
          <div className="space-y-6">
            {/* Basic info */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title" className="text-white/80">
                  Title (optional)
                </Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={itemName}
                  className="bg-white/5 border-white/10 text-white"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-white/80">
                  Description (optional)
                </Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add a description for this share link..."
                  className="bg-white/5 border-white/10 text-white min-h-[80px]"
                />
              </div>
            </div>

            {/* Permission level */}
            <div className="space-y-2">
              <Label className="text-white/80">Permission Level</Label>
              <div className="grid grid-cols-3 gap-2">
                {['view', 'execute', 'copy'].map((level) => (
                  <button
                    key={level}
                    onClick={() => setPermissionLevel(level as any)}
                    className={cn(
                      'flex flex-col items-center gap-2 p-3 rounded-lg border transition-all',
                      permissionLevel === level
                        ? 'bg-brand-500/10 border-brand-500/30 text-brand-500'
                        : 'bg-white/[0.02] border-white/10 text-white/60 hover:border-white/20'
                    )}
                  >
                    {getPermissionIcon(level)}
                    <span className="text-sm font-medium capitalize">{level}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Access controls */}
            <div className="space-y-4 p-4 rounded-lg bg-white/[0.02] border border-white/10">
              <h4 className="text-sm font-medium text-white/80 flex items-center gap-2">
                <Lock className="h-4 w-4" />
                Access Controls
              </h4>

              <div className="grid grid-cols-2 gap-4">
                {/* Expiration */}
                <div className="space-y-2">
                  <Label htmlFor="expires" className="text-white/70 text-xs flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Expires In (days)
                  </Label>
                  <Select value={expiresDays} onValueChange={setExpiresDays}>
                    <SelectTrigger className="bg-white/5 border-white/10 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7">7 days</SelectItem>
                      <SelectItem value="30">30 days</SelectItem>
                      <SelectItem value="90">90 days</SelectItem>
                      <SelectItem value="365">1 year</SelectItem>
                      <SelectItem value="">Never</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Max access count */}
                <div className="space-y-2">
                  <Label htmlFor="maxAccess" className="text-white/70 text-xs flex items-center gap-1">
                    <Hash className="h-3 w-3" />
                    Max Accesses
                  </Label>
                  <Input
                    id="maxAccess"
                    type="number"
                    value={maxAccessCount}
                    onChange={(e) => setMaxAccessCount(e.target.value)}
                    placeholder="Unlimited"
                    className="bg-white/5 border-white/10 text-white"
                  />
                </div>
              </div>

              {/* Switches */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="requireAuth" className="text-white/70 text-sm">
                    Require authentication
                  </Label>
                  <Switch id="requireAuth" checked={requireAuth} onCheckedChange={setRequireAuth} />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="allowDownloads" className="text-white/70 text-sm">
                    Allow downloads
                  </Label>
                  <Switch id="allowDownloads" checked={allowDownloads} onCheckedChange={setAllowDownloads} />
                </div>
              </div>

              {/* Advanced options */}
              <div className="space-y-3 pt-3 border-t border-white/10">
                <div className="space-y-2">
                  <Label htmlFor="domains" className="text-white/70 text-xs flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    Allowed Domains (comma-separated)
                  </Label>
                  <Input
                    id="domains"
                    value={allowedDomains}
                    onChange={(e) => setAllowedDomains(e.target.value)}
                    placeholder="company.com, partner.com"
                    className="bg-white/5 border-white/10 text-white"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-white/70 text-xs flex items-center gap-1">
                    <Lock className="h-3 w-3" />
                    Password Protection
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Optional password"
                    className="bg-white/5 border-white/10 text-white"
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={handleClose} className="text-white/70 hover:text-white">
                Cancel
              </Button>
              <Button onClick={handleCreateShareLink} disabled={creating}>
                {creating ? 'Creating...' : 'Create Share Link'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
