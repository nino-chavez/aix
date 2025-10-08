/**
 * ExportDialog component
 * Allows users to export citation data in CSV or JSON format
 */

'use client';

import { useState } from 'react';
import { exportData, type ExportOptions } from '@/app/actions/export';
import { Download, Loader2, X } from 'lucide-react';

interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ExportDialog({ isOpen, onClose }: ExportDialogProps) {
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [dataType, setDataType] = useState<'domains' | 'providers' | 'all'>(
    'all'
  );
  const [limit, setLimit] = useState<number>(100);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleExport = async () => {
    setIsExporting(true);
    setError(null);

    try {
      const options: ExportOptions = {
        format,
        dataType,
        limit: dataType === 'all' ? undefined : limit,
      };

      const result = await exportData(options);

      if (!result.success || !result.data || !result.filename) {
        throw new Error(result.error || 'Export failed');
      }

      // Create blob and trigger download
      const blob = new Blob([result.data], {
        type: format === 'json' ? 'application/json' : 'text/csv',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = result.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      // Close dialog after successful export
      setTimeout(() => {
        onClose();
      }, 500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-background rounded-lg shadow-lg w-full max-w-md p-6 relative">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
          disabled={isExporting}
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Download className="h-6 w-6" />
            Export Data
          </h2>
          <p className="text-muted-foreground mt-1">
            Download citation analytics data
          </p>
        </div>

        {/* Format Selection */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">Format</label>
          <div className="flex gap-4">
            <label className="flex items-center">
              <input
                type="radio"
                value="csv"
                checked={format === 'csv'}
                onChange={(e) => setFormat(e.target.value as 'csv')}
                className="mr-2"
                disabled={isExporting}
              />
              <span className="text-sm">CSV</span>
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                value="json"
                checked={format === 'json'}
                onChange={(e) => setFormat(e.target.value as 'json')}
                className="mr-2"
                disabled={isExporting}
              />
              <span className="text-sm">JSON</span>
            </label>
          </div>
        </div>

        {/* Data Type Selection */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">Data Type</label>
          <select
            value={dataType}
            onChange={(e) =>
              setDataType(e.target.value as 'domains' | 'providers' | 'all')
            }
            className="w-full px-3 py-2 border rounded-md bg-background"
            disabled={isExporting}
          >
            <option value="all">All Data</option>
            <option value="domains">Domains Only</option>
            <option value="providers">Providers Only</option>
          </select>
        </div>

        {/* Limit Selection (only for domains/providers) */}
        {dataType !== 'all' && (
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">
              Limit (rows)
            </label>
            <input
              type="number"
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              min={1}
              max={1000}
              className="w-full px-3 py-2 border rounded-md bg-background"
              disabled={isExporting}
            />
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-800 text-sm">
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-md border hover:bg-muted transition-colors"
            disabled={isExporting}
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={isExporting}
            className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Export
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
