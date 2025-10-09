/**
 * Domain Tracking Service
 * Tracks citation performance at the domain level
 */

import { getServerSupabase } from '@/lib/supabase/server-client';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import type { Citation } from './citation-snapshot-service';

// ============================================================================
// Types
// ============================================================================

export interface DomainCitation {
  id: string;
  domain: string;
  queryId: string;
  provider: LLMProvider;
  citationDate: string;
  position: number;
  totalCitations: number;
  marketShare: number;
  url?: string;
  title?: string;
  snippet?: string;
  createdAt: string;
}

export interface DomainPerformance {
  domain: string;
  citationCount: number;
  avgPosition: number;
  avgMarketShare: number;
  firstSeen: string;
  lastSeen: string;
  trend: 'rising' | 'falling' | 'stable';
}

export interface DomainRanking {
  rank: number;
  domain: string;
  citationCount: number;
  avgPosition: number;
  marketShare: number;
}

export interface MarketShare {
  domain: string;
  share: number; // Percentage
  citations: number;
  avgPosition: number;
}

// ============================================================================
// Domain Tracking Service
// ============================================================================

export class DomainTrackingService {
  /**
   * Track citations for a domain
   */
  async trackDomainCitations(params: {
    queryId: string;
    provider: LLMProvider;
    citations: Citation[];
  }): Promise<{ success: boolean; tracked?: number; error?: string }> {
    try {
      const supabase = getServerSupabase();

      // Extract domain from each citation and calculate market share
      const totalCitations = params.citations.length;
      const domainCounts = new Map<string, number>();

      // Count citations per domain
      params.citations.forEach((citation) => {
        const count = domainCounts.get(citation.domain) || 0;
        domainCounts.set(citation.domain, count + 1);
      });

      // Create domain citation records
      const records = params.citations.map((citation) => {
        const domainCitationCount = domainCounts.get(citation.domain) || 1;
        const marketShare = (domainCitationCount / totalCitations) * 100;

        return {
          domain: citation.domain,
          query_id: params.queryId,
          provider: params.provider,
          position: citation.position || 0,
          total_citations: totalCitations,
          market_share: Number(marketShare.toFixed(2)),
          url: citation.url,
          title: citation.title,
          snippet: citation.snippet,
        };
      });

      const { error } = await supabase
        .from('domain_citations')
        .insert(records);

      if (error) {
        throw new Error(`Failed to track domain citations: ${error.message}`);
      }

      return {
        success: true,
        tracked: records.length,
      };
    } catch (error) {
      console.error('Track domain citations error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to track domain citations',
      };
    }
  }

  /**
   * Get domain performance over time
   */
  async getDomainPerformance(params: {
    domain: string;
    queryId?: string;
    provider?: LLMProvider;
    startDate?: Date;
    endDate?: Date;
  }): Promise<{ success: boolean; performance?: DomainPerformance; error?: string }> {
    try {
      const supabase = getServerSupabase();

      let query = supabase
        .from('domain_citations')
        .select('*')
        .eq('domain', params.domain);

      if (params.queryId) {
        query = query.eq('query_id', params.queryId);
      }

      if (params.provider) {
        query = query.eq('provider', params.provider);
      }

      if (params.startDate) {
        query = query.gte('citation_date', params.startDate.toISOString());
      }

      if (params.endDate) {
        query = query.lte('citation_date', params.endDate.toISOString());
      }

      const { data, error } = await query.order('citation_date', { ascending: true });

      if (error) {
        throw new Error(`Failed to get domain performance: ${error.message}`);
      }

      if (!data || data.length === 0) {
        return { success: true, performance: undefined };
      }

      // Calculate performance metrics
      const citationCount = data.length;
      const avgPosition = data.reduce((sum, d) => sum + d.position, 0) / citationCount;
      const avgMarketShare = data.reduce((sum, d) => sum + d.market_share, 0) / citationCount;
      const firstSeen = data[0].citation_date;
      const lastSeen = data[data.length - 1].citation_date;

      // Calculate trend (compare first half vs second half)
      const trend = this.calculateTrend(data);

      const performance: DomainPerformance = {
        domain: params.domain,
        citationCount,
        avgPosition,
        avgMarketShare,
        firstSeen,
        lastSeen,
        trend,
      };

      return {
        success: true,
        performance,
      };
    } catch (error) {
      console.error('Get domain performance error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get domain performance',
      };
    }
  }

  /**
   * Calculate current market share
   */
  async calculateMarketShare(params: {
    queryId: string;
    provider: LLMProvider;
    citations: Citation[];
  }): Promise<{ success: boolean; marketShares?: MarketShare[]; error?: string }> {
    try {
      // Group citations by domain
      const domainGroups = new Map<string, Citation[]>();

      params.citations.forEach((citation) => {
        const group = domainGroups.get(citation.domain) || [];
        group.push(citation);
        domainGroups.set(citation.domain, group);
      });

      const totalCitations = params.citations.length;

      // Calculate market share for each domain
      const marketShares: MarketShare[] = [];

      domainGroups.forEach((citations, domain) => {
        const citationCount = citations.length;
        const share = (citationCount / totalCitations) * 100;
        const avgPosition =
          citations.reduce((sum, c) => sum + (c.position || 0), 0) / citationCount;

        marketShares.push({
          domain,
          share: Number(share.toFixed(2)),
          citations: citationCount,
          avgPosition: Number(avgPosition.toFixed(2)),
        });
      });

      // Sort by market share descending
      marketShares.sort((a, b) => b.share - a.share);

      return {
        success: true,
        marketShares,
      };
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
  async getTopDomains(params: {
    queryId?: string;
    provider?: LLMProvider;
    limit?: number;
  }): Promise<{ success: boolean; domains?: DomainRanking[]; error?: string }> {
    try {
      const supabase = getServerSupabase();

      let query = supabase
        .from('domain_citations')
        .select('domain, position, market_share');

      if (params.queryId) {
        query = query.eq('query_id', params.queryId);
      }

      if (params.provider) {
        query = query.eq('provider', params.provider);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to get top domains: ${error.message}`);
      }

      if (!data || data.length === 0) {
        return { success: true, domains: [] };
      }

      // Group by domain and aggregate
      const domainStats = new Map<
        string,
        { citations: number; positions: number[]; marketShares: number[] }
      >();

      data.forEach((row) => {
        const stats = domainStats.get(row.domain) || {
          citations: 0,
          positions: [],
          marketShares: [],
        };
        stats.citations++;
        stats.positions.push(row.position);
        stats.marketShares.push(row.market_share);
        domainStats.set(row.domain, stats);
      });

      // Convert to rankings
      const rankings: DomainRanking[] = [];

      domainStats.forEach((stats, domain) => {
        const avgPosition =
          stats.positions.reduce((sum, p) => sum + p, 0) / stats.positions.length;
        const marketShare =
          stats.marketShares.reduce((sum, m) => sum + m, 0) / stats.marketShares.length;

        rankings.push({
          rank: 0, // Will be set after sorting
          domain,
          citationCount: stats.citations,
          avgPosition: Number(avgPosition.toFixed(2)),
          marketShare: Number(marketShare.toFixed(2)),
        });
      });

      // Sort by citation count desc, then avg position asc
      rankings.sort(
        (a, b) =>
          b.citationCount - a.citationCount ||
          a.avgPosition - b.avgPosition
      );

      // Assign ranks
      rankings.forEach((ranking, index) => {
        ranking.rank = index + 1;
      });

      // Apply limit
      const limit = params.limit || rankings.length;
      const topDomains = rankings.slice(0, limit);

      return {
        success: true,
        domains: topDomains,
      };
    } catch (error) {
      console.error('Get top domains error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get top domains',
      };
    }
  }

  /**
   * Get domain citations for a query
   */
  async getDomainCitations(params: {
    domain: string;
    queryId?: string;
    provider?: LLMProvider;
    limit?: number;
    offset?: number;
  }): Promise<{ success: boolean; citations?: DomainCitation[]; error?: string }> {
    try {
      const supabase = getServerSupabase();

      let query = supabase
        .from('domain_citations')
        .select('*')
        .eq('domain', params.domain)
        .order('citation_date', { ascending: false });

      if (params.queryId) {
        query = query.eq('query_id', params.queryId);
      }

      if (params.provider) {
        query = query.eq('provider', params.provider);
      }

      if (params.limit) {
        query = query.limit(params.limit);
      }

      if (params.offset) {
        query = query.range(
          params.offset,
          params.offset + (params.limit || 10) - 1
        );
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to get domain citations: ${error.message}`);
      }

      const citations: DomainCitation[] = (data || []).map((row) => ({
        id: row.id,
        domain: row.domain,
        queryId: row.query_id,
        provider: row.provider,
        citationDate: row.citation_date,
        position: row.position,
        totalCitations: row.total_citations,
        marketShare: parseFloat(row.market_share),
        url: row.url,
        title: row.title,
        snippet: row.snippet,
        createdAt: row.created_at,
      }));

      return {
        success: true,
        citations,
      };
    } catch (error) {
      console.error('Get domain citations error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get domain citations',
      };
    }
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Calculate trend from citation data
   */
  private calculateTrend(data: any[]): 'rising' | 'falling' | 'stable' {
    if (data.length < 2) {
      return 'stable';
    }

    // Split into first half and second half
    const midpoint = Math.floor(data.length / 2);
    const firstHalf = data.slice(0, midpoint);
    const secondHalf = data.slice(midpoint);

    // Calculate average position for each half
    const firstAvgPosition =
      firstHalf.reduce((sum, d) => sum + d.position, 0) / firstHalf.length;
    const secondAvgPosition =
      secondHalf.reduce((sum, d) => sum + d.position, 0) / secondHalf.length;

    // Lower position number = better (rising)
    // Higher position number = worse (falling)
    const positionChange = secondAvgPosition - firstAvgPosition;

    // Define threshold for stable (within 1 position)
    if (Math.abs(positionChange) < 1) {
      return 'stable';
    }

    return positionChange < 0 ? 'rising' : 'falling';
  }

  /**
   * Extract domain from URL
   */
  extractDomain(url: string): string {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  }
}
