/**
 * SaveViewDialog Component
 *
 * Dialog for saving current dashboard configuration as a named view
 * Allows setting name, description, visibility, and default/pinned status
 *
 * Part of Phase 22 Sprint 2: Saved Views & Filters
 */

'use client';

import { useState } from 'react';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import {
  createSavedView,
  updateSavedView,
  type ViewType,
  type ViewVisibility,
} from '@/app/actions/saved-views';
import type { ViewConfig } from '@/lib/services/saved-views-service';

interface SaveViewDialogProps {
  organizationId: string;
  viewType: ViewType;
  currentConfig: ViewConfig;
  existingViewId?: string;
  existingViewName?: string;
  onSaved?: (viewId: string) => void;
  trigger?: React.ReactNode;
}

export function SaveViewDialog({
  organizationId,
  viewType,
  currentConfig,
  existingViewId,
  existingViewName,
  onSaved,
  trigger,
}: SaveViewDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(existingViewName || '');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<ViewVisibility>('private');
  const [isDefault, setIsDefault] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isUpdate = Boolean(existingViewId);

  async function handleSave() {
    if (!name.trim()) {
      setError('View name is required');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      if (isUpdate && existingViewId) {
        // Update existing view
        const result = await updateSavedView(existingViewId, {
          viewName: name,
          description: description || undefined,
          config: currentConfig,
          visibility,
          isDefault,
          isPinned,
        });

        if (result.success) {
          onSaved?.(existingViewId);
          setOpen(false);
          resetForm();
        } else {
          setError(result.error);
        }
      } else {
        // Create new view
        const result = await createSavedView({
          organizationId,
          viewName: name,
          description: description || undefined,
          viewType,
          config: currentConfig,
          visibility,
          isDefault,
          isPinned,
        });

        if (result.success) {
          onSaved?.(result.data.id);
          setOpen(false);
          resetForm();
        } else {
          setError(result.error);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save view');
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    if (!isUpdate) {
      setName('');
      setDescription('');
      setVisibility('private');
      setIsDefault(false);
      setIsPinned(false);
    }
    setError(null);
  }

  function handleOpenChange(newOpen: boolean) {
    setOpen(newOpen);
    if (!newOpen) {
      resetForm();
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <Save className="h-4 w-4 mr-2" />
            {isUpdate ? 'Update View' : 'Save View'}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {isUpdate ? 'Update Saved View' : 'Save Current View'}
          </DialogTitle>
          <DialogDescription>
            {isUpdate
              ? 'Update the configuration for this saved view'
              : 'Save your current dashboard configuration for quick access later'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* View Name */}
          <div className="space-y-2">
            <Label htmlFor="view-name">View Name *</Label>
            <Input
              id="view-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., High Citation Queries"
              disabled={saving}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this view show?"
              rows={2}
              disabled={saving}
            />
          </div>

          {/* Visibility */}
          <div className="space-y-2">
            <Label htmlFor="visibility">Visibility</Label>
            <Select
              value={visibility}
              onValueChange={(v) => setVisibility(v as ViewVisibility)}
              disabled={saving}
            >
              <SelectTrigger id="visibility">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="private">
                  Private - Only you can see this
                </SelectItem>
                <SelectItem value="team">
                  Team - Members with your role
                </SelectItem>
                <SelectItem value="org">
                  Organization - All members
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Options */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="is-default"
                checked={isDefault}
                onCheckedChange={(checked) =>
                  setIsDefault(checked === true)
                }
                disabled={saving}
              />
              <Label
                htmlFor="is-default"
                className="text-sm font-normal cursor-pointer"
              >
                Set as default view for this page
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="is-pinned"
                checked={isPinned}
                onCheckedChange={(checked) =>
                  setIsPinned(checked === true)
                }
                disabled={saving}
              />
              <Label
                htmlFor="is-pinned"
                className="text-sm font-normal cursor-pointer"
              >
                Pin to top of view list
              </Label>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-md bg-destructive/10 p-3">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : isUpdate ? 'Update View' : 'Save View'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
