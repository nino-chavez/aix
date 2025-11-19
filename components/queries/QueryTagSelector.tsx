'use client';

/**
 * Query Tag Selector Component
 * 
 * Multi-select tag picker with create-on-the-fly capability
 */

import { useState, useEffect } from 'react';
import { getQueryTags, createQueryTag } from '@/app/actions/query-tags';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { useToast } from '@/lib/hooks/use-toast';
import { Loader2, Tag, X, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { QueryTag } from '@/types/query-generation';

interface QueryTagSelectorProps {
  selectedTagIds: string[];
  onSelectionChange: (tagIds: string[]) => void;
  className?: string;
}

export function QueryTagSelector({
  selectedTagIds,
  onSelectionChange,
  className,
}: QueryTagSelectorProps) {
  const [tags, setTags] = useState<QueryTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [createTagName, setCreateTagName] = useState('');
  const [creating, setCreating] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadTags();
  }, []);

  const loadTags = async () => {
    setLoading(true);
    try {
      const result = await getQueryTags();
      if (result.success && result.data) {
        setTags(result.data);
      }
    } catch (error) {
      console.error('Error loading tags:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTag = (tagId: string) => {
    const newSelection = selectedTagIds.includes(tagId)
      ? selectedTagIds.filter((id) => id !== tagId)
      : [...selectedTagIds, tagId];
    onSelectionChange(newSelection);
  };

  const handleCreateTag = async () => {
    if (!createTagName.trim()) return;

    setCreating(true);
    try {
      const result = await createQueryTag({ name: createTagName.trim() });
      if (result.success && result.data) {
        setTags([...tags, result.data]);
        onSelectionChange([...selectedTagIds, result.data.id]);
        setCreateTagName('');
        setOpen(false);
        toast({
          title: 'Success',
          description: `Tag "${createTagName.trim()}" created`,
        });
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to create tag',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error creating tag:', error);
      toast({
        title: 'Error',
        description: 'Failed to create tag',
        variant: 'destructive',
      });
    } finally {
      setCreating(false);
    }
  };

  const selectedTags = tags.filter((t) => selectedTagIds.includes(t.id));
  const availableTags = tags.filter((t) => !selectedTagIds.includes(t.id));

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex flex-wrap gap-2">
        {selectedTags.map((tag) => (
          <Badge
            key={tag.id}
            variant="secondary"
            className="flex items-center gap-1"
            style={{ backgroundColor: tag.color || undefined }}
          >
            <Tag className="h-3 w-3" />
            {tag.name}
            <button
              onClick={() => handleToggleTag(tag.id)}
              className="ml-1 hover:bg-destructive/20 rounded"
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-6">
              <Plus className="h-3 w-3 mr-1" />
              Add Tag
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[300px] p-0" align="start">
            <Command>
              <CommandInput placeholder="Search tags..." />
              <CommandList>
                <CommandEmpty>
                  <div className="p-2">
                    <Input
                      placeholder="Create new tag..."
                      value={createTagName}
                      onChange={(e) => setCreateTagName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCreateTag();
                        }
                      }}
                      className="mb-2"
                    />
                    <Button
                      size="sm"
                      onClick={handleCreateTag}
                      disabled={creating || !createTagName.trim()}
                      className="w-full"
                    >
                      {creating && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
                      Create Tag
                    </Button>
                  </div>
                </CommandEmpty>
                {loading ? (
                  <div className="flex items-center justify-center p-4">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                ) : (
                  <>
                    {availableTags.length > 0 && (
                      <CommandGroup heading="Available Tags">
                        {availableTags.map((tag) => (
                          <CommandItem
                            key={tag.id}
                            onSelect={() => handleToggleTag(tag.id)}
                          >
                            <Tag
                              className="mr-2 h-4 w-4"
                              style={{ color: tag.color || undefined }}
                            />
                            {tag.name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    )}
                    {availableTags.length === 0 && (
                      <div className="p-2">
                        <Input
                          placeholder="Create new tag..."
                          value={createTagName}
                          onChange={(e) => setCreateTagName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleCreateTag();
                            }
                          }}
                          className="mb-2"
                        />
                        <Button
                          size="sm"
                          onClick={handleCreateTag}
                          disabled={creating || !createTagName.trim()}
                          className="w-full"
                        >
                          {creating && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
                          Create Tag
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}

