'use client';

/**
 * Report Generator Dialog Component
 * Allows users to customize and generate PDF reports from query results
 * P0-005: Client-Facing Report Generation
 * P1-028: Report Templates
 */

import { useEffect, useMemo, useState } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/lib/hooks/use-toast';
import {
  generateReportFromQuery,
  getQueryReportTemplates,
  createQueryReportTemplate,
  deleteQueryReportTemplate,
  type QueryReportTemplate,
} from '@/app/actions/reports';
import type { QueryReportOptions } from '@/lib/services/query-report-service.tsx';
import {
  FileText,
  Loader2,
  Download,
  Check,
  Save,
  Trash2,
  Folder,
} from 'lucide-react';

interface ReportGeneratorDialogProps {
  queryId: string;
  queryText?: string;
  children: React.ReactNode;
}

type TemplateOption = {
  id: string;
  name: string;
  description: string | null;
  options: QueryReportOptions;
  isDefault?: boolean;
};

const DEFAULT_TEMPLATE: TemplateOption = {
  id: 'default',
  name: 'Standard Layout',
  description: 'Executive summary, query details, responses, citations, and recommendations.',
  isDefault: true,
  options: {
    sections: {
      executiveSummary: true,
      queryDetails: true,
      responses: true,
      citations: true,
      recommendations: true,
    },
  },
};

export function ReportGeneratorDialog({
  queryId,
  queryText,
  children,
}: ReportGeneratorDialogProps) {
  const [open, setOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const { toast } = useToast();

  // Customization options
  const [clientName, setClientName] = useState('');
  const [preparedFor, setPreparedFor] = useState('');
  const [preparedBy, setPreparedBy] = useState('');

  // Section toggles
  const [includeExecutiveSummary, setIncludeExecutiveSummary] = useState(true);
  const [includeQueryDetails, setIncludeQueryDetails] = useState(true);
  const [includeResponses, setIncludeResponses] = useState(true);
  const [includeCitations, setIncludeCitations] = useState(true);
  const [includeRecommendations, setIncludeRecommendations] = useState(true);

  // Templates
  const [templateRecords, setTemplateRecords] = useState<QueryReportTemplate[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('default');
  const [isApplyingTemplate, setIsApplyingTemplate] = useState(false);

  const [showSaveTemplateForm, setShowSaveTemplateForm] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [deletingTemplateId, setDeletingTemplateId] = useState<string | null>(null);

  const templateOptions = useMemo<TemplateOption[]>(() => {
    return [
      DEFAULT_TEMPLATE,
      ...templateRecords.map((template) => ({
        id: template.id,
        name: template.name,
        description: template.description,
        options: template.options,
      })),
    ];
  }, [templateRecords]);

  const currentOptions: QueryReportOptions = useMemo(
    () => ({
      branding: {
        clientName: clientName || undefined,
        preparedFor: preparedFor || undefined,
        preparedBy: preparedBy || undefined,
      },
      sections: {
        executiveSummary: includeExecutiveSummary,
        queryDetails: includeQueryDetails,
        responses: includeResponses,
        citations: includeCitations,
        recommendations: includeRecommendations,
      },
    }),
    [
      clientName,
      preparedFor,
      preparedBy,
      includeExecutiveSummary,
      includeQueryDetails,
      includeResponses,
      includeCitations,
      includeRecommendations,
    ]
  );

  const resetToDefault = () => {
    setClientName('');
    setPreparedFor('');
    setPreparedBy('');
    setIncludeExecutiveSummary(true);
    setIncludeQueryDetails(true);
    setIncludeResponses(true);
    setIncludeCitations(true);
    setIncludeRecommendations(true);
    setSelectedTemplateId('default');
  };

  const applyTemplateOptions = (options: QueryReportOptions) => {
    setIsApplyingTemplate(true);
    setClientName(options.branding?.clientName || '');
    setPreparedFor(options.branding?.preparedFor || '');
    setPreparedBy(options.branding?.preparedBy || '');

    setIncludeExecutiveSummary(options.sections?.executiveSummary !== false);
    setIncludeQueryDetails(options.sections?.queryDetails !== false);
    setIncludeResponses(options.sections?.responses !== false);
    setIncludeCitations(options.sections?.citations !== false);
    setIncludeRecommendations(options.sections?.recommendations !== false);
    // Allow state updates to flush before user interactions
  setTimeout(() => setIsApplyingTemplate(false), 0);
  };

  const loadTemplates = async () => {
    setTemplatesLoading(true);
    try {
      const result = await getQueryReportTemplates();
      if (result.success && result.data) {
        setTemplateRecords(result.data);
      } else if (result.error) {
        toast({
          title: 'Failed to load templates',
          description: result.error,
          variant: 'destructive',
        });
      }
    } catch (_error) {
      console.error('Failed to load templates:', error);
      toast({
        title: 'Failed to load templates',
        description: 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setTemplatesLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadTemplates();
      setSelectedTemplateId('default');
    } else {
      setShowSaveTemplateForm(false);
      setTemplateName('');
      setTemplateDescription('');
      setSavingTemplate(false);
      setDeletingTemplateId(null);
      resetToDefault();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const markCustom = () => {
    if (!isApplyingTemplate && selectedTemplateId !== 'custom') {
      setSelectedTemplateId('custom');
    }
  };

  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    if (templateId === 'default') {
      applyTemplateOptions(DEFAULT_TEMPLATE.options);
      return;
    }

    const template = templateOptions.find((t) => t.id === templateId);
    if (template) {
      applyTemplateOptions(template.options || {});
    }
  };

  const handleSaveTemplate = async () => {
    if (!templateName.trim()) {
      toast({
        title: 'Template name required',
        description: 'Please provide a name for this template.',
        variant: 'destructive',
      });
      return;
    }

    setSavingTemplate(true);
    try {
      const result = await createQueryReportTemplate({
        name: templateName.trim(),
        description: templateDescription.trim() || undefined,
        options: currentOptions,
      });

      if (result.success && result.data) {
        setTemplateRecords((prev) => [result.data!, ...prev]);
        setTemplateName('');
        setTemplateDescription('');
        setShowSaveTemplateForm(false);
        setSelectedTemplateId(result.data.id);
        toast({
          title: 'Template saved',
          description: 'Your report configuration was saved for future use.',
        });
      } else {
        toast({
          title: 'Failed to save template',
          description: result.error || 'Could not save this template.',
          variant: 'destructive',
        });
      }
    } catch (_error) {
      console.error('Failed to save template:', error);
      toast({
        title: 'Failed to save template',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleDeleteTemplate = async (templateId: string) => {
    const template = templateRecords.find((t) => t.id === templateId);
    if (!template) return;

    const confirmDelete = window.confirm(
      `Delete the "${template.name}" template? This action cannot be undone.`
    );
    if (!confirmDelete) return;

    setDeletingTemplateId(templateId);
    try {
      const result = await deleteQueryReportTemplate(templateId);
      if (result.success) {
        setTemplateRecords((prev) => prev.filter((t) => t.id !== templateId));
        if (selectedTemplateId === templateId) {
          setSelectedTemplateId('custom');
        }
        toast({
          title: 'Template deleted',
          description: `"${template.name}" has been removed.`,
        });
      } else {
        toast({
          title: 'Failed to delete template',
          description: result.error || 'Could not delete this template.',
          variant: 'destructive',
        });
      }
    } catch (_error) {
      console.error('Failed to delete template:', error);
      toast({
        title: 'Failed to delete template',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setDeletingTemplateId(null);
    }
  };

  const handleGenerateReport = async () => {
    setGenerating(true);

    try {
      const result = await generateReportFromQuery(queryId, currentOptions);

      if (result.success && result.data) {
        // Convert base64 to blob
        const binaryString = atob(result.data);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: 'application/pdf' });

        // Download
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = result.filename || 'report.pdf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        toast({
          title: 'Report generated',
          description: 'Your PDF report has been downloaded',
        });

        setOpen(false);
      } else {
        toast({
          title: 'Generation failed',
          description: result.error || 'Failed to generate report',
          variant: 'destructive',
        });
      }
    } catch (_error) {
      toast({
        title: 'Generation failed',
        description: 'An error occurred while generating the report',
        variant: 'destructive',
      });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Generate PDF Report</DialogTitle>
          <DialogDescription>
            Create a professional PDF report from this query&apos;s results. Customize branding,
            sections, and save layouts as reusable templates.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Preview Info */}
          {queryText && (
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-sm font-medium mb-1">Query:</p>
              <p className="text-sm text-muted-foreground line-clamp-2">{queryText}</p>
            </div>
          )}

          {/* Templates */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Report Templates</h3>
              {templatesLoading && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Loading templates...
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Select value={selectedTemplateId} onValueChange={handleSelectTemplate}>
                <SelectTrigger className="sm:w-[280px]">
                  <SelectValue placeholder="Choose template" />
                </SelectTrigger>
                <SelectContent>
                  {templateOptions.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      <div className="flex items-center gap-2">
                        <Folder className="h-4 w-4 text-muted-foreground" />
                        <span>{template.name}</span>
                        {template.isDefault && (
                          <span className="text-[10px] uppercase text-muted-foreground border border-muted-foreground/30 rounded px-1 py-0.5">
                            Default
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                  <SelectItem value="custom">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span>Custom (unsaved)</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSaveTemplateForm((prev) => !prev)}
                >
                  <Save className="h-4 w-4 mr-2" />
                  {showSaveTemplateForm ? 'Cancel' : 'Save current'}
                </Button>
                {selectedTemplateId !== 'default' &&
                  selectedTemplateId !== 'custom' &&
                  selectedTemplateId !== '' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteTemplate(selectedTemplateId)}
                      disabled={deletingTemplateId === selectedTemplateId}
                    >
                      {deletingTemplateId === selectedTemplateId ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4 mr-2" />
                      )}
                      Delete
                    </Button>
                  )}
              </div>
            </div>

            {showSaveTemplateForm && (
              <div className="rounded-lg border p-4 space-y-3 bg-muted/30">
                <div>
                  <Label htmlFor="template-name" className="text-sm">
                    Template Name
                  </Label>
                  <Input
                    id="template-name"
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    placeholder="e.g., Executive Review Layout"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="template-description" className="text-sm">
                    Description (Optional)
                  </Label>
                  <Input
                    id="template-description"
                    value={templateDescription}
                    onChange={(e) => setTemplateDescription(e.target.value)}
                    placeholder="Brief summary of what this template includes"
                    className="mt-1"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setShowSaveTemplateForm(false);
                      setTemplateName('');
                      setTemplateDescription('');
                    }}
                    disabled={savingTemplate}
                  >
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleSaveTemplate} disabled={savingTemplate}>
                    {savingTemplate ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4 mr-2" />
                        Save Template
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {selectedTemplateId &&
              selectedTemplateId !== 'custom' &&
              templateOptions.find((t) => t.id === selectedTemplateId)?.description && (
                <p className="text-xs text-muted-foreground">
                  {
                    templateOptions.find((t) => t.id === selectedTemplateId)?.description ??
                    'Template description'
                  }
                </p>
              )}
          </div>

          {/* Branding Options */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Report Branding</h3>

            <div className="space-y-3">
              <div>
                <Label htmlFor="client-name" className="text-sm">
                  Client Name (Optional)
                </Label>
                <Input
                  id="client-name"
                  placeholder="e.g., Acme Corporation"
                  value={clientName}
                  onChange={(e) => {
                    markCustom();
                    setClientName(e.target.value);
                  }}
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Appears in the footer for white-label reports.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="prepared-for" className="text-sm">
                    Prepared For (Optional)
                  </Label>
                  <Input
                    id="prepared-for"
                    placeholder="e.g., John Smith, CEO"
                    value={preparedFor}
                    onChange={(e) => {
                      markCustom();
                      setPreparedFor(e.target.value);
                    }}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="prepared-by" className="text-sm">
                    Prepared By (Optional)
                  </Label>
                  <Input
                    id="prepared-by"
                    placeholder="e.g., Jane Doe, Consultant"
                    value={preparedBy}
                    onChange={(e) => {
                      markCustom();
                      setPreparedBy(e.target.value);
                    }}
                    className="mt-1"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section Selection */}
          <div className="space-y-3">
            <h3 className="font-semibold text-sm">Report Sections</h3>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="section-exec-summary"
                  checked={includeExecutiveSummary}
                  onChange={(e) => {
                    markCustom();
                    setIncludeExecutiveSummary(e.target.checked);
                  }}
                  className="rounded border-input"
                />
                <Label htmlFor="section-exec-summary" className="text-sm cursor-pointer">
                  Executive Summary
                </Label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="section-query-details"
                  checked={includeQueryDetails}
                  onChange={(e) => {
                    markCustom();
                    setIncludeQueryDetails(e.target.checked);
                  }}
                  className="rounded border-input"
                />
                <Label htmlFor="section-query-details" className="text-sm cursor-pointer">
                  Query Details
                </Label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="section-responses"
                  checked={includeResponses}
                  onChange={(e) => {
                    markCustom();
                    setIncludeResponses(e.target.checked);
                  }}
                  className="rounded border-input"
                />
                <Label htmlFor="section-responses" className="text-sm cursor-pointer">
                  AI Responses
                </Label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="section-citations"
                  checked={includeCitations}
                  onChange={(e) => {
                    markCustom();
                    setIncludeCitations(e.target.checked);
                  }}
                  className="rounded border-input"
                />
                <Label htmlFor="section-citations" className="text-sm cursor-pointer">
                  Citations
                </Label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="section-recommendations"
                  checked={includeRecommendations}
                  onChange={(e) => {
                    markCustom();
                    setIncludeRecommendations(e.target.checked);
                  }}
                  className="rounded border-input"
                />
                <Label htmlFor="section-recommendations" className="text-sm cursor-pointer">
                  Recommendations
                </Label>
              </div>
            </div>
          </div>

          {templateRecords.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Saved Templates
              </h4>
              <div className="space-y-1">
                {templateRecords.map((template) => (
                  <div
                    key={template.id}
                    className="flex items-center justify-between rounded border bg-muted/20 px-3 py-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">{template.name}</p>
                      {template.description && (
                        <p className="text-xs text-muted-foreground truncate">
                          {template.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSelectTemplate(template.id)}
                      >
                        Apply
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => handleDeleteTemplate(template.id)}
                        disabled={deletingTemplateId === template.id}
                      >
                        {deletingTemplateId === template.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={generating}>
            Cancel
          </Button>
          <Button onClick={handleGenerateReport} disabled={generating}>
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Generate Report
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
