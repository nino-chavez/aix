'use client';

/**
 * Collection Template Selector Component
 * 
 * Browse and use collection templates
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  getAvailableTemplates,
  createCollectionFromTemplate,
  type CollectionTemplate,
} from '@/lib/services/collection-templates';
import { createQueryCollection } from '@/app/actions/query-collections';
import { useToast } from '@/lib/hooks/use-toast';
import { Loader2, Sparkles, Folder } from 'lucide-react';

interface CollectionTemplateSelectorProps {
  onCollectionCreated?: (collectionId: string) => void;
}

export function CollectionTemplateSelector({
  onCollectionCreated,
}: CollectionTemplateSelectorProps) {
  const [open, setOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<CollectionTemplate | null>(null);
  const [customizing, setCustomizing] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const templates = getAvailableTemplates();

  const handleUseTemplate = (template: CollectionTemplate) => {
    setSelectedTemplate(template);
    setCustomizing(true);
  };

  const handleCreateFromTemplate = async (customizations?: {
    name?: string;
    description?: string;
    keyphrases?: string[];
    tags?: string[];
  }) => {
    if (!selectedTemplate) return;

    setLoading(true);
    try {
      const collectionData = createCollectionFromTemplate(selectedTemplate, customizations);
      const result = await createQueryCollection({
        name: collectionData.name!,
        description: collectionData.description,
        color: '#5B7CFF',
      });

      if (result.success && result.data) {
        toast({
          title: 'Success',
          description: `Collection "${collectionData.name}" created from template`,
        });
        setOpen(false);
        setCustomizing(false);
        setSelectedTemplate(null);
        if (onCollectionCreated && result.data.id) {
          onCollectionCreated(result.data.id);
        }
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to create collection',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error creating collection from template:', error);
      toast({
        title: 'Error',
        description: 'Failed to create collection',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline">
            <Sparkles className="h-4 w-4 mr-2" />
            Use Template
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Collection Templates</DialogTitle>
            <DialogDescription>
              Choose a template to quickly create a new collection
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {templates.map((template) => (
              <div
                key={template.id}
                className="p-4 border rounded-lg hover:bg-muted cursor-pointer"
                onClick={() => handleUseTemplate(template)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Folder className="h-4 w-4" />
                      <h4 className="font-semibold">{template.name}</h4>
                      {template.isSystemTemplate && (
                        <Badge variant="secondary" className="text-xs">
                          System
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      {template.description}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {template.suggestedTags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleUseTemplate(template);
                    }}
                  >
                    Use
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {customizing && selectedTemplate && (
        <TemplateCustomizationDialog
          open={customizing}
          onOpenChange={setCustomizing}
          template={selectedTemplate}
          onCreate={handleCreateFromTemplate}
          loading={loading}
        />
      )}
    </>
  );
}

function TemplateCustomizationDialog({
  open,
  onOpenChange,
  template,
  onCreate,
  loading,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: CollectionTemplate;
  onCreate: (customizations?: {
    name?: string;
    description?: string;
    keyphrases?: string[];
    tags?: string[];
  }) => void;
  loading: boolean;
}) {
  const [name, setName] = useState(template.name);
  const [description, setDescription] = useState(template.description);

  const handleCreate = () => {
    onCreate({
      name: name !== template.name ? name : undefined,
      description: description !== template.description ? description : undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Customize Template</DialogTitle>
          <DialogDescription>
            Customize the collection before creating it
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Collection Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border rounded-md"
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Suggested Keyphrases</label>
            <div className="flex flex-wrap gap-2">
              {template.suggestedKeyphrases.map((kp) => (
                <Badge key={kp} variant="secondary">
                  {kp}
                </Badge>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Suggested Tags</label>
            <div className="flex flex-wrap gap-2">
              {template.suggestedTags.map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={loading || !name.trim()}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Create Collection
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

