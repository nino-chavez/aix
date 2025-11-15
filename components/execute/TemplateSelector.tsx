/**
 * Template Selector Component
 * Allows users to select and use query templates with variable substitution
 */

'use client';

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
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileText, TrendingUp, Loader2 } from 'lucide-react';
import {
  getQueryTemplates,
  incrementTemplateUsage,
  type QueryTemplate,
} from '@/lib/services/template-service';
import { renderTemplate } from '@/lib/utils/template-renderer';
import { useToast } from '@/lib/hooks/use-toast';

interface TemplateSelectorProps {
  onSelectTemplate: (query: string) => void;
  children: React.ReactNode;
}

export function TemplateSelector({ onSelectTemplate, children }: TemplateSelectorProps) {
  const [open, setOpen] = useState(false);
  const [templates, setTemplates] = useState<QueryTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<QueryTemplate | null>(null);
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      loadTemplates();
    }
  }, [open]);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const data = await getQueryTemplates({
        includePublic: true,
      });
      setTemplates(data);
    } catch (_error) {
      toast({
        title: 'Failed to load templates',
        description: 'Could not load query templates',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTemplate = (template: QueryTemplate) => {
    setSelectedTemplate(template);

    // Initialize variable values
    const initialValues: Record<string, string> = {};
    template.variables.forEach((v) => {
      initialValues[v.name] = v.defaultValue || '';
    });
    setVariableValues(initialValues);
  };

  const handleVariableChange = (varName: string, value: string) => {
    setVariableValues({
      ...variableValues,
      [varName]: value,
    });
  };

  const handleUseTemplate = async () => {
    if (!selectedTemplate) return;

    try {
      const renderedQuery = renderTemplate(selectedTemplate.templateText, variableValues);

      await incrementTemplateUsage(selectedTemplate.id);

      onSelectTemplate(renderedQuery);

      toast({
        title: 'Template applied',
        description: 'Query template has been loaded',
      });

      setOpen(false);
      setSelectedTemplate(null);
      setVariableValues({});
    } catch (_error) {
      toast({
        title: 'Failed to apply template',
        description: 'Could not apply query template',
        variant: 'destructive',
      });
    }
  };

  const handleBack = () => {
    setSelectedTemplate(null);
    setVariableValues({});
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        {!selectedTemplate ? (
          <>
            <DialogHeader>
              <DialogTitle>Query Templates</DialogTitle>
              <DialogDescription>
                Choose a template to quickly create effective queries
              </DialogDescription>
            </DialogHeader>

            <ScrollArea className="h-[500px] pr-4">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : templates.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-sm text-muted-foreground">No templates available</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {templates.map((template) => (
                    <button
                      key={template.id}
                      onClick={() => handleSelectTemplate(template)}
                      className="w-full text-left p-4 border rounded-lg hover:border-primary hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-semibold">{template.name}</h3>
                        <div className="flex items-center gap-2">
                          {template.isSystem && (
                            <Badge variant="secondary" className="text-xs">
                              System
                            </Badge>
                          )}
                          {template.usageCount > 0 && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <TrendingUp className="h-3 w-3" />
                              {template.usageCount}
                            </div>
                          )}
                        </div>
                      </div>

                      {template.description && (
                        <p className="text-sm text-muted-foreground mb-2">
                          {template.description}
                        </p>
                      )}

                      <div className="p-2 bg-muted/50 rounded text-sm font-mono">
                        {template.templateText}
                      </div>

                      {template.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {template.tags.map((tag) => (
                            <Badge key={tag} variant="outline" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{selectedTemplate.name}</DialogTitle>
              <DialogDescription>
                Fill in the template variables to create your query
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-sm font-semibold mb-2">Template:</p>
                <p className="text-sm font-mono">{selectedTemplate.templateText}</p>
              </div>

              <div className="space-y-4">
                {selectedTemplate.variables.map((variable) => (
                  <div key={variable.name} className="space-y-2">
                    <Label htmlFor={variable.name}>
                      {variable.label}
                      {variable.required && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    {variable.type === 'textarea' ? (
                      <textarea
                        id={variable.name}
                        placeholder={variable.placeholder}
                        value={variableValues[variable.name] || ''}
                        onChange={(e) => handleVariableChange(variable.name, e.target.value)}
                        className="w-full min-h-[80px] px-3 py-2 text-sm rounded-md border border-input bg-background"
                      />
                    ) : (
                      <Input
                        id={variable.name}
                        placeholder={variable.placeholder}
                        value={variableValues[variable.name] || ''}
                        onChange={(e) => handleVariableChange(variable.name, e.target.value)}
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <p className="text-sm font-semibold text-blue-500 mb-1">Preview:</p>
                <p className="text-sm">
                  {renderTemplate(selectedTemplate.templateText, variableValues)}
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={handleBack}>
                Back
              </Button>
              <Button onClick={handleUseTemplate}>Use Template</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

