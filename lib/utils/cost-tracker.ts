/**
 * Cost tracking utility for monitoring API usage costs
 */

export interface CostEntry {
  timestamp: number;
  provider: 'gemini' | 'openai';
  operation: string;
  tokensUsed: number;
  cost: number;
  metadata?: Record<string, unknown>;
}

export interface CostSummary {
  totalCost: number;
  totalTokens: number;
  entriesCount: number;
  byProvider: {
    gemini: { cost: number; tokens: number; count: number };
    openai: { cost: number; tokens: number; count: number };
  };
  byOperation: Record<string, { cost: number; tokens: number; count: number }>;
}

export class CostTracker {
  private entries: CostEntry[];
  private maxEntries: number;

  constructor(maxEntries: number = 10000) {
    this.entries = [];
    this.maxEntries = maxEntries;
  }

  /**
   * Track a cost entry
   */
  track(entry: Omit<CostEntry, 'timestamp'>): void {
    this.entries.push({
      ...entry,
      timestamp: Date.now(),
    });

    // Keep only last maxEntries
    if (this.entries.length > this.maxEntries) {
      this.entries = this.entries.slice(-this.maxEntries);
    }
  }

  /**
   * Get cost summary for all entries
   */
  getSummary(sinceTimestamp?: number): CostSummary {
    const filteredEntries = sinceTimestamp
      ? this.entries.filter((e) => e.timestamp >= sinceTimestamp)
      : this.entries;

    const summary: CostSummary = {
      totalCost: 0,
      totalTokens: 0,
      entriesCount: filteredEntries.length,
      byProvider: {
        gemini: { cost: 0, tokens: 0, count: 0 },
        openai: { cost: 0, tokens: 0, count: 0 },
      },
      byOperation: {},
    };

    for (const entry of filteredEntries) {
      // Total
      summary.totalCost += entry.cost;
      summary.totalTokens += entry.tokensUsed;

      // By provider
      summary.byProvider[entry.provider].cost += entry.cost;
      summary.byProvider[entry.provider].tokens += entry.tokensUsed;
      summary.byProvider[entry.provider].count += 1;

      // By operation
      if (!summary.byOperation[entry.operation]) {
        summary.byOperation[entry.operation] = { cost: 0, tokens: 0, count: 0 };
      }
      summary.byOperation[entry.operation].cost += entry.cost;
      summary.byOperation[entry.operation].tokens += entry.tokensUsed;
      summary.byOperation[entry.operation].count += 1;
    }

    return summary;
  }

  /**
   * Get entries within a time range
   */
  getEntries(startTimestamp?: number, endTimestamp?: number): CostEntry[] {
    return this.entries.filter((entry) => {
      if (startTimestamp && entry.timestamp < startTimestamp) return false;
      if (endTimestamp && entry.timestamp > endTimestamp) return false;
      return true;
    });
  }

  /**
   * Calculate average cost per operation
   */
  getAverageCost(operation?: string): number {
    const filteredEntries = operation
      ? this.entries.filter((e) => e.operation === operation)
      : this.entries;

    if (filteredEntries.length === 0) return 0;

    const totalCost = filteredEntries.reduce((sum, e) => sum + e.cost, 0);
    return totalCost / filteredEntries.length;
  }

  /**
   * Calculate cost for last N minutes
   */
  getCostLastMinutes(minutes: number): number {
    const since = Date.now() - minutes * 60 * 1000;
    const summary = this.getSummary(since);
    return summary.totalCost;
  }

  /**
   * Get cost estimate for N queries
   */
  estimateCost(queries: number, operation: string): number {
    const avgCost = this.getAverageCost(operation);
    return avgCost * queries;
  }

  /**
   * Clear all entries
   */
  clear(): void {
    this.entries = [];
  }

  /**
   * Export entries as JSON
   */
  export(): CostEntry[] {
    return [...this.entries];
  }

  /**
   * Import entries from JSON
   */
  import(entries: CostEntry[]): void {
    this.entries = [...entries];
    if (this.entries.length > this.maxEntries) {
      this.entries = this.entries.slice(-this.maxEntries);
    }
  }
}
