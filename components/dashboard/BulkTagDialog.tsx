/**
 * Bulk Tag Dialog
 * Input dialog for adding tags to multiple items
 */

'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tag, X } from 'lucide-react';

interface BulkTagDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemCount: number;
  itemType: 'query set' | 'template';
  onConfirm: (tags: string[]) => void;
}

export function BulkTagDialog({
  open,
  onOpenChange,
  itemCount,
  itemType,
  onConfirm,
}: BulkTagDialogProps) {
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  const handleAddTag = () => {
    const newTags = tagInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && !tags.includes(t));

    if (newTags.length > 0) {
      setTags([...tags, ...newTags]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const handleConfirm = () => {
    if (tags.length > 0) {
      onConfirm(tags);
      setTags([]);
      setTagInput('');
      onOpenChange(false);
    }
  };

  const handleCancel = () => {
    setTags([]);
    setTagInput('');
    onOpenChange(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-full bg-brand-500/10 flex items-center justify-center">
              <Tag className="h-5 w-5 text-brand-500" />
            </div>
            <DialogTitle>Add Tags to {itemCount} {itemType}{itemCount > 1 ? 's' : ''}</DialogTitle>
          </div>
          <DialogDescription>
            Enter tags to add to the selected items. You can enter multiple tags separated by commas.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Tag Input */}
          <div className="space-y-2">
            <Label htmlFor="tags">Tags</Label>
            <div className="flex gap-2">
              <Input
                id="tags"
                placeholder="e.g., marketing, product, priority"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleAddTag}
                disabled={!tagInput.trim()}
              >
                Add
              </Button>
            </div>
            <p className="text-xs text-white/50">Press Enter or click Add to add tags</p>
          </div>

          {/* Tag List */}
          {tags.length > 0 && (
            <div className="space-y-2">
              <Label>Tags to add ({tags.length})</Label>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="gap-1 pr-1"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="hover:text-red-500 transition-colors"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={tags.length === 0}
            className="bg-brand-500 hover:bg-brand-600"
          >
            Add {tags.length} tag{tags.length !== 1 ? 's' : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
