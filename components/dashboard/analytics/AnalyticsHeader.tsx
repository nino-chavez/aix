/**
 * AnalyticsHeader component
 * Page header with export functionality
 */

'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { ExportDialog } from './ExportDialog';

export function AnalyticsHeader() {
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);

  return (
    <>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Citation Analytics
          </h1>
          <p className="text-muted-foreground mt-2">
            Analyze citation patterns across LLM providers and identify top
            domains
          </p>
        </div>
        <button
          onClick={() => setIsExportDialogOpen(true)}
          className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors flex items-center gap-2"
        >
          <Download className="h-4 w-4" />
          Export Data
        </button>
      </div>

      <ExportDialog
        isOpen={isExportDialogOpen}
        onClose={() => setIsExportDialogOpen(false)}
      />
    </>
  );
}
