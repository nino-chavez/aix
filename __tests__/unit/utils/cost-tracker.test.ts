/**
 * Unit tests for CostTracker utility
 */

import { CostTracker } from '@/lib/utils/cost-tracker';

describe('CostTracker', () => {
  let tracker: CostTracker;

  beforeEach(() => {
    tracker = new CostTracker();
  });

  it('should track cost entries', () => {
    tracker.track({
      provider: 'gemini',
      operation: 'query_generation',
      tokensUsed: 1000,
      cost: 0.001,
    });

    const summary = tracker.getSummary();
    expect(summary.totalCost).toBe(0.001);
    expect(summary.totalTokens).toBe(1000);
    expect(summary.entriesCount).toBe(1);
  });

  it('should summarize by provider', () => {
    tracker.track({
      provider: 'gemini',
      operation: 'query_generation',
      tokensUsed: 1000,
      cost: 0.001,
    });

    tracker.track({
      provider: 'openai',
      operation: 'embedding',
      tokensUsed: 500,
      cost: 0.0001,
    });

    const summary = tracker.getSummary();
    expect(summary.byProvider.gemini.cost).toBe(0.001);
    expect(summary.byProvider.openai.cost).toBe(0.0001);
  });

  it('should summarize by operation', () => {
    tracker.track({
      provider: 'gemini',
      operation: 'query_generation',
      tokensUsed: 1000,
      cost: 0.001,
    });

    tracker.track({
      provider: 'gemini',
      operation: 'query_generation',
      tokensUsed: 1000,
      cost: 0.001,
    });

    const summary = tracker.getSummary();
    expect(summary.byOperation.query_generation.count).toBe(2);
    expect(summary.byOperation.query_generation.cost).toBe(0.002);
  });

  it('should calculate average cost', () => {
    tracker.track({
      provider: 'gemini',
      operation: 'test',
      tokensUsed: 1000,
      cost: 0.001,
    });

    tracker.track({
      provider: 'gemini',
      operation: 'test',
      tokensUsed: 1000,
      cost: 0.003,
    });

    expect(tracker.getAverageCost('test')).toBe(0.002);
  });

  it('should estimate cost for N queries', () => {
    tracker.track({
      provider: 'gemini',
      operation: 'query_generation',
      tokensUsed: 1000,
      cost: 0.001,
    });

    tracker.track({
      provider: 'gemini',
      operation: 'query_generation',
      tokensUsed: 1000,
      cost: 0.001,
    });

    const estimate = tracker.estimateCost(100, 'query_generation');
    expect(estimate).toBe(0.1); // 100 * 0.001 average
  });
});
