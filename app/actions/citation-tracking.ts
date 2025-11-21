/**
 * Citation Tracking Server Actions
 * Public API for citation snapshot, change detection, and volatility tracking
 */

'use server';

import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { CitationSnapshotService } from '@/lib/services/citation-snapshot-service';
import { CitationChangeDetector } from '@/lib/services/citation-change-detector';
import { CitationVolatilityCalculator } from '@/lib/services/citation-volatility-calculator';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import type {
  Citation,
  CitationSnapshot,
  CitationComparison,
} from '@/lib/services/citation-snapshot-service';
import type {
  CitationChange,
  ChangeType,
  Severity,
} from '@/lib/services/citation-change-detector';
import type {
  VolatilityMetrics,
  VolatilityRecord,
  Stability,
} from '@/lib/services/citation-volatility-calculator';

// ============================================================================
// Types
// ============================================================================

export type {
  Citation,
  CitationSnapshot,
  CitationComparison,
  CitationChange,
  ChangeType,
  Severity,
  VolatilityMetrics,
  VolatilityRecord,
  Stability,
};

// ============================================================================
// Citation Snapshot Actions
// ============================================================================

/**
 * Create a citation snapshot
 */
export async function createCitationSnapshot(params: {
  queryId: string;
  queryText: string;
  provider: LLMProvider;
  citations: Citation[];
}): Promise<{ success: boolean; snapshotId?: string; error?: string }> {
  try {
    await getUserOrgContext();
    const service = new CitationSnapshotService();
    return await service.createSnapshot(params);
  } catch (error) {
    console.error('Create citation snapshot error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to create citation snapshot',
    };
  }
}

/**
 * Get the latest snapshot for a query and provider
 */
export async function getLatestCitationSnapshot(
  queryId: string,
  provider: LLMProvider
): Promise<{ success: boolean; snapshot?: CitationSnapshot; error?: string }> {
  try {
    await getUserOrgContext();
    const service = new CitationSnapshotService();
    return await service.getLatestSnapshot(queryId, provider);
  } catch (error) {
    console.error('Get latest citation snapshot error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to get latest citation snapshot',
    };
  }
}

/**
 * Get a specific snapshot by ID
 */
export async function getCitationSnapshotById(
  snapshotId: string
): Promise<{ success: boolean; snapshot?: CitationSnapshot; error?: string }> {
  try {
    await getUserOrgContext();
    const service = new CitationSnapshotService();
    return await service.getSnapshotById(snapshotId);
  } catch (error) {
    console.error('Get citation snapshot error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to get citation snapshot',
    };
  }
}

/**
 * Get all snapshots for a query
 */
export async function getCitationSnapshots(params: {
  queryId: string;
  provider?: LLMProvider;
  limit?: number;
  offset?: number;
}): Promise<{
  success: boolean;
  snapshots?: CitationSnapshot[];
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const service = new CitationSnapshotService();
    return await service.getSnapshotsForQuery(params);
  } catch (error) {
    console.error('Get citation snapshots error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to get citation snapshots',
    };
  }
}

/**
 * Compare two snapshots
 */
export async function compareCitationSnapshots(
  oldSnapshotId: string,
  newSnapshotId: string
): Promise<{
  success: boolean;
  comparison?: CitationComparison;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const service = new CitationSnapshotService();
    return await service.compareSnapshots(oldSnapshotId, newSnapshotId);
  } catch (error) {
    console.error('Compare citation snapshots error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to compare citation snapshots',
    };
  }
}

/**
 * Compare new citations with latest snapshot (without creating snapshot)
 */
export async function compareWithLatestSnapshot(params: {
  queryId: string;
  provider: LLMProvider;
  newCitations: Citation[];
}): Promise<{
  success: boolean;
  comparison?: CitationComparison;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const service = new CitationSnapshotService();
    return await service.compareWithLatest(params);
  } catch (error) {
    console.error('Compare with latest snapshot error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to compare with latest snapshot',
    };
  }
}

// ============================================================================
// Citation Change Detection Actions
// ============================================================================

/**
 * Detect and record changes from a comparison
 */
export async function detectAndRecordCitationChanges(params: {
  queryId: string;
  queryText: string;
  provider: LLMProvider;
  comparison: CitationComparison;
  oldSnapshotId?: string;
  newSnapshotId?: string;
}): Promise<{
  success: boolean;
  changesRecorded?: number;
  changeIds?: string[];
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const detector = new CitationChangeDetector();
    return await detector.detectAndRecordChanges(params);
  } catch (error) {
    console.error('Detect and record citation changes error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to detect and record citation changes',
    };
  }
}

/**
 * Get changes for a query
 */
export async function getCitationChanges(params: {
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
    await getUserOrgContext();
    const detector = new CitationChangeDetector();
    // Convert providers array to single provider for backward compatibility if needed
    const effectiveProviders = params.providers || (params.provider ? [params.provider] : undefined);
    return await detector.getChangesForQuery({
      ...params,
      providers: effectiveProviders,
    });
  } catch (error) {
    console.error('Get citation changes error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to get citation changes',
    };
  }
}

/**
 * Get recent significant changes across all queries
 */
export async function getRecentSignificantChanges(params: {
  severity?: Severity[];
  limit?: number;
  provider?: LLMProvider;
}): Promise<{
  success: boolean;
  changes?: CitationChange[];
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const detector = new CitationChangeDetector();
    return await detector.getRecentSignificantChanges(params);
  } catch (error) {
    console.error('Get recent significant changes error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to get recent significant changes',
    };
  }
}

// ============================================================================
// Volatility Tracking Actions
// ============================================================================

/**
 * Calculate volatility metrics for a query over a time period
 */
export async function calculateCitationVolatility(params: {
  queryId: string;
  queryText: string;
  provider: LLMProvider;
  periodStart: Date;
  periodEnd: Date;
}): Promise<{
  success: boolean;
  metrics?: VolatilityMetrics;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const calculator = new CitationVolatilityCalculator();
    return await calculator.calculateVolatility(params);
  } catch (error) {
    console.error('Calculate citation volatility error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to calculate citation volatility',
    };
  }
}

/**
 * Calculate and record volatility metrics
 */
export async function calculateAndRecordVolatility(params: {
  queryId: string;
  queryText: string;
  provider: LLMProvider;
  periodStart: Date;
  periodEnd: Date;
}): Promise<{
  success: boolean;
  metrics?: VolatilityMetrics;
  recordId?: string;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const calculator = new CitationVolatilityCalculator();
    return await calculator.calculateAndRecordVolatility(params);
  } catch (error) {
    console.error('Calculate and record volatility error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to calculate and record volatility',
    };
  }
}

/**
 * Get latest volatility record for a query
 */
export async function getLatestVolatility(
  queryId: string,
  provider: LLMProvider
): Promise<{
  success: boolean;
  volatility?: VolatilityRecord;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const calculator = new CitationVolatilityCalculator();
    return await calculator.getLatestVolatility(queryId, provider);
  } catch (error) {
    console.error('Get latest volatility error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to get latest volatility',
    };
  }
}

/**
 * Get volatility history for a query
 */
export async function getVolatilityHistory(params: {
  queryId: string;
  provider?: LLMProvider;
  limit?: number;
  offset?: number;
}): Promise<{
  success: boolean;
  history?: VolatilityRecord[];
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const calculator = new CitationVolatilityCalculator();
    return await calculator.getVolatilityHistory(params);
  } catch (error) {
    console.error('Get volatility history error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to get volatility history',
    };
  }
}

/**
 * Get queries with highest volatility
 */
export async function getMostVolatileQueries(params: {
  provider?: LLMProvider;
  limit?: number;
  minScore?: number;
}): Promise<{
  success: boolean;
  queries?: VolatilityRecord[];
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const calculator = new CitationVolatilityCalculator();
    return await calculator.getMostVolatileQueries(params);
  } catch (error) {
    console.error('Get most volatile queries error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to get most volatile queries',
    };
  }
}

// ============================================================================
// Integrated Workflow Actions
// ============================================================================

/**
 * Track citation changes (create snapshot, compare, detect changes)
 * This is the main workflow for tracking changes after query execution
 */
export async function trackCitationChanges(params: {
  queryId: string;
  queryText: string;
  provider: LLMProvider;
  citations: Citation[];
}): Promise<{
  success: boolean;
  snapshotId?: string;
  changesDetected?: number;
  changeIds?: string[];
  comparison?: CitationComparison;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const snapshotService = new CitationSnapshotService();
    const changeDetector = new CitationChangeDetector();

    // Step 1: Create new snapshot
    const snapshotResult = await snapshotService.createSnapshot(params);

    if (!snapshotResult.success || !snapshotResult.snapshotId) {
      return {
        success: false,
        error: snapshotResult.error || 'Failed to create snapshot',
      };
    }

    // Step 2: Get latest previous snapshot
    const latestResult = await snapshotService.getLatestSnapshot(
      params.queryId,
      params.provider
    );

    // If no previous snapshot, return success with no changes
    if (!latestResult.success || !latestResult.snapshot) {
      return {
        success: true,
        snapshotId: snapshotResult.snapshotId,
        changesDetected: 0,
        changeIds: [],
      };
    }

    // Step 3: Compare snapshots
    const compareResult = await snapshotService.compareSnapshots(
      latestResult.snapshot.id,
      snapshotResult.snapshotId
    );

    if (!compareResult.success || !compareResult.comparison) {
      return {
        success: false,
        error: compareResult.error || 'Failed to compare snapshots',
      };
    }

    // Step 4: Detect and record changes
    const changesResult = await changeDetector.detectAndRecordChanges({
      queryId: params.queryId,
      queryText: params.queryText,
      provider: params.provider,
      comparison: compareResult.comparison,
      oldSnapshotId: latestResult.snapshot.id,
      newSnapshotId: snapshotResult.snapshotId,
    });

    if (!changesResult.success) {
      return {
        success: false,
        error: changesResult.error || 'Failed to record changes',
      };
    }

    return {
      success: true,
      snapshotId: snapshotResult.snapshotId,
      changesDetected: changesResult.changesRecorded || 0,
      changeIds: changesResult.changeIds || [],
      comparison: compareResult.comparison,
    };
  } catch (error) {
    console.error('Track citation changes error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to track citation changes',
    };
  }
}

/**
 * Calculate volatility for the last N days
 */
export async function calculateRecentVolatility(params: {
  queryId: string;
  queryText: string;
  provider: LLMProvider;
  days?: number; // Default 30 days
}): Promise<{
  success: boolean;
  metrics?: VolatilityMetrics;
  recordId?: string;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const days = params.days || 30;
    const periodEnd = new Date();
    const periodStart = new Date(periodEnd.getTime() - days * 24 * 60 * 60 * 1000);

    const calculator = new CitationVolatilityCalculator();
    return await calculator.calculateAndRecordVolatility({
      queryId: params.queryId,
      queryText: params.queryText,
      provider: params.provider,
      periodStart,
      periodEnd,
    });
  } catch (error) {
    console.error('Calculate recent volatility error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to calculate recent volatility',
    };
  }
}
