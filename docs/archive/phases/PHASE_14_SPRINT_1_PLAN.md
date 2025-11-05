# Phase 14 Sprint 1: Citation Attribution & Change Detection

**Duration:** 5 days
**Priority:** 🔴 High
**Status:** 🚧 In Progress

---

## Overview

Implement citation change tracking to help users understand *why* their citation performance changes over time. Track when domains enter/exit citations, detect ranking changes, and provide alerts for significant shifts.

---

## Goals

✅ Track citation snapshots over time
✅ Detect citation changes (gained, lost, rank changes)
✅ Calculate citation volatility scores
✅ Trigger alerts for significant changes
✅ Provide attribution analysis (what caused changes)

---

## User Stories

1. **As an SEO specialist**, I want to see when our domain loses citations, so I can investigate and respond quickly.

2. **As a content strategist**, I want to track citation trends over time, so I can measure the impact of content updates.

3. **As a marketing manager**, I want to understand what caused citation changes, so I can optimize our AEO strategy.

---

## Architecture

### Data Flow

```
Query Execution
    ↓
Extract Citations
    ↓
Create Citation Snapshot
    ↓
Compare with Previous Snapshot
    ↓
Detect Changes (gained/lost/rank)
    ↓
Calculate Volatility Score
    ↓
Trigger Alerts (if significant)
    ↓
Store Change Records
```

### Key Components

1. **Citation Snapshots** - Point-in-time citation records
2. **Change Detection** - Diff algorithm to identify changes
3. **Volatility Scoring** - Quantify citation stability
4. **Alert System** - Notify on significant changes
5. **Attribution Analysis** - Suggest potential causes

---

## Database Schema

### Table: citation_snapshots

```sql
CREATE TABLE citation_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Query reference
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL,

  -- Snapshot metadata
  snapshot_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  provider TEXT NOT NULL,

  -- Citations at this point in time
  citations JSONB NOT NULL, -- Array of citation objects
  citation_count INTEGER NOT NULL,

  -- Hash for quick comparison
  citations_hash TEXT NOT NULL, -- MD5 of sorted domain list

  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_provider CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity'))
);

-- Indexes
CREATE INDEX idx_citation_snapshots_query ON citation_snapshots(query_id, snapshot_date DESC);
CREATE INDEX idx_citation_snapshots_date ON citation_snapshots(snapshot_date DESC);
CREATE INDEX idx_citation_snapshots_hash ON citation_snapshots(citations_hash);

-- Index for finding latest snapshot per query
CREATE UNIQUE INDEX idx_citation_snapshots_latest
  ON citation_snapshots(query_id, provider, snapshot_date DESC);
```

### Table: citation_changes

```sql
CREATE TABLE citation_changes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Query reference
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL,
  provider TEXT NOT NULL,

  -- Change details
  change_type TEXT NOT NULL CHECK (change_type IN ('gained', 'lost', 'rank_up', 'rank_down', 'rank_stable')),
  domain TEXT NOT NULL,
  url TEXT,

  -- Position changes
  old_position INTEGER, -- NULL if newly gained
  new_position INTEGER, -- NULL if lost
  position_change INTEGER, -- Negative = moved down, positive = moved up

  -- Snapshots involved
  old_snapshot_id UUID REFERENCES citation_snapshots(id),
  new_snapshot_id UUID REFERENCES citation_snapshots(id),

  -- Change metadata
  detected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  severity TEXT CHECK (severity IN ('minor', 'moderate', 'significant', 'critical')),

  -- Attribution (potential causes)
  potential_causes JSONB, -- Array of possible explanations

  -- Alert status
  alert_sent BOOLEAN DEFAULT FALSE,
  alert_sent_at TIMESTAMP WITH TIME ZONE,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_citation_changes_query ON citation_changes(query_id, detected_at DESC);
CREATE INDEX idx_citation_changes_domain ON citation_changes(domain, detected_at DESC);
CREATE INDEX idx_citation_changes_type ON citation_changes(change_type, detected_at DESC);
CREATE INDEX idx_citation_changes_severity ON citation_changes(severity, alert_sent);
```

### Table: citation_volatility

```sql
CREATE TABLE citation_volatility (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Query reference
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL,
  provider TEXT NOT NULL,

  -- Volatility metrics
  period_start TIMESTAMP WITH TIME ZONE NOT NULL,
  period_end TIMESTAMP WITH TIME ZONE NOT NULL,

  volatility_score DECIMAL(5, 2) NOT NULL, -- 0-100 (0 = stable, 100 = highly volatile)
  change_frequency INTEGER NOT NULL, -- Number of changes in period
  unique_domains INTEGER NOT NULL, -- Number of unique domains cited
  avg_position_change DECIMAL(5, 2), -- Average position movement

  -- Stability classification
  stability TEXT CHECK (stability IN ('very_stable', 'stable', 'moderate', 'volatile', 'highly_volatile')),

  -- Metadata
  calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_citation_volatility_query ON citation_volatility(query_id, period_end DESC);
CREATE INDEX idx_citation_volatility_score ON citation_volatility(volatility_score DESC);
```

---

## Implementation Plan

### Day 1: Database Schema & Migration

**Tasks:**
1. Create migration file: `20251009130000_create_citation_tracking.sql`
2. Implement `citation_snapshots` table
3. Implement `citation_changes` table
4. Implement `citation_volatility` table
5. Add indexes and constraints
6. Test migration with `supabase db reset`

**Files:**
- `supabase/migrations/20251009130000_create_citation_tracking.sql`

**Success Criteria:**
- Migration runs without errors
- All tables created with proper indexes
- RLS policies in place (if needed)

---

### Day 2: Citation Snapshot Service

**Tasks:**
1. Create `lib/services/citation-snapshot-service.ts`
2. Implement `createSnapshot(queryId, citations)`
3. Implement `getLatestSnapshot(queryId, provider)`
4. Implement `compareSnapshots(oldSnapshotId, newSnapshotId)`
5. Implement citation hash generation (MD5)
6. Add unit tests

**Functions:**
```typescript
// lib/services/citation-snapshot-service.ts

export class CitationSnapshotService {
  // Create a new snapshot
  async createSnapshot(params: {
    queryId: string;
    queryText: string;
    provider: LLMProvider;
    citations: Citation[];
  }): Promise<{ snapshotId: string }>;

  // Get the most recent snapshot
  async getLatestSnapshot(
    queryId: string,
    provider: LLMProvider
  ): Promise<CitationSnapshot | null>;

  // Compare two snapshots
  async compareSnapshots(
    oldSnapshotId: string,
    newSnapshotId: string
  ): Promise<CitationComparison>;

  // Generate hash for quick comparison
  private generateCitationsHash(citations: Citation[]): string;
}

interface CitationComparison {
  gained: Citation[]; // New citations
  lost: Citation[]; // Removed citations
  rankChanges: Array<{
    domain: string;
    oldPosition: number;
    newPosition: number;
    change: number;
  }>;
  unchanged: Citation[];
}
```

**Files:**
- `lib/services/citation-snapshot-service.ts` (new, ~300 lines)

**Success Criteria:**
- Can create snapshots from citation data
- Hash generation works correctly
- Comparison detects all change types
- Unit tests pass

---

### Day 3: Change Detection & Recording

**Tasks:**
1. Create `lib/services/citation-change-detector.ts`
2. Implement `detectChanges(comparison)` logic
3. Implement `recordChanges(changes)` to database
4. Implement `calculateSeverity(change)` algorithm
5. Implement `suggestCauses(change)` attribution
6. Integrate with query execution flow

**Functions:**
```typescript
// lib/services/citation-change-detector.ts

export class CitationChangeDetector {
  // Detect all changes from a comparison
  async detectChanges(
    queryId: string,
    comparison: CitationComparison,
    oldSnapshotId: string,
    newSnapshotId: string
  ): Promise<CitationChange[]>;

  // Record changes to database
  async recordChanges(changes: CitationChange[]): Promise<void>;

  // Calculate severity (minor/moderate/significant/critical)
  private calculateSeverity(change: CitationChange): Severity;

  // Suggest potential causes
  private suggestCauses(change: CitationChange): string[];
}

interface CitationChange {
  queryId: string;
  queryText: string;
  provider: LLMProvider;
  changeType: 'gained' | 'lost' | 'rank_up' | 'rank_down' | 'rank_stable';
  domain: string;
  url?: string;
  oldPosition?: number;
  newPosition?: number;
  positionChange?: number;
  severity: 'minor' | 'moderate' | 'significant' | 'critical';
  potentialCauses: string[];
}
```

**Severity Algorithm:**
```typescript
function calculateSeverity(change: CitationChange): Severity {
  // Gained/Lost is always at least moderate
  if (change.changeType === 'gained' || change.changeType === 'lost') {
    // Top 3 position change is significant
    if (change.oldPosition <= 3 || change.newPosition <= 3) {
      return 'significant';
    }
    return 'moderate';
  }

  // Rank changes
  const positionChange = Math.abs(change.positionChange || 0);

  if (positionChange >= 5) return 'significant';
  if (positionChange >= 3) return 'moderate';
  return 'minor';
}
```

**Attribution Suggestions:**
```typescript
function suggestCauses(change: CitationChange): string[] {
  const causes: string[] = [];

  if (change.changeType === 'lost') {
    causes.push('Content removed or significantly changed');
    causes.push('Competitor published better content');
    causes.push('Domain authority decreased');
    causes.push('Technical SEO issues (404, slow load)');
  }

  if (change.changeType === 'gained') {
    causes.push('New content published');
    causes.push('Existing content updated/improved');
    causes.push('Domain authority increased');
    causes.push('Competitor content removed');
  }

  if (change.changeType === 'rank_down') {
    causes.push('Competitor content improved');
    causes.push('Content became outdated');
    causes.push('Query intent shifted');
  }

  if (change.changeType === 'rank_up') {
    causes.push('Content quality improvements');
    causes.push('Competitor lost citations');
    causes.push('Increased relevance to query');
  }

  return causes;
}
```

**Files:**
- `lib/services/citation-change-detector.ts` (new, ~400 lines)

**Success Criteria:**
- Detects gained, lost, and rank changes correctly
- Severity calculation makes sense
- Cause suggestions are helpful
- Changes recorded to database

---

### Day 4: Volatility Scoring & Server Actions

**Tasks:**
1. Create `lib/services/citation-volatility-calculator.ts`
2. Implement `calculateVolatility(queryId, period)` algorithm
3. Create server actions in `app/actions/citation-tracking.ts`
4. Implement `getChangesForQuery(queryId, dateRange)`
5. Implement `getVolatilityReport(queryId)`
6. Implement `getChangesSummary(dateRange)` for dashboard
7. Add integration hooks to query execution

**Volatility Calculation:**
```typescript
interface VolatilityMetrics {
  changeFrequency: number; // Number of changes
  uniqueDomains: number; // Unique domains seen
  avgPositionChange: number; // Average position movement
  gainedCount: number;
  lostCount: number;
  volatilityScore: number; // 0-100
  stability: 'very_stable' | 'stable' | 'moderate' | 'volatile' | 'highly_volatile';
}

function calculateVolatilityScore(metrics: {
  changeFrequency: number;
  uniqueDomains: number;
  avgPositionChange: number;
  period_days: number;
}): number {
  // Normalize change frequency (changes per day)
  const changesPerDay = metrics.changeFrequency / metrics.period_days;
  const changeScore = Math.min(changesPerDay * 20, 40); // Max 40 points

  // Domain churn (higher unique domains = more volatility)
  const domainChurnScore = Math.min(metrics.uniqueDomains * 2, 30); // Max 30 points

  // Position volatility
  const positionScore = Math.min(metrics.avgPositionChange * 10, 30); // Max 30 points

  const totalScore = changeScore + domainChurnScore + positionScore;

  return Math.min(totalScore, 100);
}

function classifyStability(score: number): Stability {
  if (score < 20) return 'very_stable';
  if (score < 40) return 'stable';
  if (score < 60) return 'moderate';
  if (score < 80) return 'volatile';
  return 'highly_volatile';
}
```

**Server Actions:**
```typescript
// app/actions/citation-tracking.ts

export async function getChangesForQuery(params: {
  queryId: string;
  startDate: Date;
  endDate: Date;
  changeTypes?: ChangeType[];
}): Promise<{
  success: boolean;
  changes?: CitationChange[];
  error?: string;
}>;

export async function getVolatilityReport(params: {
  queryId: string;
  periodDays: number;
}): Promise<{
  success: boolean;
  volatility?: VolatilityMetrics;
  error?: string;
}>;

export async function getChangesSummary(params: {
  startDate: Date;
  endDate: Date;
  groupBy?: 'query' | 'domain' | 'day';
}): Promise<{
  success: boolean;
  summary?: ChangesSummary;
  error?: string;
}>;

export async function triggerSnapshotComparison(
  queryId: string
): Promise<{
  success: boolean;
  changesDetected?: number;
  error?: string;
}>;
```

**Integration with Query Execution:**
```typescript
// In app/actions/queries.ts - after saving results

// Create citation snapshot
const snapshotService = new CitationSnapshotService();
await snapshotService.createSnapshot({
  queryId,
  queryText: request.queryText,
  provider,
  citations: result.citations.get(provider) || [],
});

// Detect changes (non-blocking)
triggerSnapshotComparison(queryId).catch(err => {
  console.error('Failed to detect citation changes:', err);
});
```

**Files:**
- `lib/services/citation-volatility-calculator.ts` (new, ~200 lines)
- `app/actions/citation-tracking.ts` (new, ~400 lines)
- `app/actions/queries.ts` (modified)

**Success Criteria:**
- Volatility score makes sense (0-100)
- Server actions return correct data
- Integration with query execution works
- Changes detected after each query

---

### Day 5: Change Alerts & Dashboard Integration

**Tasks:**
1. Create alert service for citation changes
2. Implement `CitationChangeAlertService` class
3. Add email/Slack templates for change alerts
4. Create UI component: `CitationChangesTimeline`
5. Create UI component: `CitationVolatilityChart`
6. Integrate into existing analytics dashboard
7. Add "Changes" tab to query detail view
8. Test end-to-end flow

**Alert Service:**
```typescript
// lib/services/citation-change-alert-service.ts

export class CitationChangeAlertService {
  async sendChangeAlert(change: CitationChange): Promise<{
    success: boolean;
    channelsSent: string[];
    errors: Record<string, string>;
  }>;

  private formatEmailContent(change: CitationChange): {
    subject: string;
    html: string;
  };

  private formatSlackMessage(change: CitationChange): SlackMessage;

  private shouldSendAlert(change: CitationChange): boolean;
}
```

**Alert Criteria:**
```typescript
function shouldSendAlert(change: CitationChange): boolean {
  // Always alert on significant and critical changes
  if (change.severity === 'significant' || change.severity === 'critical') {
    return true;
  }

  // Alert on moderate changes for top 10 queries (by execution count)
  if (change.severity === 'moderate') {
    const isTopQuery = await checkIfTopQuery(change.queryId);
    return isTopQuery;
  }

  // Don't alert on minor changes
  return false;
}
```

**UI Components:**
```tsx
// components/admin/citations/CitationChangesTimeline.tsx

interface CitationChangesTimelineProps {
  queryId: string;
  startDate: Date;
  endDate: Date;
}

export function CitationChangesTimeline({ queryId, startDate, endDate }: Props) {
  // Fetch changes
  const { changes, isLoading } = useChanges(queryId, startDate, endDate);

  return (
    <div className="space-y-4">
      {changes.map(change => (
        <div key={change.id} className="change-card">
          {/* Change icon based on type */}
          {/* Domain and change details */}
          {/* Potential causes */}
          {/* Timestamp */}
        </div>
      ))}
    </div>
  );
}
```

```tsx
// components/admin/citations/CitationVolatilityChart.tsx

interface CitationVolatilityChartProps {
  queryId: string;
  periodDays: number;
}

export function CitationVolatilityChart({ queryId, periodDays }: Props) {
  // Fetch volatility data
  const { volatility, isLoading } = useVolatility(queryId, periodDays);

  return (
    <div className="chart-container">
      {/* Volatility score gauge (0-100) */}
      {/* Stability classification */}
      {/* Breakdown: change frequency, domain churn, position changes */}
      {/* Trend over time */}
    </div>
  );
}
```

**Dashboard Integration:**
- Add "Changes" tab to query detail page
- Show recent changes in analytics dashboard
- Add volatility indicators to query list
- Create dedicated "Citation Changes" page

**Files:**
- `lib/services/citation-change-alert-service.ts` (new, ~300 lines)
- `components/admin/citations/CitationChangesTimeline.tsx` (new, ~200 lines)
- `components/admin/citations/CitationVolatilityChart.tsx` (new, ~150 lines)
- `app/dashboard/admin/citations/changes/page.tsx` (new, ~150 lines)

**Success Criteria:**
- Alerts sent for significant changes
- Timeline shows all changes chronologically
- Volatility chart displays correctly
- Dashboard integration seamless

---

## Testing Strategy

### Unit Tests

**Citation Snapshot Service:**
- Hash generation consistency
- Snapshot creation
- Snapshot comparison logic
- Edge cases (empty citations, duplicates)

**Change Detector:**
- Gained citations detection
- Lost citations detection
- Rank change detection
- Severity calculation
- Cause suggestion logic

**Volatility Calculator:**
- Score calculation
- Stability classification
- Edge cases (no changes, high volatility)

### Integration Tests

- End-to-end: Execute query → Create snapshot → Detect changes
- Alert triggering for significant changes
- Dashboard displays changes correctly

### Manual Testing

1. Execute same query multiple times
2. Verify snapshots created
3. Manually modify citation data
4. Verify changes detected
5. Check alerts sent
6. Verify UI displays correctly

---

## Success Criteria

### Functional Requirements

✅ Citation snapshots created after every query execution
✅ Changes detected when comparing snapshots
✅ Severity correctly classified (minor/moderate/significant/critical)
✅ Volatility scores calculated accurately
✅ Alerts sent for significant changes
✅ UI displays change timeline clearly
✅ Potential causes suggested for changes

### Performance Requirements

✅ Snapshot creation: < 500ms
✅ Change detection: < 1s
✅ Volatility calculation: < 2s
✅ Dashboard load: < 2s with 100 changes

### User Experience

✅ Changes visible within 5 seconds of query execution
✅ Clear explanation of what changed
✅ Helpful suggestions for why changes occurred
✅ Easy to navigate change history

---

## Risks & Mitigations

### Risk 1: High Volume of Changes

**Risk:** Many queries × frequent executions = thousands of changes

**Mitigation:**
- Index heavily on query_id and date
- Implement pagination for UI
- Aggregate changes for dashboard (don't show all)
- Archive old changes after 90 days

### Risk 2: False Positives

**Risk:** Citation order naturally varies, causing noise

**Mitigation:**
- Only track significant position changes (≥3 positions)
- Implement debouncing (wait 24h before alerting)
- Allow users to configure alert thresholds
- Track "stable" citations separately

### Risk 3: Attribution Accuracy

**Risk:** Suggested causes may be incorrect

**Mitigation:**
- Clearly label as "potential causes" not "reasons"
- Provide multiple possibilities
- Link to documentation on how to investigate
- Allow users to add their own notes

---

## Documentation

### User-Facing

- **CITATION_TRACKING_GUIDE.md** - How to use citation tracking
- **UNDERSTANDING_VOLATILITY.md** - What volatility scores mean
- **ATTRIBUTION_GUIDE.md** - How to investigate changes

### Developer-Facing

- **CITATION_TRACKING_API.md** - Server action reference
- **CHANGE_DETECTION_ALGORITHM.md** - Technical details
- **VOLATILITY_CALCULATION.md** - Score calculation formula

---

## Next Sprint Preview

**Sprint 2: Competitive Intelligence Dashboard** (6 days)

After citation tracking is in place, we'll build:
- Competitor domain watchlist
- Share of voice calculations
- Citation gap analysis
- Competitive trends over time

---

## Timeline

**Day 1:** Database Schema & Migration
**Day 2:** Citation Snapshot Service
**Day 3:** Change Detection & Recording
**Day 4:** Volatility Scoring & Server Actions
**Day 5:** Change Alerts & Dashboard Integration

**Total:** 5 days

---

**Status:** 🚧 Ready to Start
**Start Date:** October 9, 2025
**Expected Completion:** October 13, 2025
