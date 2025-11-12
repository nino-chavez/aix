/**
 * Prompt Library Export Button
 * Provides dropdown menu to export prompt templates in various formats
 */

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Download, FileText, FileJson, FileCode } from 'lucide-react';
import {
  exportPromptTemplatesCSV,
  exportPromptTemplatesJSON,
  exportPromptTemplatesMarkdown,
} from '@/app/actions/prompt-templates';
import { toast } from 'sonner';

interface PromptLibraryExportButtonProps {
  category?: string;
  latestOnly?: boolean;
}

export function PromptLibraryExportButton({
  category,
  latestOnly,
}: PromptLibraryExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (
    format: 'csv' | 'json' | 'markdown'
  ) => {
    setIsExporting(true);

    try {
      const options = { category, latestOnly };
      let result;

      switch (format) {
        case 'csv':
          result = await exportPromptTemplatesCSV(options);
          break;
        case 'json':
          result = await exportPromptTemplatesJSON(options);
          break;
        case 'markdown':
          result = await exportPromptTemplatesMarkdown(options);
          break;
      }

      if (!result.success || !result.data) {
        throw new Error(result.error || 'Export failed');
      }

      // Create download link
      const blob = new Blob([result.data.content], {
        type: result.data.contentType,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = result.data.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Exported ${result.data.filename}`);
    } catch (error) {
      console.error('Export error:', error);
      toast.error(
        error instanceof Error ? error.message : 'Failed to export templates'
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={isExporting}>
          <Download className="mr-2 h-4 w-4" />
          {isExporting ? 'Exporting...' : 'Export Library'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem
          onClick={() => handleExport('csv')}
          disabled={isExporting}
        >
          <FileText className="mr-2 h-4 w-4" />
          Export as CSV
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => handleExport('json')}
          disabled={isExporting}
        >
          <FileJson className="mr-2 h-4 w-4" />
          Export as JSON
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => handleExport('markdown')}
          disabled={isExporting}
        >
          <FileCode className="mr-2 h-4 w-4" />
          Export as Markdown
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
