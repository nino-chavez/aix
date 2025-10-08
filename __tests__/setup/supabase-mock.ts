/**
 * Supabase mock setup for tests
 * Provides pre-configured test data
 */

import { createMockSupabaseClient } from '../../__mocks__/supabase';

export function setupSupabaseMock() {
  const mockClient = createMockSupabaseClient();

  // Mock citations table
  mockClient.setMockData('citations', {
    data: [
      {
        id: '1',
        response_id: 'resp1',
        domain: 'example.com',
        url: 'https://example.com/article',
        snippet: 'Test snippet',
        position: 1,
        created_at: new Date().toISOString(),
        llm_responses: { provider: 'claude', query_id: 'query1' },
      },
      {
        id: '2',
        response_id: 'resp2',
        domain: 'test.com',
        url: 'https://test.com/page',
        snippet: 'Another snippet',
        position: 2,
        created_at: new Date().toISOString(),
        llm_responses: { provider: 'gemini', query_id: 'query1' },
      },
    ],
    error: null,
  });

  // Mock llm_queries table
  mockClient.setMockData('llm_queries', {
    data: [
      {
        id: 'query1',
        query_text: 'Test query',
        persona: 'developer',
        journey_stage: 'awareness',
        created_at: new Date().toISOString(),
      },
    ],
    error: null,
  });

  // Mock llm_responses table
  mockClient.setMockData('llm_responses', {
    data: [
      {
        id: 'resp1',
        query_id: 'query1',
        provider: 'claude',
        cost: 0.01,
        latency_ms: 1000,
        created_at: new Date().toISOString(),
      },
      {
        id: 'resp2',
        query_id: 'query1',
        provider: 'gemini',
        cost: 0.005,
        latency_ms: 800,
        created_at: new Date().toISOString(),
      },
    ],
    error: null,
  });

  return mockClient;
}
