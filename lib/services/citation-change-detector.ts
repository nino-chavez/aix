/**
 * Citation Change Detector Service
 * Detects, classifies, and records citation changes with severity and cause attribution
 */

import { getServerSupabase } from '@/lib/supabase/server-client';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import type {
  Citation,
  CitationComparison,
  RankChange,
} from './citation-snapshot-service';

// ============================================================================
// Types
// ============================================================================

export type ChangeType = 'gained' | 'lost' | 'rank_up' | 'rank_down' | 'rank_stable';
export type Severity = 'minor' | 'moderate' | 'significant' | 'critical';

export interface CitationChange {
  queryId: string;
  queryText: string;
  provider: LLMProvider;
  changeType: ChangeType;
  domain: string;
  url: string;
  oldPosition?: number;
  newPosition?: number;
  positionChange?: number;
  severity: Severity;
  potentialCauses: string[];
  oldSnapshotId?: string;
  newSnapshotId?: string;
}

export interface ChangeDetectionResult {
  success: boolean;
  changesRecorded?: number;
  changeIds?: string[];
  error?: string;
}

// ============================================================================
// Citation Change Detector Service
// ============================================================================

export class CitationChangeDetector {
  /**
   * Detect changes from a comparison and convert to change records
   */
  detectChanges(params: {
    queryId: string;
    queryText: string;
    provider: LLMProvider;
    comparison: CitationComparison;
    oldSnapshotId?: string;
    newSnapshotId?: string;
  }): CitationChange[] {
    const changes: CitationChange[] = [];
    const { queryId, queryText, provider, comparison, oldSnapshotId, newSnapshotId } = params;

    // Process gained citations
    comparison.gained.forEach((citation) => {
      changes.push({
        queryId,
        queryText,
        provider,
        changeType: 'gained',
        domain: citation.domain,
        url: citation.url,
        newPosition: citation.position,
        positionChange: undefined,
        severity: this.calculateGainedSeverity(citation),
        potentialCauses: this.suggestGainedCauses(citation),
        oldSnapshotId,
        newSnapshotId,
      });
    });

    // Process lost citations
    comparison.lost.forEach((citation) => {
      changes.push({
        queryId,
        queryText,
        provider,
        changeType: 'lost',
        domain: citation.domain,
        url: citation.url,
        oldPosition: citation.position,
        positionChange: undefined,
        severity: this.calculateLostSeverity(citation),
        potentialCauses: this.suggestLostCauses(citation),
        oldSnapshotId,
        newSnapshotId,
      });
    });

    // Process rank changes
    comparison.rankChanges.forEach((rankChange) => {
      const changeType = this.classifyRankChange(rankChange);
      changes.push({
        queryId,
        queryText,
        provider,
        changeType,
        domain: rankChange.domain,
        url: rankChange.url,
        oldPosition: rankChange.oldPosition,
        newPosition: rankChange.newPosition,
        positionChange: rankChange.change,
        severity: this.calculateRankChangeSeverity(rankChange),
        potentialCauses: this.suggestRankChangeCauses(rankChange),
        oldSnapshotId,
        newSnapshotId,
      });
    });

    return changes;
  }

  /**
   * Record changes to the database
   */
  async recordChanges(
    changes: CitationChange[]
  ): Promise<ChangeDetectionResult> {
    try {
      if (changes.length === 0) {
        return {
          success: true,
          changesRecorded: 0,
          changeIds: [],
        };
      }

      const supabase = getServerSupabase();

      // Transform to database format
      const records = changes.map((change) => ({
        query_id: change.queryId,
        query_text: change.queryText,
        provider: change.provider,
        change_type: change.changeType,
        domain: change.domain,
        url: change.url,
        old_position: change.oldPosition || null,
        new_position: change.newPosition || null,
        position_change: change.positionChange || null,
        severity: change.severity,
        potential_causes: change.potentialCauses,
        old_snapshot_id: change.oldSnapshotId || null,
        new_snapshot_id: change.newSnapshotId || null,
      }));

      const { data, error } = await supabase
        .from('citation_changes')
        .insert(records)
        .select('id');

      if (error) {
        throw new Error(`Failed to record changes: ${error.message}`);
      }

      return {
        success: true,
        changesRecorded: data.length,
        changeIds: data.map((row) => row.id),
      };
    } catch (error) {
      console.error('Record changes error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to record changes',
      };
    }
  }

  /**
   * Detect and record changes in one operation
   */
  async detectAndRecordChanges(params: {
    queryId: string;
    queryText: string;
    provider: LLMProvider;
    comparison: CitationComparison;
    oldSnapshotId?: string;
    newSnapshotId?: string;
  }): Promise<ChangeDetectionResult> {
    const changes = this.detectChanges(params);
    return this.recordChanges(changes);
  }

  // ============================================================================
  // Severity Calculation
  // ============================================================================

  /**
   * Calculate severity for gained citations
   */
  private calculateGainedSeverity(citation: Citation): Severity {
    const position = citation.position || 999;

    // Top 3 position = significant/critical
    if (position === 1) return 'critical'; // #1 citation is critical
    if (position <= 3) return 'significant'; // Top 3 is significant
    if (position <= 5) return 'moderate'; // Top 5 is moderate
    return 'minor'; // Beyond top 5 is minor
  }

  /**
   * Calculate severity for lost citations
   */
  private calculateLostSeverity(citation: Citation): Severity {
    const position = citation.position || 999;

    // Losing top position = critical/significant
    if (position === 1) return 'critical'; // Lost #1 is critical
    if (position <= 3) return 'significant'; // Lost top 3 is significant
    if (position <= 5) return 'moderate'; // Lost top 5 is moderate
    return 'minor'; // Lost beyond top 5 is minor
  }

  /**
   * Calculate severity for rank changes
   */
  private calculateRankChangeSeverity(rankChange: RankChange): Severity {
    const positionChange = Math.abs(rankChange.change);
    const oldPosition = rankChange.oldPosition;
    const newPosition = rankChange.newPosition;

    // Moving into or out of #1 = critical
    if (oldPosition === 1 || newPosition === 1) {
      return 'critical';
    }

    // Moving into or out of top 3 = significant
    if (oldPosition <= 3 || newPosition <= 3) {
      return 'significant';
    }

    // Large position changes = significant
    if (positionChange >= 5) return 'significant';

    // Moderate position changes
    if (positionChange >= 3) return 'moderate';

    // Small position changes
    return 'minor';
  }

  // ============================================================================
  // Cause Attribution
  // ============================================================================

  /**
   * Suggest potential causes for gained citations
   */
  private suggestGainedCauses(citation: Citation): string[] {
    const position = citation.position || 999;
    const causes: string[] = [];

    if (position === 1) {
      causes.push('Published high-quality, authoritative content on the topic');
      causes.push('Strong domain authority and relevance to query');
      causes.push('Excellent technical SEO (page speed, mobile optimization)');
      causes.push('High-quality backlinks from authoritative sources');
    } else if (position <= 3) {
      causes.push('Published relevant, well-researched content');
      causes.push('Improved domain authority or relevance');
      causes.push('Good technical SEO implementation');
      causes.push('Quality backlinks or content citations');
    } else if (position <= 5) {
      causes.push('Published new content related to the query');
      causes.push('Content freshness or recent updates');
      causes.push('Improved on-page SEO');
      causes.push('Backlink acquisition');
    } else {
      causes.push('New content published on the topic');
      causes.push('Improved relevance to query');
      causes.push('SEO improvements');
    }

    return causes;
  }

  /**
   * Suggest potential causes for lost citations
   */
  private suggestLostCauses(citation: Citation): string[] {
    const position = citation.position || 999;
    const causes: string[] = [];

    if (position === 1) {
      causes.push('Content removed, significantly changed, or outdated');
      causes.push('Competitor published superior content on the topic');
      causes.push('Domain authority decreased or penalties applied');
      causes.push('Technical SEO issues (404 errors, slow load times, broken links)');
      causes.push('Loss of critical backlinks');
    } else if (position <= 3) {
      causes.push('Content removed or significantly changed');
      causes.push('Competitor content became more relevant');
      causes.push('Decreased domain authority');
      causes.push('Technical issues affecting page accessibility');
      causes.push('Lost important backlinks');
    } else if (position <= 5) {
      causes.push('Content removed or outdated');
      causes.push('Competitors improved their content');
      causes.push('SEO ranking factors weakened');
      causes.push('Technical issues (slow load, mobile issues)');
    } else {
      causes.push('Content removed or became less relevant');
      causes.push('Increased competition for the query');
      causes.push('SEO ranking decreased');
    }

    return causes;
  }

  /**
   * Suggest potential causes for rank changes
   */
  private suggestRankChangeCauses(rankChange: RankChange): string[] {
    const change = rankChange.change;
    const causes: string[] = [];

    if (change > 0) {
      // Moved up (positive change = lower number = better rank)
      if (change >= 5) {
        causes.push('Significant content improvements or updates');
        causes.push('Major backlink acquisition from authoritative sources');
        causes.push('Competitor content quality decreased');
        causes.push('Technical SEO improvements (speed, mobile, structure)');
        causes.push('Increased domain authority or relevance');
      } else if (change >= 3) {
        causes.push('Content updates or improvements');
        causes.push('Gained quality backlinks');
        causes.push('Competitor position weakened');
        causes.push('SEO optimizations implemented');
      } else {
        causes.push('Minor content updates');
        causes.push('Small SEO improvements');
        causes.push('Natural ranking fluctuation');
      }
    } else {
      // Moved down (negative change = higher number = worse rank)
      const absChange = Math.abs(change);

      if (absChange >= 5) {
        causes.push('Competitor published superior content');
        causes.push('Content became outdated or less relevant');
        causes.push('Lost important backlinks');
        causes.push('Technical issues affecting page performance');
        causes.push('Domain authority decreased');
      } else if (absChange >= 3) {
        causes.push('Competitor content improved');
        causes.push('Content freshness decreased');
        causes.push('Lost some backlinks');
        causes.push('Minor technical issues');
      } else {
        causes.push('Natural ranking fluctuation');
        causes.push('Competitor made small improvements');
        causes.push('Content age affecting freshness score');
      }
    }

    return causes;
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  /**
   * Classify rank change as up/down/stable
   */
  private classifyRankChange(rankChange: RankChange): ChangeType {
    if (rankChange.change > 0) {
      // Positive change = moved up (lower position number = better)
      return 'rank_up';
    } else if (rankChange.change < 0) {
      // Negative change = moved down (higher position number = worse)
      return 'rank_down';
    } else {
      return 'rank_stable';
    }
  }

  /**
   * Get changes for a query
   */
  async getChangesForQuery(params: {
    queryId: string;
    provider?: LLMProvider; // Deprecated: use providers instead
    providers?: LLMProvider[]; // Support multiple providers
    changeType?: ChangeType;
    severity?: Severity;
    limit?: number;
    offset?: number;
  }): Promise<{
    success: boolean;
    changes?: CitationChange[];
    error?: string;
  }> {
    try {
      const supabase = getServerSupabase();

      let query = supabase
        .from('citation_changes')
        .select('*')
        .eq('query_id', params.queryId)
        .order('detected_at', { ascending: false });

      // Support multiple providers: use providers array if provided, otherwise fall back to single provider
      const effectiveProviders = params.providers || (params.provider ? [params.provider] : undefined);
      if (effectiveProviders && effectiveProviders.length > 0) {
        if (effectiveProviders.length === 1) {
          query = query.eq('provider', effectiveProviders[0]);
        } else {
          query = query.in('provider', effectiveProviders);
        }
      }

      if (params.changeType) {
        query = query.eq('change_type', params.changeType);
      }

      if (params.severity) {
        query = query.eq('severity', params.severity);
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
        throw new Error(`Failed to get changes: ${error.message}`);
      }

      const changes: CitationChange[] = (data || []).map((row) => ({
        queryId: row.query_id,
        queryText: row.query_text,
        provider: row.provider,
        changeType: row.change_type,
        domain: row.domain,
        url: row.url,
        oldPosition: row.old_position || undefined,
        newPosition: row.new_position || undefined,
        positionChange: row.position_change || undefined,
        severity: row.severity,
        potentialCauses: row.potential_causes || [],
        oldSnapshotId: row.old_snapshot_id || undefined,
        newSnapshotId: row.new_snapshot_id || undefined,
      }));

      return {
        success: true,
        changes,
      };
    } catch (error) {
      console.error('Get changes for query error:', error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Failed to get changes',
      };
    }
  }

  /**
   * Get recent significant changes across all queries
   */
  async getRecentSignificantChanges(params: {
    severity?: Severity[];
    limit?: number;
    provider?: LLMProvider;
  }): Promise<{
    success: boolean;
    changes?: CitationChange[];
    error?: string;
  }> {
    try {
      const supabase = getServerSupabase();

      let query = supabase
        .from('citation_changes')
        .select('*')
        .order('detected_at', { ascending: false });

      if (params.severity && params.severity.length > 0) {
        query = query.in('severity', params.severity);
      } else {
        // Default to significant and critical only
        query = query.in('severity', ['significant', 'critical']);
      }

      if (params.provider) {
        query = query.eq('provider', params.provider);
      }

      if (params.limit) {
        query = query.limit(params.limit);
      } else {
        query = query.limit(50); // Default limit
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to get significant changes: ${error.message}`);
      }

      const changes: CitationChange[] = (data || []).map((row) => ({
        queryId: row.query_id,
        queryText: row.query_text,
        provider: row.provider,
        changeType: row.change_type,
        domain: row.domain,
        url: row.url,
        oldPosition: row.old_position || undefined,
        newPosition: row.new_position || undefined,
        positionChange: row.position_change || undefined,
        severity: row.severity,
        potentialCauses: row.potential_causes || [],
        oldSnapshotId: row.old_snapshot_id || undefined,
        newSnapshotId: row.new_snapshot_id || undefined,
      }));

      return {
        success: true,
        changes,
      };
    } catch (error) {
      console.error('Get recent significant changes error:', error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to get significant changes',
      };
    }
  }
}
