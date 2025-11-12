/**
 * Prompt Template Detail Container
 * Client component that manages data loading and user interactions
 */

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PromptTemplateDetailTabs } from './PromptTemplateDetailTabs';
import { ShareLinkDialog } from '../sharing/ShareLinkDialog';
import { Button } from '@/components/ui/button';
import { Share2 } from 'lucide-react';
import { toast } from 'sonner';
import type { VersionHistoryItem } from '@/lib/services/library-versioning-service';

interface PromptTemplateDetailContainerProps {
  templateId: string;
  template: {
    template: string;
    variables?: string[];
    tags?: string[];
    description?: string | null;
  };
  templateName: string;
  organizationId: string;
  userId: string;
}

export function PromptTemplateDetailContainer({
  templateId,
  template,
  templateName,
  organizationId: _organizationId,
  userId,
}: PromptTemplateDetailContainerProps) {
  const router = useRouter();
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [versions, setVersions] = useState<VersionHistoryItem[]>([]);
  const [shareLinks, setShareLinks] = useState<any[]>([]);
  const [accessLogs, setAccessLogs] = useState<any[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(true);
  const [loadingShares, setLoadingShares] = useState(true);

  // Load version history
  useEffect(() => {
    async function loadVersions() {
      try {
        const response = await fetch(
          `/api/library/versions?itemType=prompt_template&itemId=${templateId}`
        );
        const data = await response.json();

        if (data.success && data.versions) {
          setVersions(data.versions);
        }
      } catch (error) {
        console.error('Failed to load versions:', error);
        toast.error('Failed to load version history');
      } finally {
        setLoadingVersions(false);
      }
    }

    loadVersions();
  }, [templateId]);

  // Load share links
  useEffect(() => {
    async function loadShares() {
      try {
        const response = await fetch(
          `/api/library/shares?itemType=prompt_template&itemId=${templateId}`
        );
        const data = await response.json();

        if (data.success) {
          setShareLinks(data.shareLinks || []);
          setAccessLogs(data.accessLogs || []);
        }
      } catch (error) {
        console.error('Failed to load shares:', error);
        toast.error('Failed to load share links');
      } finally {
        setLoadingShares(false);
      }
    }

    loadShares();
  }, [templateId]);

  const handleRestoreVersion = async (versionId: string) => {
    try {
      const response = await fetch('/api/library/versions/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          versionId,
          restoredBy: userId,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Version restored successfully');
        router.refresh();
        // Reload versions
        const versionsResponse = await fetch(
          `/api/library/versions?itemType=prompt_template&itemId=${templateId}`
        );
        const versionsData = await versionsResponse.json();
        if (versionsData.success) {
          setVersions(versionsData.versions);
        }
      } else {
        toast.error(data.error || 'Failed to restore version');
      }
    } catch (error) {
      console.error('Failed to restore version:', error);
      toast.error('Failed to restore version');
    }
  };

  const handleShareLinkCreated = async (_shareLink: { id: string; publicUrl: string }) => {
    toast.success('Share link created successfully');

    // Reload share links
    try {
      const response = await fetch(
        `/api/library/shares?itemType=prompt_template&itemId=${templateId}`
      );
      const data = await response.json();

      if (data.success) {
        setShareLinks(data.shareLinks || []);
      }
    } catch (error) {
      console.error('Failed to reload shares:', error);
    }
  };

  const handleToggleShareActive = async (linkId: string, isActive: boolean) => {
    try {
      const response = await fetch('/api/library/shares/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ linkId, isActive }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(isActive ? 'Share link activated' : 'Share link deactivated');
        setShareLinks((prev) =>
          prev.map((link) => (link.id === linkId ? { ...link, isActive } : link))
        );
      } else {
        toast.error(data.error || 'Failed to update share link');
      }
    } catch (error) {
      console.error('Failed to toggle share:', error);
      toast.error('Failed to update share link');
    }
  };

  const handleDeleteShare = async (linkId: string) => {
    if (!confirm('Delete this share link? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch(`/api/library/shares/${linkId}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Share link deleted');
        setShareLinks((prev) => prev.filter((link) => link.id !== linkId));
      } else {
        toast.error(data.error || 'Failed to delete share link');
      }
    } catch (error) {
      console.error('Failed to delete share:', error);
      toast.error('Failed to delete share link');
    }
  };

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button variant="outline" size="sm" onClick={() => setShareDialogOpen(true)}>
          <Share2 className="h-4 w-4 mr-2" />
          Share
        </Button>
      </div>

      <PromptTemplateDetailTabs
        templateId={templateId}
        template={template}
        versions={versions}
        shareLinks={shareLinks}
        accessLogs={accessLogs}
        loadingVersions={loadingVersions}
        loadingShares={loadingShares}
        onRestoreVersion={handleRestoreVersion}
        onToggleShareActive={handleToggleShareActive}
        onDeleteShare={handleDeleteShare}
      />

      <ShareLinkDialog
        open={shareDialogOpen}
        onOpenChange={setShareDialogOpen}
        itemType="prompt_template"
        itemId={templateId}
        itemName={templateName}
        onShareLinkCreated={handleShareLinkCreated}
      />
    </>
  );
}
