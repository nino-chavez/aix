/**
 * Mock Supabase client for testing
 * Provides a mock implementation of Supabase client methods
 */

export interface MockSupabaseQuery<T = any> {
  data: T | null;
  error: Error | null;
  count?: number | null;
}

export class MockSupabaseClient {
  private mockData: Map<string, MockSupabaseQuery> = new Map();
  private queryBuilder: MockQueryBuilder;

  constructor() {
    this.queryBuilder = new MockQueryBuilder(this.mockData);
  }

  /**
   * Mock the `from` method to return a query builder
   */
  from(table: string) {
    this.queryBuilder.setTable(table);
    return this.queryBuilder;
  }

  /**
   * Set mock data for a specific table
   */
  setMockData(table: string, data: MockSupabaseQuery) {
    this.mockData.set(table, data);
  }

  /**
   * Clear all mock data
   */
  clearMockData() {
    this.mockData.clear();
  }
}

class MockQueryBuilder {
  private mockData: Map<string, MockSupabaseQuery>;
  private currentTable: string = '';
  // selectFields is reserved for future use
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private selectFields: string = '*';
  private filters: Map<string, any> = new Map();
  private orderColumn: string | null = null;
  private orderAscending: boolean = true;
  private limitValue: number | null = null;
  private rangeStart: number | null = null;
  private rangeEnd: number | null = null;
  private countOption: boolean = false;
  private headOption: boolean = false;

  constructor(mockData: Map<string, MockSupabaseQuery>) {
    this.mockData = mockData;
  }

  setTable(table: string) {
    this.currentTable = table;
    this.filters.clear();
    this.selectFields = '*';
    this.orderColumn = null;
    this.limitValue = null;
    this.rangeStart = null;
    this.rangeEnd = null;
    this.countOption = false;
    this.headOption = false;
    return this;
  }

  select(fields: string = '*', options?: { count?: 'exact'; head?: boolean }) {
    this.selectFields = fields;
    if (options?.count) {
      this.countOption = true;
    }
    if (options?.head) {
      this.headOption = true;
    }
    return this;
  }

  eq(column: string, value: any) {
    this.filters.set(`eq_${column}`, value);
    return this;
  }

  in(column: string, values: any[]) {
    this.filters.set(`in_${column}`, values);
    return this;
  }

  gte(column: string, value: any) {
    this.filters.set(`gte_${column}`, value);
    return this;
  }

  lt(column: string, value: any) {
    this.filters.set(`lt_${column}`, value);
    return this;
  }

  ilike(column: string, pattern: string) {
    this.filters.set(`ilike_${column}`, pattern);
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orderColumn = column;
    this.orderAscending = options?.ascending !== false;
    return this;
  }

  limit(count: number) {
    this.limitValue = count;
    return this;
  }

  range(start: number, end: number) {
    this.rangeStart = start;
    this.rangeEnd = end;
    return this;
  }

  single() {
    // For single(), return the first item directly
    const mockResponse = this.mockData.get(this.currentTable);
    if (mockResponse?.data && Array.isArray(mockResponse.data)) {
      return Promise.resolve({
        data: mockResponse.data[0] || null,
        error: mockResponse.error,
      });
    }
    return Promise.resolve(mockResponse || { data: null, error: null });
  }

  /**
   * Execute the query and return mock data
   */
  then<TResult1 = MockSupabaseQuery, TResult2 = never>(
    resolve?: ((value: MockSupabaseQuery) => TResult1 | PromiseLike<TResult1>) | null,
    reject?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    const mockResponse = this.mockData.get(this.currentTable);

    if (!mockResponse) {
      const result = { data: null, error: null, count: null };
      return Promise.resolve(result).then(resolve, reject);
    }

    let data = mockResponse.data;
    const error = mockResponse.error;

    // Apply filters
    if (data && Array.isArray(data)) {
      data = this.applyFilters(data);

      // Apply ordering
      if (this.orderColumn && data.length > 0) {
        data = [...data].sort((a, b) => {
          const aVal = a[this.orderColumn!];
          const bVal = b[this.orderColumn!];
          const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
          return this.orderAscending ? comparison : -comparison;
        });
      }

      // Apply limit
      if (this.limitValue !== null) {
        data = data.slice(0, this.limitValue);
      }

      // Apply range
      if (this.rangeStart !== null && this.rangeEnd !== null) {
        data = data.slice(this.rangeStart, this.rangeEnd + 1);
      }
    }

    const result: MockSupabaseQuery = {
      data: this.headOption ? null : data,
      error,
      count: this.countOption ? (Array.isArray(data) ? data.length : 0) : undefined,
    };

    return Promise.resolve(result).then(resolve, reject);
  }

  private applyFilters(data: any[]): any[] {
    return data.filter((item) => {
      for (const [key, value] of this.filters.entries()) {
        if (key.startsWith('eq_')) {
          const column = key.substring(3);
          if (item[column] !== value) return false;
        } else if (key.startsWith('in_')) {
          const column = key.substring(3);
          if (!value.includes(item[column])) return false;
        } else if (key.startsWith('gte_')) {
          const column = key.substring(4);
          if (item[column] < value) return false;
        } else if (key.startsWith('lt_')) {
          const column = key.substring(3);
          if (item[column] >= value) return false;
        } else if (key.startsWith('ilike_')) {
          const column = key.substring(6);
          const pattern = value.replace(/%/g, '.*');
          const regex = new RegExp(pattern, 'i');
          if (!regex.test(item[column])) return false;
        }
      }
      return true;
    });
  }
}

/**
 * Create a mock Supabase client
 */
export function createMockSupabaseClient(): MockSupabaseClient {
  return new MockSupabaseClient();
}
