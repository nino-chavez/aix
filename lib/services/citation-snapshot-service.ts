/**
 * Citation Snapshot Service
 * Handles creation and comparison of citation snapshots for change detection
 */

import { createHash } from 'crypto';
import { getServerSupabase } from '@/lib/supabase/server-client';
import type { LLMProvider } from '@/lib/api/llm-client-base';

// ============================================================================
// Types
// ============================================================================

export interface Citation {
  domain: string;
  url: string;
  title?: string;
  snippet?: string;
  position?: number;
}

export interface CitationSnapshot {
  id: string;
  queryId: string;
  queryText: string;
  provider: LLMProvider;
  snapshotDate: string;
  citations: Citation[];
  citationCount: number;
  citationsHash: string;
  createdAt: string;
}

export interface CitationComparison {
  gained: Citation[]; // New citations not in old snapshot
  lost: Citation[]; // Citations removed from old snapshot
  rankChanges: RankChange[]; // Citations that changed position
  unchanged: Citation[]; // Citations with same position
}

export interface RankChange {
  domain: string;
  url: string;
  oldPosition: number;
  newPosition: number;
  change: number; // Positive = moved up, negative = moved down
}

// ============================================================================
// Citation Snapshot Service
// ============================================================================

export class CitationSnapshotService {
  /**
   * Create a new citation snapshot
   */
  async createSnapshot(params: {
    queryId: string;
    queryText: string;
    provider: LLMProvider;
    citations: Citation[];
  }): Promise<{ success: boolean; snapshotId?: string; error?: string }> {
    try {
      const supabase = getServerSupabase();

      // Normalize citations (add position if not present)
      const normalizedCitations = this.normalizeCitations(params.citations);

      // Generate hash for quick comparison
      const citationsHash = this.generateCitationsHash(normalizedCitations);

      // Insert snapshot
      const { data, error } = await supabase
        .from('citation_snapshots')
        .insert({
          query_id: params.queryId,
          query_text: params.queryText,
          provider: params.provider,
          citations: normalizedCitations,
          citation_count: normalizedCitations.length,
          citations_hash: citationsHash,
        })
        .select('id')
        .single();

      if (error) {
        throw new Error(`Failed to create snapshot: ${error.message}`);
      }

      return {
        success: true,
        snapshotId: data.id,
      };
    } catch (error) {
      console.error('Create snapshot error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create snapshot',
      };
    }
  }

  /**
   * Get the most recent snapshot for a query and provider
   */
  async getLatestSnapshot(
    queryId: string,
    provider: LLMProvider
  ): Promise<{ success: boolean; snapshot?: CitationSnapshot; error?: string }> {
    try {
      const supabase = getServerSupabase();

      const { data, error } = await supabase
        .from('citation_snapshots')
        .select('*')
        .eq('query_id', queryId)
        .eq('provider', provider)
        .order('snapshot_date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        throw new Error(`Failed to get latest snapshot: ${error.message}`);
      }

      if (!data) {
        return { success: true, snapshot: undefined };
      }

      const snapshot: CitationSnapshot = {
        id: data.id,
        queryId: data.query_id,
        queryText: data.query_text,
        provider: data.provider,
        snapshotDate: data.snapshot_date,
        citations: data.citations as Citation[],
        citationCount: data.citation_count,
        citationsHash: data.citations_hash,
        createdAt: data.created_at,
      };

      return {
        success: true,
        snapshot,
      };
    } catch (error) {
      console.error('Get latest snapshot error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get snapshot',
      };
    }
  }

  /**
   * Get a specific snapshot by ID
   */
  async getSnapshotById(
    snapshotId: string
  ): Promise<{ success: boolean; snapshot?: CitationSnapshot; error?: string }> {
    try {
      const supabase = getServerSupabase();

      const { data, error } = await supabase
        .from('citation_snapshots')
        .select('*')
        .eq('id', snapshotId)
        .single();

      if (error) {
        throw new Error(`Failed to get snapshot: ${error.message}`);
      }

      const snapshot: CitationSnapshot = {
        id: data.id,
        queryId: data.query_id,
        queryText: data.query_text,
        provider: data.provider,
        snapshotDate: data.snapshot_date,
        citations: data.citations as Citation[],
        citationCount: data.citation_count,
        citationsHash: data.citations_hash,
        createdAt: data.created_at,
      };

      return {
        success: true,
        snapshot,
      };
    } catch (error) {
      console.error('Get snapshot error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get snapshot',
      };
    }
  }

  /**
   * Compare two snapshots and identify changes
   */
  async compareSnapshots(
    oldSnapshotId: string,
    newSnapshotId: string
  ): Promise<{ success: boolean; comparison?: CitationComparison; error?: string }> {
    try {
      // Fetch both snapshots
      const [oldResult, newResult] = await Promise.all([
        this.getSnapshotById(oldSnapshotId),
        this.getSnapshotById(newSnapshotId),
      ]);

      if (!oldResult.success || !oldResult.snapshot) {
        throw new Error('Failed to fetch old snapshot');
      }

      if (!newResult.success || !newResult.snapshot) {
        throw new Error('Failed to fetch new snapshot');
      }

      const oldSnapshot = oldResult.snapshot;
      const newSnapshot = newResult.snapshot;

      // Quick check: if hashes match, no changes
      if (oldSnapshot.citationsHash === newSnapshot.citationsHash) {
        return {
          success: true,
          comparison: {
            gained: [],
            lost: [],
            rankChanges: [],
            unchanged: newSnapshot.citations,
          },
        };
      }

      // Build maps for efficient lookup
      const oldMap = new Map<string, Citation>();
      const newMap = new Map<string, Citation>();

      oldSnapshot.citations.forEach((c) => oldMap.set(c.domain, c));
      newSnapshot.citations.forEach((c) => newMap.set(c.domain, c));

      // Identify gained citations (in new, not in old)
      const gained: Citation[] = [];
      newSnapshot.citations.forEach((citation) => {
        if (!oldMap.has(citation.domain)) {
          gained.push(citation);
        }
      });

      // Identify lost citations (in old, not in new)
      const lost: Citation[] = [];
      oldSnapshot.citations.forEach((citation) => {
        if (!newMap.has(citation.domain)) {
          lost.push(citation);
        }
      });

      // Identify rank changes (in both, but position changed)
      const rankChanges: RankChange[] = [];
      const unchanged: Citation[] = [];

      newSnapshot.citations.forEach((newCitation) => {
        const oldCitation = oldMap.get(newCitation.domain);

        if (oldCitation) {
          const oldPos = oldCitation.position || 0;
          const newPos = newCitation.position || 0;

          if (oldPos !== newPos) {
            rankChanges.push({
              domain: newCitation.domain,
              url: newCitation.url,
              oldPosition: oldPos,
              newPosition: newPos,
              change: oldPos - newPos, // Positive = moved up (lower number)
            });
          } else {
            unchanged.push(newCitation);
          }
        }
      });

      return {
        success: true,
        comparison: {
          gained,
          lost,
          rankChanges,
          unchanged,
        },
      };
    } catch (error) {
      console.error('Compare snapshots error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to compare snapshots',
      };
    }
  }

  /**
   * Compare latest snapshot with a new set of citations (without creating snapshot)
   */
  async compareWithLatest(params: {
    queryId: string;
    provider: LLMProvider;
    newCitations: Citation[];
  }): Promise<{ success: boolean; comparison?: CitationComparison; error?: string }> {
    try {
      const latestResult = await this.getLatestSnapshot(params.queryId, params.provider);

      if (!latestResult.success) {
        throw new Error('Failed to get latest snapshot');
      }

      // If no previous snapshot, all citations are "gained"
      if (!latestResult.snapshot) {
        const normalizedCitations = this.normalizeCitations(params.newCitations);
        return {
          success: true,
          comparison: {
            gained: normalizedCitations,
            lost: [],
            rankChanges: [],
            unchanged: [],
          },
        };
      }

      const oldSnapshot = latestResult.snapshot;
      const newCitations = this.normalizeCitations(params.newCitations);

      // Quick check: if hashes match, no changes
      const newHash = this.generateCitationsHash(newCitations);
      if (oldSnapshot.citationsHash === newHash) {
        return {
          success: true,
          comparison: {
            gained: [],
            lost: [],
            rankChanges: [],
            unchanged: newCitations,
          },
        };
      }

      // Build maps
      const oldMap = new Map<string, Citation>();
      const newMap = new Map<string, Citation>();

      oldSnapshot.citations.forEach((c) => oldMap.set(c.domain, c));
      newCitations.forEach((c) => newMap.set(c.domain, c));

      // Identify changes
      const gained: Citation[] = [];
      newCitations.forEach((citation) => {
        if (!oldMap.has(citation.domain)) {
          gained.push(citation);
        }
      });

      const lost: Citation[] = [];
      oldSnapshot.citations.forEach((citation) => {
        if (!newMap.has(citation.domain)) {
          lost.push(citation);
        }
      });

      const rankChanges: RankChange[] = [];
      const unchanged: Citation[] = [];

      newCitations.forEach((newCitation) => {
        const oldCitation = oldMap.get(newCitation.domain);

        if (oldCitation) {
          const oldPos = oldCitation.position || 0;
          const newPos = newCitation.position || 0;

          if (oldPos !== newPos) {
            rankChanges.push({
              domain: newCitation.domain,
              url: newCitation.url,
              oldPosition: oldPos,
              newPosition: newPos,
              change: oldPos - newPos,
            });
          } else {
            unchanged.push(newCitation);
          }
        }
      });

      return {
        success: true,
        comparison: {
          gained,
          lost,
          rankChanges,
          unchanged,
        },
      };
    } catch (error) {
      console.error('Compare with latest error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to compare with latest',
      };
    }
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Normalize citations (ensure position is set, sort by position)
   */
  private normalizeCitations(citations: Citation[]): Citation[] {
    return citations
      .map((citation, index) => ({
        ...citation,
        position: citation.position || index + 1,
      }))
      .sort((a, b) => (a.position || 0) - (b.position || 0));
  }

  /**
   * Generate MD5 hash of sorted domain list for quick comparison
   */
  private generateCitationsHash(citations: Citation[]): string {
    // Sort by position and extract domains
    const sortedDomains = citations
      .sort((a, b) => (a.position || 0) - (b.position || 0))
      .map((c) => `${c.domain}:${c.position || 0}`)
      .join('|');

    // Generate MD5 hash
    return createHash('md5').update(sortedDomains).digest('hex');
  }

  /**
   * Check if two snapshots are identical (by hash)
   */
  async areSnapshotsIdentical(snapshotId1: string, snapshotId2: string): Promise<boolean> {
    const [result1, result2] = await Promise.all([
      this.getSnapshotById(snapshotId1),
      this.getSnapshotById(snapshotId2),
    ]);

    if (!result1.success || !result1.snapshot || !result2.success || !result2.snapshot) {
      return false;
    }

    return result1.snapshot.citationsHash === result2.snapshot.citationsHash;
  }

  /**
   * Get all snapshots for a query
   */
  async getSnapshotsForQuery(params: {
    queryId: string;
    provider?: LLMProvider;
    limit?: number;
    offset?: number;
  }): Promise<{ success: boolean; snapshots?: CitationSnapshot[]; error?: string }> {
    try {
      const supabase = getServerSupabase();

      let query = supabase
        .from('citation_snapshots')
        .select('*')
        .eq('query_id', params.queryId)
        .order('snapshot_date', { ascending: false });

      if (params.provider) {
        query = query.eq('provider', params.provider);
      }

      if (params.limit) {
        query = query.limit(params.limit);
      }

      if (params.offset) {
        query = query.range(params.offset, params.offset + (params.limit || 10) - 1);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to get snapshots: ${error.message}`);
      }

      const snapshots: CitationSnapshot[] = (data || []).map((row) => ({
        id: row.id,
        queryId: row.query_id,
        queryText: row.query_text,
        provider: row.provider,
        snapshotDate: row.snapshot_date,
        citations: row.citations as Citation[],
        citationCount: row.citation_count,
        citationsHash: row.citations_hash,
        createdAt: row.created_at,
      }));

      return {
        success: true,
        snapshots,
      };
    } catch (error) {
      console.error('Get snapshots for query error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get snapshots',
      };
    }
  }
}
