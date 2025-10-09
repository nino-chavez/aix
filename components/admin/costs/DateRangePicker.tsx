/**
 * Date Range Picker Component
 * Allows users to filter cost data by date range
 */

'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Calendar } from 'lucide-react';

interface DateRangePickerProps {
  defaultStart: Date;
  defaultEnd: Date;
}

export function DateRangePicker({ defaultStart, defaultEnd }: DateRangePickerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [startDate, setStartDate] = useState(
    defaultStart.toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(
    defaultEnd.toISOString().split('T')[0]
  );

  const handleApply = () => {
    const params = new URLSearchParams(searchParams);
    params.set('start', startDate);
    params.set('end', endDate);
    router.push(`?${params.toString()}`);
  };

  const handlePreset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);

    const params = new URLSearchParams(searchParams);
    params.set('start', start.toISOString().split('T')[0]);
    params.set('end', end.toISOString().split('T')[0]);
    router.push(`?${params.toString()}`);
  };

  return (
    <div className="flex items-center gap-2">
      {/* Quick Presets */}
      <div className="hidden sm:flex items-center gap-2 mr-2">
        <button
          onClick={() => handlePreset(7)}
          className="px-3 py-1.5 text-body-sm text-text-secondary hover:text-text-primary hover:bg-background-secondary border border-border-primary rounded-md transition-colors duration-150"
        >
          7d
        </button>
        <button
          onClick={() => handlePreset(30)}
          className="px-3 py-1.5 text-body-sm text-text-secondary hover:text-text-primary hover:bg-background-secondary border border-border-primary rounded-md transition-colors duration-150"
        >
          30d
        </button>
        <button
          onClick={() => handlePreset(90)}
          className="px-3 py-1.5 text-body-sm text-text-secondary hover:text-text-primary hover:bg-background-secondary border border-border-primary rounded-md transition-colors duration-150"
        >
          90d
        </button>
      </div>

      {/* Date Inputs */}
      <div className="flex items-center gap-2 bg-background-secondary border border-border-primary rounded-lg px-3 py-2">
        <Calendar className="w-4 h-4 text-text-tertiary" />
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="bg-transparent text-body-sm text-text-primary outline-none w-32"
        />
        <span className="text-text-tertiary">to</span>
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="bg-transparent text-body-sm text-text-primary outline-none w-32"
        />
        <button
          onClick={handleApply}
          className="ml-2 px-3 py-1 bg-brand-primary text-white text-body-sm rounded-md hover:bg-brand-primary-hover transition-colors duration-150"
        >
          Apply
        </button>
      </div>
    </div>
  );
}
