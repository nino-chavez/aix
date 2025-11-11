/**
 * Type definitions for batch worker
 */

export type LLMProvider = 'claude' | 'gpt4' | 'gemini' | 'perplexity';

export interface BatchJobData {
  batchId: string;
  orgId: string;
  queries: string[];
  providers: LLMProvider[];
  budgetLimit?: number;
  persona?: 'consumer' | 'enterprise-buyer' | 'researcher' | 'journalist' | 'default';
  webSearchConfig?: {
    claudeEnabled?: boolean;
    geminiEnabled?: boolean;
    claudeMaxSearches?: number;
  };
}

export interface BatchProgress {
  completedQueries: number;
  failedQueries: number;
  totalCost: number;
  currentQueryIndex: number;
}

export interface QueryResult {
  queryId: string;
  query: string;
  provider: LLMProvider;
  responseText: string;
  citations: string[];
  cost: number;
  latencyMs: number;
  tokensUsed?: {
    input: number;
    output: number;
  };
}
