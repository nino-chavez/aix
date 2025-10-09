/**
 * Competitive Intelligence Server Actions
 * Public API for domain tracking, competitor analysis, and market share monitoring
 */

'use server';

import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { DomainTrackingService } from '@/lib/services/domain-tracking-service';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import type { Citation } from '@/lib/services/citation-snapshot-service';
import type {
  DomainCitation,
  DomainPerformance,
  DomainRanking,
  MarketShare,
} from '@/lib/services/domain-tracking-service';

// ============================================================================
// Types
// ============================================================================

export type {
  DomainCitation,
  DomainPerformance,
  DomainRanking,
  MarketShare,
};

// ============================================================================
// Domain Tracking Actions
// ============================================================================

/**
 * Track domain citations for a query
 */
export async function trackDomainCitations(params: {
  queryId: string;
  provider: LLMProvider;
  citations: Citation[];
}): Promise<{ success: boolean; tracked?: number; error?: string }> {
  try {
    await getUserOrgContext();
    const service = new DomainTrackingService();
    return await service.trackDomainCitations(params);
  } catch (error) {
    console.error('Track domain citations error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to track domain citations',
    };
  }
}

/**
 * Get domain performance metrics
 */
export async function getDomainPerformance(params: {
  domain: string;
  queryId?: string;
  provider?: LLMProvider;
  startDate?: Date;
  endDate?: Date;
}): Promise<{ success: boolean; performance?: DomainPerformance; error?: string }> {
  try {
    await getUserOrgContext();
    const service = new DomainTrackingService();
    return await service.getDomainPerformance(params);
  } catch (error) {
    console.error('Get domain performance error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get domain performance',
    };
  }
}

/**
 * Calculate market share from citations
 */
export async function calculateMarketShare(params: {
  queryId: string;
  provider: LLMProvider;
  citations: Citation[];
}): Promise<{ success: boolean; marketShares?: MarketShare[]; error?: string }> {
  try {
    await getUserOrgContext();
    const service = new DomainTrackingService();
    return await service.calculateMarketShare(params);
  } catch (error) {
    console.error('Calculate market share error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to calculate market share',
    };
  }
}

/**
 * Get top domains by citations
 */
export async function getTopDomains(params: {
  queryId?: string;
  provider?: LLMProvider;
  limit?: number;
}): Promise<{ success: boolean; domains?: DomainRanking[]; error?: string }> {
  try {
    await getUserOrgContext();
    const service = new DomainTrackingService();
    return await service.getTopDomains(params);
  } catch (error) {
    console.error('Get top domains error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get top domains',
    };
  }
}

/**
 * Get domain citations
 */
export async function getDomainCitations(params: {
  domain: string;
  queryId?: string;
  provider?: LLMProvider;
  limit?: number;
  offset?: number;
}): Promise<{ success: boolean; citations?: DomainCitation[]; error?: string }> {
  try {
    await getUserOrgContext();
    const service = new DomainTrackingService();
    return await service.getDomainCitations(params);
  } catch (error) {
    console.error('Get domain citations error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get domain citations',
    };
  }
}
