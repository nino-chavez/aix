# Phase 14 Sprint 2: Competitive Intelligence

**Duration:** 5 days
**Sprint Goal:** Build competitive intelligence system for domain-level tracking, competitor analysis, and market share monitoring

---

## Overview

Sprint 2 extends the citation tracking system with competitive intelligence capabilities, enabling domain-level analysis, competitor monitoring, and market positioning insights.

### Key Features

1. **Domain Tracking** - Track citation performance by domain
2. **Competitor Analysis** - Identify and monitor competitors
3. **Market Share** - Calculate citation market share by domain
4. **Overlap Analysis** - Analyze citation overlap between domains
5. **Competitive Alerts** - Alert on competitor citation gains/losses
6. **Intelligence Dashboard** - Visual competitive positioning dashboard

---

## Sprint 2 Timeline

### Day 1: Competitor Database Schema
**Goal:** Create database tables for competitive intelligence
**Duration:** 1 day (~400 lines)

**Deliverables:**
- Migration: `20251009140000_create_competitive_intelligence.sql`
- Tables:
  - `domain_citations` - Domain-level citation tracking
  - `competitor_relationships` - Competitor mappings
  - `market_share_snapshots` - Market share over time
  - `citation_overlaps` - Citation overlap analysis
- Indexes and functions

**Tables:**

```sql
-- domain_citations: Track citations by domain over time
CREATE TABLE domain_citations (
  id UUID PRIMARY KEY,
  domain TEXT NOT NULL,
  query_id UUID REFERENCES llm_queries(id),
  provider TEXT,
  citation_date TIMESTAMP,
  position INTEGER,
  total_citations INTEGER, -- Total citations in result set
  market_share DECIMAL(5,2), -- Percentage of total citations

  -- Metadata
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- competitor_relationships: Define competitor mappings
CREATE TABLE competitor_relationships (
  id UUID PRIMARY KEY,
  primary_domain TEXT NOT NULL,
  competitor_domain TEXT NOT NULL,
  relationship_type TEXT, -- 'direct', 'indirect', 'monitored'

  -- Metrics
  overlap_score DECIMAL(5,2), -- Citation overlap percentage
  competitive_intensity DECIMAL(5,2), -- How often they compete

  -- Metadata
  notes TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- market_share_snapshots: Track market share over time
CREATE TABLE market_share_snapshots (
  id UUID PRIMARY KEY,
  query_id UUID REFERENCES llm_queries(id),
  provider TEXT,
  snapshot_date TIMESTAMP DEFAULT NOW(),

  -- Market share data (JSONB array of {domain, share, position_avg})
  market_shares JSONB NOT NULL,

  -- Summary metrics
  total_domains INTEGER,
  herfindahl_index DECIMAL(10,6), -- Market concentration
  top_3_share DECIMAL(5,2), -- Top 3 domains market share

  created_at TIMESTAMP DEFAULT NOW()
);

-- citation_overlaps: Citation overlap between domains
CREATE TABLE citation_overlaps (
  id UUID PRIMARY KEY,
  domain_a TEXT NOT NULL,
  domain_b TEXT NOT NULL,
  query_id UUID REFERENCES llm_queries(id),
  provider TEXT,

  -- Overlap metrics
  overlap_count INTEGER, -- Number of shared citations
  overlap_percentage DECIMAL(5,2), -- Percentage overlap

  -- Competitive positioning
  domain_a_unique INTEGER, -- Citations only A has
  domain_b_unique INTEGER, -- Citations only B has

  analyzed_at TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

### Day 2: Domain Tracking Service
**Goal:** Implement domain-level citation tracking
**Duration:** 1 day (~500 lines)

**Deliverables:**
- `lib/services/domain-tracking-service.ts`
- Domain citation tracking
- Market share calculation
- Historical domain performance

**Key Methods:**
```typescript
class DomainTrackingService {
  // Track citations for a domain
  async trackDomainCitations(params: {
    domain: string;
    queryId: string;
    provider: LLMProvider;
    position: number;
    totalCitations: number;
  }): Promise<Result>

  // Get domain performance over time
  async getDomainPerformance(params: {
    domain: string;
    queryId?: string;
    provider?: LLMProvider;
    startDate?: Date;
    endDate?: Date;
  }): Promise<DomainPerformance[]>

  // Calculate current market share
  async calculateMarketShare(params: {
    queryId: string;
    provider: LLMProvider;
    citations: Citation[];
  }): Promise<MarketShare[]>

  // Get top domains by citations
  async getTopDomains(params: {
    queryId?: string;
    provider?: LLMProvider;
    limit?: number;
  }): Promise<DomainRanking[]>
}
```

---

### Day 3: Competitor Analysis & Market Share
**Goal:** Implement competitor identification and market share analysis
**Duration:** 1 day (~600 lines)

**Deliverables:**
- `lib/services/competitor-analysis-service.ts`
- `lib/services/market-share-calculator.ts`
- Competitor relationship management
- Citation overlap analysis
- Market concentration metrics

**Competitor Analysis Service:**
```typescript
class CompetitorAnalysisService {
  // Identify competitors based on citation overlap
  async identifyCompetitors(params: {
    domain: string;
    queryId?: string;
    minOverlapPercentage?: number;
  }): Promise<Competitor[]>

  // Add/update competitor relationship
  async trackCompetitor(params: {
    primaryDomain: string;
    competitorDomain: string;
    relationshipType: 'direct' | 'indirect' | 'monitored';
  }): Promise<Result>

  // Analyze citation overlap between domains
  async analyzeCitationOverlap(params: {
    domainA: string;
    domainB: string;
    queryId: string;
    provider: LLMProvider;
  }): Promise<OverlapAnalysis>

  // Get competitive positioning
  async getCompetitivePositioning(params: {
    domain: string;
    competitors: string[];
    queryId: string;
  }): Promise<PositioningMatrix>
}
```

**Market Share Calculator:**
```typescript
class MarketShareCalculator {
  // Calculate market share snapshot
  async calculateSnapshot(params: {
    queryId: string;
    provider: LLMProvider;
    citations: Citation[];
  }): Promise<MarketShareSnapshot>

  // Calculate Herfindahl-Hirschman Index (market concentration)
  calculateHHI(marketShares: MarketShare[]): number

  // Get market share trends over time
  async getMarketShareTrends(params: {
    queryId: string;
    provider: LLMProvider;
    startDate: Date;
    endDate: Date;
  }): Promise<MarketShareTrend[]>

  // Identify market leaders
  async getMarketLeaders(params: {
    queryId?: string;
    provider?: LLMProvider;
    limit?: number;
  }): Promise<MarketLeader[]>
}
```

---

### Day 4: Competitive Alerts
**Goal:** Implement competitor monitoring and alerts
**Duration:** 1 day (~400 lines)

**Deliverables:**
- `lib/services/competitive-alert-service.ts`
- Competitor citation gain/loss alerts
- Market share shift alerts
- New competitor detection alerts

**Alert Types:**
1. **Competitor Gained Citation** - Alert when competitor appears in results
2. **Competitor Lost Citation** - Alert when competitor drops out
3. **Market Share Shift** - Alert on significant market share changes (>5%)
4. **New Competitor** - Alert when new domain enters top 10
5. **Position Change** - Alert when competitor passes you in rankings

**Service Structure:**
```typescript
class CompetitiveAlertService {
  // Check for competitive events
  async checkCompetitiveEvents(params: {
    queryId: string;
    provider: LLMProvider;
    currentCitations: Citation[];
  }): Promise<CompetitiveEvent[]>

  // Send competitive alert
  async sendCompetitiveAlert(params: {
    event: CompetitiveEvent;
    channels: ('email' | 'slack')[];
    webhookUrl?: string;
  }): Promise<AlertResult>

  // Get recent competitive events
  async getRecentEvents(params: {
    domain?: string;
    eventType?: CompetitiveEventType;
    limit?: number;
  }): Promise<CompetitiveEvent[]>
}
```

---

### Day 5: Competitive Intelligence Dashboard
**Goal:** Build visual competitive intelligence UI
**Duration:** 1 day (~600 lines)

**Deliverables:**
- `components/analytics/MarketShareChart.tsx`
- `components/analytics/CompetitorMatrix.tsx`
- `components/analytics/DomainPerformanceTable.tsx`
- `app/dashboard/analytics/competitive/page.tsx`

**MarketShareChart:**
- Pie chart of market share distribution
- Trend line over time
- Top domains highlighted
- HHI (Herfindahl-Hirschman Index) indicator

**CompetitorMatrix:**
- 2D positioning chart (market share vs. citation count)
- Bubble size = volatility
- Color = trend (gaining/losing)
- Quadrant analysis (leaders, challengers, followers, laggards)

**DomainPerformanceTable:**
- Domain rankings
- Citation count
- Market share percentage
- Trend indicators (↑↓→)
- Position change

**Dashboard Features:**
- Query selector
- Provider filter
- Time range selector
- Export to CSV
- Refresh data

---

## Database Schema Details

### Indexes

```sql
-- Domain citations indexes
CREATE INDEX idx_domain_citations_domain ON domain_citations(domain, citation_date DESC);
CREATE INDEX idx_domain_citations_query ON domain_citations(query_id, provider, citation_date DESC);

-- Competitor relationships indexes
CREATE INDEX idx_competitor_primary ON competitor_relationships(primary_domain);
CREATE INDEX idx_competitor_both ON competitor_relationships(primary_domain, competitor_domain);

-- Market share snapshots indexes
CREATE INDEX idx_market_share_query ON market_share_snapshots(query_id, provider, snapshot_date DESC);

-- Citation overlaps indexes
CREATE INDEX idx_overlaps_domains ON citation_overlaps(domain_a, domain_b);
CREATE INDEX idx_overlaps_query ON citation_overlaps(query_id, analyzed_at DESC);
```

### Helper Functions

```sql
-- Calculate Herfindahl-Hirschman Index
CREATE FUNCTION calculate_hhi(shares DECIMAL[])
RETURNS DECIMAL AS $$
  SELECT SUM(share * share)
  FROM UNNEST(shares) AS share;
$$ LANGUAGE SQL;

-- Get top N domains by citations
CREATE FUNCTION get_top_domains(p_query_id UUID, p_provider TEXT, p_limit INT)
RETURNS TABLE(domain TEXT, citation_count BIGINT, avg_position DECIMAL) AS $$
  SELECT domain, COUNT(*) as citation_count, AVG(position) as avg_position
  FROM domain_citations
  WHERE query_id = p_query_id AND provider = p_provider
  GROUP BY domain
  ORDER BY citation_count DESC, avg_position ASC
  LIMIT p_limit;
$$ LANGUAGE SQL;
```

---

## Server Actions API

**New Actions:** `app/actions/competitive-intelligence.ts`

1. `trackDomainCitation()` - Track single domain citation
2. `getDomainPerformance()` - Get domain performance metrics
3. `calculateMarketShare()` - Calculate market share snapshot
4. `getTopDomains()` - Get top domains by citations
5. `identifyCompetitors()` - Auto-identify competitors
6. `trackCompetitor()` - Manually add competitor
7. `getCompetitors()` - Get competitor list
8. `analyzeCitationOverlap()` - Analyze overlap between domains
9. `getMarketShareTrends()` - Get market share over time
10. `getCompetitiveEvents()` - Get recent competitive events
11. `sendCompetitiveAlert()` - Send competitive alert

---

## Metrics & Formulas

### Market Share Calculation
```
Market Share = (Domain Citations / Total Citations) × 100
```

### Herfindahl-Hirschman Index (HHI)
```
HHI = Σ(Market Share²)

Interpretation:
- HHI < 1500: Competitive market
- HHI 1500-2500: Moderate concentration
- HHI > 2500: Highly concentrated
```

### Citation Overlap Percentage
```
Overlap % = (Shared Citations / Total Unique Citations) × 100
```

### Competitive Intensity
```
Intensity = (Co-occurrences / Total Appearances) × 100
```

---

## Testing Strategy

### Unit Tests
- Domain tracking logic
- Market share calculations
- HHI calculation
- Overlap analysis

### Integration Tests
- Full competitive workflow
- Alert triggering
- Dashboard data loading

### Manual Testing
- Create domain citations
- Calculate market share
- Identify competitors
- Trigger competitive alerts
- View dashboard

---

## Success Metrics

- ✅ 4 database tables created
- ✅ 3 service classes implemented
- ✅ 11 server actions created
- ✅ 3 UI components built
- ✅ 1 dashboard page created
- ✅ Competitive alerts working

---

## Dependencies

**From Sprint 1:**
- Citation tracking tables
- Citation snapshot service
- Server actions infrastructure

**External:**
- Resend (email alerts)
- Slack webhooks (Slack alerts)
- Recharts or similar (charting library)

---

## Notes

- Market share is calculated per query + provider combination
- Competitor relationships can be manually defined or auto-discovered
- HHI provides market concentration metric (antitrust standard)
- Overlap analysis helps identify direct competitors
- Competitive alerts use same email/Slack infrastructure as citation alerts

---

**Sprint 2 Duration:** 5 days
**Estimated LOC:** ~2,500 lines
**Complexity:** Medium-High
