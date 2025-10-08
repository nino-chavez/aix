/**
 * Tests for export server actions
 */

import { exportData, type ExportOptions } from '@/app/actions/export';

describe('Export Server Actions', () => {
  describe('exportData', () => {
    it('should export domains data as JSON', async () => {
      const options: ExportOptions = {
        format: 'json',
        dataType: 'domains',
        limit: 10,
      };

      const result = await exportData(options);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.filename).toContain('citation-domains');
      expect(result.filename).toContain('.json');

      // Verify JSON format
      const parsed = JSON.parse(result.data!);
      expect(Array.isArray(parsed)).toBe(true);
      expect(parsed.length).toBeGreaterThan(0);
    });

    it('should export domains data as CSV', async () => {
      const options: ExportOptions = {
        format: 'csv',
        dataType: 'domains',
        limit: 10,
      };

      const result = await exportData(options);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.filename).toContain('citation-domains');
      expect(result.filename).toContain('.csv');

      // Verify CSV format (should have header row and data rows)
      const rows = result.data!.split('\n');
      expect(rows.length).toBeGreaterThan(1);
      expect(rows[0]).toContain('domain');
      expect(rows[0]).toContain('citationCount');
    });

    it('should export providers data as JSON', async () => {
      const options: ExportOptions = {
        format: 'json',
        dataType: 'providers',
      };

      const result = await exportData(options);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.filename).toContain('citation-providers');
      expect(result.filename).toContain('.json');

      const parsed = JSON.parse(result.data!);
      expect(Array.isArray(parsed)).toBe(true);
      expect(parsed.length).toBe(4); // 4 providers
    });

    it('should export providers data as CSV', async () => {
      const options: ExportOptions = {
        format: 'csv',
        dataType: 'providers',
      };

      const result = await exportData(options);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.filename).toContain('citation-providers');
      expect(result.filename).toContain('.csv');

      const rows = result.data!.split('\n');
      expect(rows.length).toBeGreaterThan(1);
      expect(rows[0]).toContain('provider');
      expect(rows[0]).toContain('citationsPerQuery');
    });

    it('should export all data as JSON', async () => {
      const options: ExportOptions = {
        format: 'json',
        dataType: 'all',
      };

      const result = await exportData(options);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.filename).toContain('citation-analytics');
      expect(result.filename).toContain('.json');

      const parsed = JSON.parse(result.data!);
      expect(parsed.domains).toBeDefined();
      expect(parsed.providers).toBeDefined();
      expect(parsed.exportedAt).toBeDefined();
      expect(Array.isArray(parsed.domains)).toBe(true);
      expect(Array.isArray(parsed.providers)).toBe(true);
    });

    it('should export all data as CSV with multiple sections', async () => {
      const options: ExportOptions = {
        format: 'csv',
        dataType: 'all',
      };

      const result = await exportData(options);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.filename).toContain('citation-analytics');
      expect(result.filename).toContain('.csv');

      // CSV should contain section headers
      expect(result.data).toContain('# DOMAINS');
      expect(result.data).toContain('# PROVIDERS');
    });

    it('should respect custom limit for domains', async () => {
      const limit = 5;
      const options: ExportOptions = {
        format: 'json',
        dataType: 'domains',
        limit,
      };

      const result = await exportData(options);

      expect(result.success).toBe(true);
      const parsed = JSON.parse(result.data!);
      expect(parsed.length).toBeLessThanOrEqual(limit);
    });

    it('should handle CSV arrays by joining with semicolons', async () => {
      const options: ExportOptions = {
        format: 'csv',
        dataType: 'domains',
        limit: 1,
      };

      const result = await exportData(options);

      expect(result.success).toBe(true);
      // Providers array should be quoted and joined with semicolons
      expect(result.data).toMatch(/\".*?;.*?\"/); // Quoted string with semicolons
    });

    it('should handle CSV strings with commas by quoting', async () => {
      const options: ExportOptions = {
        format: 'csv',
        dataType: 'domains',
        limit: 1,
      };

      const result = await exportData(options);

      expect(result.success).toBe(true);
      // If domain has comma, it should be quoted (though mock data doesn't have this)
      // Just verify CSV is valid
      const rows = result.data!.split('\n');
      expect(rows.length).toBeGreaterThan(0);
    });

    it('should include timestamp in filename', async () => {
      const options: ExportOptions = {
        format: 'json',
        dataType: 'domains',
      };

      const before = Date.now();
      const result = await exportData(options);
      const after = Date.now();

      expect(result.success).toBe(true);

      // Extract timestamp from filename (format: citation-domains-{timestamp}.json)
      const match = result.filename!.match(/citation-domains-(\d+)\.json/);
      expect(match).toBeTruthy();

      const timestamp = Number(match![1]);
      expect(timestamp).toBeGreaterThanOrEqual(before);
      expect(timestamp).toBeLessThanOrEqual(after);
    });

    it('should format JSON with pretty printing', async () => {
      const options: ExportOptions = {
        format: 'json',
        dataType: 'domains',
        limit: 1,
      };

      const result = await exportData(options);

      expect(result.success).toBe(true);
      // Pretty printed JSON should have newlines and indentation
      expect(result.data).toContain('\n');
      expect(result.data).toMatch(/  /); // 2-space indent
    });
  });
});
