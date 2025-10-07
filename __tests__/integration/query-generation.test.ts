/**
 * Integration tests for Query Generation Service
 * Note: These tests use mock API keys and won't make real API calls
 */

import { QueryGenerationService } from '@/lib/services/query-generation-service';

describe('Query Generation Service Integration', () => {
  let service: QueryGenerationService;

  beforeAll(() => {
    // Use mock API keys for testing
    service = new QueryGenerationService('mock-gemini-key', 'mock-openai-key');
  });

  it('should initialize service', async () => {
    // This test verifies service can be constructed
    expect(service).toBeDefined();
  });

  it('should have cache and cost tracker', () => {
    const cacheStats = service.getCacheStats();
    const costSummary = service.getCostSummary();

    expect(cacheStats).toBeDefined();
    expect(costSummary).toBeDefined();
  });

  it('should clear cache', () => {
    service.clearCache();
    const stats = service.getCacheStats();
    expect(stats.size).toBe(0);
  });

  it('should track costs in summary', () => {
    const summary = service.getCostSummary();

    expect(summary).toHaveProperty('totalCost');
    expect(summary).toHaveProperty('totalTokens');
    expect(summary).toHaveProperty('byProvider');
    expect(summary).toHaveProperty('byOperation');
  });
});
