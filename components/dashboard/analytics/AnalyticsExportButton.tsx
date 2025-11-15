/**
 * Analytics Dashboard Export Button
 * P1-009: Export from Analytics Dashboard
 */

'use client';

import { useState } from 'react';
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
import { Download, Loader2 } from 'lucide-react';
import { exportAnalyticsDashboard } from '@/app/actions/analytics-export';
import {
  ANALYTICS_PERIOD_OPTIONS,
  type AnalyticsPeriodKey,
} from '@/lib/analytics/periods';
import { useToast } from '@/lib/hooks/use-toast';

interface AnalyticsExportButtonProps {
  periodKey: AnalyticsPeriodKey;
  compare: boolean;
}

export function AnalyticsExportButton({ periodKey, compare }: AnalyticsExportButtonProps) {
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('json');
  const { toast } = useToast();
  const periodLabel = ANALYTICS_PERIOD_OPTIONS[periodKey].label;

  const handleExport = async () => {
    setExporting(true);
    try {
      const result = await exportAnalyticsDashboard(exportFormat, {
        periodKey,
        compare,
      });

      if (result.success && result.data) {
        // Create blob and download
        const blob = new Blob(
          [typeof result.data === 'string' ? result.data : new Uint8Array(result.data)],
          {
            type: exportFormat === 'json' ? 'application/json' : 'text/csv',
          }
        );

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = result.filename || `analytics-export.${exportFormat}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        toast({
          title: 'Export successful',
          description: `Analytics data exported as ${exportFormat.toUpperCase()}`,
        });

        setOpen(false);
      } else {
        toast({
          title: 'Export failed',
          description: result.error || 'Failed to export analytics data',
          variant: 'destructive',
        });
      }
    } catch (_error) {
      toast({
        title: 'Export failed',
        description: 'An error occurred while exporting',
        variant: 'destructive',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Download className="h-4 w-4 mr-2" />
          Export Dashboard
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Export Analytics Dashboard</DialogTitle>
          <DialogDescription>
            Export all analytics data including summary, provider metrics, top domains, and citation trends.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Export Format</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="format"
                  value="json"
                  checked={exportFormat === 'json'}
                  onChange={(e) => setExportFormat(e.target.value as 'json')}
                  className="w-4 h-4"
                />
                <span>JSON</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="format"
                  value="csv"
                  checked={exportFormat === 'csv'}
                  onChange={(e) => setExportFormat(e.target.value as 'csv')}
                  className="w-4 h-4"
                />
                <span>CSV</span>
              </label>
            </div>
          </div>
          <div className="text-sm text-muted-foreground">
            <p className="font-semibold mb-1">Export includes:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Dashboard summary metrics</li>
              <li>Provider performance metrics</li>
              <li>Top domains (up to 100)</li>
              <li>Citation trends ({periodLabel.toLowerCase()})</li>
              {compare && <li>Previous-period deltas for key metrics</li>}
            </ul>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={exporting}>
            Cancel
          </Button>
          <Button onClick={handleExport} disabled={exporting}>
            {exporting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Export
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

