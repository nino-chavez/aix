/**
 * Export Button Component
 * Exports cost data as CSV
 */

'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { exportCostData } from '@/app/actions/cost-management';

interface ExportButtonProps {
  startDate: Date;
  endDate: Date;
}

export function ExportButton({ startDate, endDate }: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);

    try {
      const result = await exportCostData({ startDate, endDate });

      if (!result.success || !result.data) {
        alert(result.error || 'Failed to export cost data');
        return;
      }

      // Create download link
      const blob = new Blob([result.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cost-export-${startDate.toISOString().split('T')[0]}-to-${endDate.toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export cost data');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={isExporting}
      className="flex items-center gap-2 px-4 py-2 bg-background-secondary border border-border-primary rounded-lg text-body-sm text-text-primary hover:border-border-hover hover:bg-background-primary transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <Download className="w-4 h-4" />
      {isExporting ? 'Exporting...' : 'Export CSV'}
    </button>
  );
}
