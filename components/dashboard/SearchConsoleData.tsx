'use client';

import { useState } from 'react';
import { fetchSearchConsoleData } from '@/app/actions/search-console';
import type { SearchConsoleData } from '@/types/search-console';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { RefreshCw, Download, AlertCircle } from 'lucide-react';

export function SearchConsoleData() {
  const [data, setData] = useState<SearchConsoleData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formatDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [startDate, setStartDate] = useState<string>(
    formatDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
  );
  const [endDate, setEndDate] = useState<string>(formatDate(new Date()));

  const handleFetch = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSearchConsoleData(startDate, endDate);
      if (result.success && result.data) {
        setData(result.data);
      } else {
        setError(result.error || 'Failed to fetch data');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    if (!data) return;

    const csv = [
      ['Query', 'Clicks', 'Impressions', 'CTR', 'Position'].join(','),
      ...data.queries.map((q) =>
        [
          `"${q.query}"`,
          q.clicks,
          q.impressions,
          (q.ctr * 100).toFixed(2) + '%',
          q.position.toFixed(1),
        ].join(',')
      ),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `search-console-data-${startDate}-to-${endDate}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white/[0.03] border border-white/10 backdrop-blur-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-white">Search Console Data</h3>
            <p className="text-sm text-white/70 mt-1">
              Fetch and view search query data from Google Search Console
            </p>
          </div>
        </div>

        {/* Date Range Selector */}
        <div className="flex gap-4 mb-4">
          <div>
            <label className="text-sm text-white/70 block mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-md px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="text-sm text-white/70 block mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-md px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-end">
            <Button
              onClick={handleFetch}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Fetch Data
                </>
              )}
            </Button>
          </div>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Summary Stats */}
        {data && (
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-white/5 rounded-lg p-4">
              <div className="text-sm text-white/70">Total Clicks</div>
              <div className="text-2xl font-bold text-white mt-1">
                {data.totalClicks.toLocaleString()}
              </div>
            </div>
            <div className="bg-white/5 rounded-lg p-4">
              <div className="text-sm text-white/70">Total Impressions</div>
              <div className="text-2xl font-bold text-white mt-1">
                {data.totalImpressions.toLocaleString()}
              </div>
            </div>
            <div className="bg-white/5 rounded-lg p-4">
              <div className="text-sm text-white/70">Avg CTR</div>
              <div className="text-2xl font-bold text-white mt-1">
                {(data.averageCtr * 100).toFixed(2)}%
              </div>
            </div>
            <div className="bg-white/5 rounded-lg p-4">
              <div className="text-sm text-white/70">Avg Position</div>
              <div className="text-2xl font-bold text-white mt-1">
                {data.averagePosition.toFixed(1)}
              </div>
            </div>
          </div>
        )}

        {/* Data Table */}
        {data && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm text-white/70">
                Showing {data.queries.length} queries
              </div>
              <Button
                onClick={handleExport}
                variant="outline"
                size="sm"
              >
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
            </div>

            <div className="border border-white/10 rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10">
                    <TableHead className="text-white">Query</TableHead>
                    <TableHead className="text-white text-right">Clicks</TableHead>
                    <TableHead className="text-white text-right">Impressions</TableHead>
                    <TableHead className="text-white text-right">CTR</TableHead>
                    <TableHead className="text-white text-right">Position</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.queries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-white/70 py-8">
                        No data available for the selected date range
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.queries.map((query, index) => (
                      <TableRow key={index} className="border-white/10">
                        <TableCell className="text-white font-medium">
                          {query.query}
                        </TableCell>
                        <TableCell className="text-white text-right">
                          {query.clicks.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-white text-right">
                          {query.impressions.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-white text-right">
                          {(query.ctr * 100).toFixed(2)}%
                        </TableCell>
                        <TableCell className="text-white text-right">
                          {query.position.toFixed(1)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

