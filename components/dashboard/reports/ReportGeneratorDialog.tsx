'use client';

/**
 * Report Generator Dialog Component
 * Allows users to customize and generate PDF reports from query results
 * P0-005: Client-Facing Report Generation
 */

import { useState } from 'react';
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
import { useToast } from '@/hooks/use-toast';
import { generateReportFromQuery } from '@/app/actions/reports';
import { FileText, Loader2, Download, Check } from 'lucide-react';

interface ReportGeneratorDialogProps {
  queryId: string;
  queryText?: string;
  children: React.ReactNode;
}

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

  const handleGenerateReport = async () => {
    setGenerating(true);

    try {
      const result = await generateReportFromQuery(queryId, {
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
      });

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
    } catch (error) {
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
            Create a professional PDF report from this query's results. Customize branding and
            content below.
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
                  onChange={(e) => setClientName(e.target.value)}
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Appears in footer for white-label reports
                </p>
              </div>

              <div>
                <Label htmlFor="prepared-for" className="text-sm">
                  Prepared For (Optional)
                </Label>
                <Input
                  id="prepared-for"
                  placeholder="e.g., John Smith, CEO"
                  value={preparedFor}
                  onChange={(e) => setPreparedFor(e.target.value)}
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
                  onChange={(e) => setPreparedBy(e.target.value)}
                  className="mt-1"
                />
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
                  onChange={(e) => setIncludeExecutiveSummary(e.target.checked)}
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
                  onChange={(e) => setIncludeQueryDetails(e.target.checked)}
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
                  onChange={(e) => setIncludeResponses(e.target.checked)}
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
                  onChange={(e) => setIncludeCitations(e.target.checked)}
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
                  onChange={(e) => setIncludeRecommendations(e.target.checked)}
                  className="rounded border-input"
                />
                <Label htmlFor="section-recommendations" className="text-sm cursor-pointer">
                  Recommendations
                </Label>
              </div>
            </div>
          </div>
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
