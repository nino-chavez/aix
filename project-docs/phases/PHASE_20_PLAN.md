# Phase 20: Brand Intelligence & Narrative Analysis - Implementation Plan

**Status**: 📋 Planned
**Priority**: 🔴 HIGH
**Estimated Effort**: 15-18 days
**Dependencies**: Phase 19 (Auth & Organizations)

---

## Executive Summary

Phase 20 implements advanced brand intelligence features that competitors (Peec.ai, Profound.ai) have but we're missing. This closes the competitive gap by tracking brand mentions (not just citations), analyzing narratives, and estimating search volume.

**Core Gap**: We currently only track URL citations. We don't track:
- Brand mentions without citations
- What AI is saying about brands
- Sentiment and narrative trends
- Search volume/popularity of queries

**Solution**: Implement NLP-powered brand mention tracking, narrative extraction, and search volume estimation using Claude as the analysis engine.

---

## Goals

1. ✅ Track brand mentions in LLM responses (cited or not)
2. ✅ Analyze sentiment and context of mentions
3. ✅ Extract and track narratives/themes
4. ✅ Estimate search volume for queries
5. ✅ Build brand intelligence dashboard

---

## Sprint Breakdown

### Sprint 1: Brand Mention Tracking (4-5 days)

#### Sprint 1.1: Database Schema
**Tasks**:
- [ ] Create `brand_mentions` table
- [ ] Create `brand_definitions` table (watchlist)
- [ ] Create database functions for mention aggregation
- [ ] Add indexes for performance

**Migration**:
```sql
-- File: supabase/migrations/20251011000000_create_brand_mentions.sql

-- Brand definitions (watchlist)
CREATE TABLE brand_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL,
  aliases TEXT[] DEFAULT '{}', -- ["Your Company", "YourCo", "yourcompany.com"]
  is_your_brand BOOLEAN DEFAULT false,
  is_competitor BOOLEAN DEFAULT false,
  category TEXT, -- "direct_competitor", "adjacent", "industry_leader"
  domain TEXT, -- Associated domain
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(org_id, brand_name)
);

CREATE INDEX idx_brand_definitions_org ON brand_definitions(org_id);
CREATE INDEX idx_brand_definitions_your_brand ON brand_definitions(org_id, is_your_brand);

-- Brand mentions extracted from responses
CREATE TABLE brand_mentions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  response_id UUID NOT NULL REFERENCES llm_responses(id) ON DELETE CASCADE,
  brand_id UUID REFERENCES brand_definitions(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL,

  -- Mention details
  mention_type TEXT CHECK (mention_type IN ('explicit', 'implicit', 'competitor_context')) NOT NULL,
  position_in_response INTEGER NOT NULL, -- Character position
  context_snippet TEXT NOT NULL, -- Surrounding text (150 chars before/after)

  -- Analysis
  sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'negative', 'mixed')) NOT NULL,
  sentiment_score DECIMAL(4, 3) CHECK (sentiment_score >= -1 AND sentiment_score <= 1), -- -1 to 1
  confidence_score DECIMAL(4, 3) CHECK (confidence_score >= 0 AND confidence_score <= 1), -- 0 to 1

  -- Citation relationship
  was_cited BOOLEAN DEFAULT false, -- true if brand also appears in citations
  citation_id UUID REFERENCES citations(id) ON DELETE SET NULL,

  -- Metadata
  extracted_at TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_brand_mentions_org ON brand_mentions(org_id);
CREATE INDEX idx_brand_mentions_response ON brand_mentions(response_id);
CREATE INDEX idx_brand_mentions_brand ON brand_mentions(brand_id);
CREATE INDEX idx_brand_mentions_sentiment ON brand_mentions(org_id, sentiment);
CREATE INDEX idx_brand_mentions_your_brand ON brand_mentions(org_id)
  WHERE EXISTS (
    SELECT 1 FROM brand_definitions bd
    WHERE bd.id = brand_mentions.brand_id AND bd.is_your_brand = true
  );

-- Enable RLS
ALTER TABLE brand_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE brand_mentions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "org_brand_definitions_policy"
  ON brand_definitions FOR ALL
  USING (org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid()));

CREATE POLICY "org_brand_mentions_policy"
  ON brand_mentions FOR ALL
  USING (org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid()));

-- Helper function: Get brand visibility score
CREATE OR REPLACE FUNCTION get_brand_visibility_score(
  p_org_id UUID,
  p_brand_id UUID,
  p_days INTEGER DEFAULT 30
)
RETURNS DECIMAL AS $$
DECLARE
  total_responses INTEGER;
  responses_with_mention INTEGER;
  mention_count INTEGER;
  avg_sentiment DECIMAL;
  citation_rate DECIMAL;
  visibility_score DECIMAL;
BEGIN
  -- Count total responses in period
  SELECT COUNT(DISTINCT lr.id) INTO total_responses
  FROM llm_responses lr
  JOIN llm_queries lq ON lq.id = lr.query_id
  WHERE lq.org_id = p_org_id
    AND lr.created_at >= NOW() - (p_days || ' days')::INTERVAL;

  IF total_responses = 0 THEN
    RETURN 0;
  END IF;

  -- Count responses with mention
  SELECT
    COUNT(DISTINCT bm.response_id),
    COUNT(*),
    AVG(bm.sentiment_score),
    AVG(CASE WHEN bm.was_cited THEN 1 ELSE 0 END)
  INTO
    responses_with_mention,
    mention_count,
    avg_sentiment,
    citation_rate
  FROM brand_mentions bm
  WHERE bm.org_id = p_org_id
    AND bm.brand_id = p_brand_id
    AND bm.created_at >= NOW() - (p_days || ' days')::INTERVAL;

  -- Calculate visibility score (0-100)
  -- Formula: (mention_frequency × 40) + (sentiment × 30) + (citation_rate × 30)
  visibility_score :=
    (responses_with_mention::DECIMAL / total_responses * 40) +
    ((avg_sentiment + 1) / 2 * 30) + -- Normalize -1 to 1 → 0 to 1
    (citation_rate * 30);

  RETURN ROUND(visibility_score, 2);
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION get_brand_visibility_score IS
  'Calculates brand visibility score (0-100) based on mention frequency, sentiment, and citation rate';
```

---

#### Sprint 1.2: Brand Mention Extraction Service
**Tasks**:
- [ ] Create `BrandMentionService`
- [ ] Implement Claude-based mention extraction
- [ ] Implement sentiment analysis
- [ ] Batch processing for existing responses
- [ ] Real-time extraction for new responses

**Service**:
```typescript
// lib/services/brand-mention-service.ts

interface BrandMention {
  brand_name: string;
  mention_type: 'explicit' | 'implicit' | 'competitor_context';
  position: number;
  context_snippet: string;
  sentiment: 'positive' | 'neutral' | 'negative' | 'mixed';
  sentiment_score: number; // -1 to 1
  confidence: number; // 0 to 1
}

export class BrandMentionService {
  constructor(
    private supabase: SupabaseClient,
    private anthropic: Anthropic
  ) {}

  /**
   * Extract brand mentions from LLM response
   */
  async extractMentions(
    responseId: string,
    responseText: string,
    orgId: string
  ): Promise<void> {
    // 1. Get brand watchlist for org
    const brands = await this.getBrandWatchlist(orgId);

    if (brands.length === 0) {
      return; // No brands to track
    }

    // 2. Use Claude to extract mentions
    const mentions = await this.analyzeBrandMentions(responseText, brands);

    // 3. Save mentions to database
    await this.saveMentions(responseId, orgId, mentions);
  }

  /**
   * Use Claude to extract and analyze brand mentions
   */
  private async analyzeBrandMentions(
    responseText: string,
    brands: BrandDefinition[]
  ): Promise<BrandMention[]> {
    const brandList = brands.map(b => ({
      name: b.brand_name,
      aliases: b.aliases,
    }));

    const prompt = `
You are analyzing an AI-generated response for brand mentions.

**Task**: Identify all mentions of the following brands in the text, including:
1. Explicit mentions (brand name stated directly)
2. Implicit mentions (referred to indirectly, e.g., "their platform", "this company")
3. Competitor context mentions (mentioned alongside competitors)

**Brands to track**:
${JSON.stringify(brandList, null, 2)}

**For each mention, extract**:
- brand_name: Which brand was mentioned
- mention_type: "explicit", "implicit", or "competitor_context"
- position: Character position in text where mention starts
- context_snippet: 150 characters before and after the mention
- sentiment: "positive", "neutral", "negative", or "mixed"
- sentiment_score: -1 (very negative) to 1 (very positive)
- confidence: 0 to 1 (how confident are you this is a real mention?)

**Text to analyze**:
${responseText}

Return a JSON array of mentions. If no mentions found, return empty array.
`;

    const response = await this.anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 4096,
      messages: [{
        role: 'user',
        content: prompt,
      }],
    });

    // Parse Claude's response
    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Expected text response from Claude');
    }

    // Extract JSON from response (Claude may wrap in markdown code block)
    const jsonMatch = content.text.match(/```json\n([\s\S]*?)\n```/) ||
                     content.text.match(/\[[\s\S]*\]/);

    if (!jsonMatch) {
      return [];
    }

    const mentions: BrandMention[] = JSON.parse(jsonMatch[1] || jsonMatch[0]);
    return mentions;
  }

  /**
   * Save extracted mentions to database
   */
  private async saveMentions(
    responseId: string,
    orgId: string,
    mentions: BrandMention[]
  ): Promise<void> {
    // Check if response has citations
    const { data: citations } = await this.supabase
      .from('citations')
      .select('domain')
      .eq('response_id', responseId);

    const citedDomains = new Set(citations?.map(c => c.domain) || []);

    // Get brand IDs
    const { data: brandDefs } = await this.supabase
      .from('brand_definitions')
      .select('id, brand_name, domain')
      .eq('org_id', orgId);

    const brandMap = new Map(
      brandDefs?.map(b => [b.brand_name.toLowerCase(), b]) || []
    );

    // Prepare inserts
    const inserts = mentions.map(mention => {
      const brand = brandMap.get(mention.brand_name.toLowerCase());
      const wasCited = brand?.domain ? citedDomains.has(brand.domain) : false;

      return {
        org_id: orgId,
        response_id: responseId,
        brand_id: brand?.id,
        brand_name: mention.brand_name,
        mention_type: mention.mention_type,
        position_in_response: mention.position,
        context_snippet: mention.context_snippet,
        sentiment: mention.sentiment,
        sentiment_score: mention.sentiment_score,
        confidence_score: mention.confidence,
        was_cited: wasCited,
      };
    });

    // Bulk insert
    if (inserts.length > 0) {
      await this.supabase.from('brand_mentions').insert(inserts);
    }
  }

  /**
   * Get brand watchlist for organization
   */
  private async getBrandWatchlist(orgId: string): Promise<BrandDefinition[]> {
    const { data } = await this.supabase
      .from('brand_definitions')
      .select('*')
      .eq('org_id', orgId);

    return data || [];
  }

  /**
   * Backfill mentions for existing responses
   */
  async backfillMentions(orgId: string): Promise<void> {
    // Get all responses without mentions
    const { data: responses } = await this.supabase
      .from('llm_responses')
      .select('id, response_text, query_id')
      .eq('org_id', orgId)
      .not('id', 'in', `(
        SELECT DISTINCT response_id FROM brand_mentions WHERE org_id = '${orgId}'
      )`);

    if (!responses || responses.length === 0) {
      return;
    }

    console.log(`Backfilling mentions for ${responses.length} responses...`);

    // Process in batches to avoid rate limits
    const batchSize = 10;
    for (let i = 0; i < responses.length; i += batchSize) {
      const batch = responses.slice(i, i + batchSize);

      await Promise.all(
        batch.map(r => this.extractMentions(r.id, r.response_text, orgId))
      );

      // Wait between batches
      if (i + batchSize < responses.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    console.log(`Backfill complete.`);
  }
}
```

---

#### Sprint 1.3: Brand Management UI
**Tasks**:
- [ ] Create `/dashboard/brands` page
- [ ] Create brand watchlist UI (add/edit/delete brands)
- [ ] Create brand visibility dashboard
- [ ] Create mention timeline visualization

**Files**:
```
app/dashboard/brands/
  ├── page.tsx              # Brand dashboard
  ├── [brandId]/
  │   └── page.tsx          # Brand detail page
  └── layout.tsx
components/brands/
  ├── BrandWatchlist.tsx    # Manage tracked brands
  ├── AddBrandDialog.tsx    # Add new brand
  ├── BrandVisibilityCard.tsx # Visibility score display
  ├── MentionTimeline.tsx   # Mentions over time chart
  └── SentimentBreakdown.tsx # Sentiment pie chart
```

---

### Sprint 2: Narrative Analysis (5-6 days)

#### Sprint 2.1: Database Schema
**Tasks**:
- [ ] Create `narratives` table
- [ ] Create `narrative_instances` table (track occurrences)
- [ ] Create aggregation functions

**Migration**:
```sql
-- File: supabase/migrations/20251012000000_create_narratives.sql

-- Narrative themes extracted from responses
CREATE TABLE narratives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  brand_id UUID REFERENCES brand_definitions(id) ON DELETE CASCADE,

  -- Narrative details
  topic TEXT NOT NULL, -- e.g., "pricing", "features", "support", "reliability"
  narrative_text TEXT NOT NULL, -- e.g., "Expensive but enterprise-grade"
  sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'negative', 'mixed')) NOT NULL,

  -- Tracking
  frequency INTEGER DEFAULT 1, -- How many times this narrative appears
  first_seen TIMESTAMP NOT NULL,
  last_seen TIMESTAMP NOT NULL,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  UNIQUE(org_id, brand_id, topic, narrative_text)
);

CREATE INDEX idx_narratives_org ON narratives(org_id);
CREATE INDEX idx_narratives_brand ON narratives(brand_id);
CREATE INDEX idx_narratives_topic ON narratives(org_id, topic);
CREATE INDEX idx_narratives_frequency ON narratives(org_id, frequency DESC);

-- Individual narrative occurrences (denormalized for analysis)
CREATE TABLE narrative_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  narrative_id UUID NOT NULL REFERENCES narratives(id) ON DELETE CASCADE,
  response_id UUID NOT NULL REFERENCES llm_responses(id) ON DELETE CASCADE,
  query_id UUID NOT NULL REFERENCES llm_queries(id) ON DELETE CASCADE,

  -- Context
  context_snippet TEXT NOT NULL,
  provider TEXT NOT NULL,

  -- Metadata
  detected_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_narrative_instances_narrative ON narrative_instances(narrative_id);
CREATE INDEX idx_narrative_instances_response ON narrative_instances(response_id);

-- Enable RLS
ALTER TABLE narratives ENABLE ROW LEVEL SECURITY;
ALTER TABLE narrative_instances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "org_narratives_policy"
  ON narratives FOR ALL
  USING (org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid()));

CREATE POLICY "org_narrative_instances_policy"
  ON narrative_instances FOR ALL
  USING (
    narrative_id IN (SELECT id FROM narratives WHERE org_id IN (
      SELECT org_id FROM organization_members WHERE user_id = auth.uid()
    ))
  );

-- Helper function: Get narrative summary
CREATE OR REPLACE FUNCTION get_narrative_summary(
  p_org_id UUID,
  p_brand_id UUID DEFAULT NULL,
  p_days INTEGER DEFAULT 30
)
RETURNS TABLE (
  topic TEXT,
  positive_count INTEGER,
  neutral_count INTEGER,
  negative_count INTEGER,
  total_count INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    n.topic,
    COUNT(*) FILTER (WHERE n.sentiment = 'positive')::INTEGER AS positive_count,
    COUNT(*) FILTER (WHERE n.sentiment = 'neutral')::INTEGER AS neutral_count,
    COUNT(*) FILTER (WHERE n.sentiment = 'negative')::INTEGER AS negative_count,
    COUNT(*)::INTEGER AS total_count
  FROM narratives n
  WHERE n.org_id = p_org_id
    AND (p_brand_id IS NULL OR n.brand_id = p_brand_id)
    AND n.last_seen >= NOW() - (p_days || ' days')::INTERVAL
  GROUP BY n.topic
  ORDER BY total_count DESC;
END;
$$ LANGUAGE plpgsql STABLE;
```

---

#### Sprint 2.2: Narrative Extraction Service
**Tasks**:
- [ ] Create `NarrativeService`
- [ ] Implement Claude-based narrative extraction
- [ ] Implement narrative clustering (similar narratives)
- [ ] Batch processing for existing responses

**Service**:
```typescript
// lib/services/narrative-service.ts

interface ExtractedNarrative {
  topic: string;
  narrative_text: string;
  sentiment: 'positive' | 'neutral' | 'negative' | 'mixed';
  context_snippet: string;
}

export class NarrativeService {
  constructor(
    private supabase: SupabaseClient,
    private anthropic: Anthropic
  ) {}

  /**
   * Extract narratives from response about specific brand
   */
  async extractNarratives(
    responseId: string,
    responseText: string,
    brandName: string,
    orgId: string
  ): Promise<void> {
    // 1. Use Claude to extract narratives
    const narratives = await this.analyzeNarratives(responseText, brandName);

    if (narratives.length === 0) {
      return;
    }

    // 2. Get brand ID
    const { data: brand } = await this.supabase
      .from('brand_definitions')
      .select('id')
      .eq('org_id', orgId)
      .eq('brand_name', brandName)
      .single();

    if (!brand) {
      return;
    }

    // 3. Upsert narratives (increment frequency if exists)
    await this.upsertNarratives(orgId, brand.id, narratives);

    // 4. Save narrative instances
    await this.saveNarrativeInstances(responseId, brand.id, narratives);
  }

  /**
   * Use Claude to extract narratives
   */
  private async analyzeNarratives(
    responseText: string,
    brandName: string
  ): Promise<ExtractedNarrative[]> {
    const prompt = `
You are analyzing what an AI assistant says about a brand.

**Task**: Extract the key themes/topics discussed and the narrative for each.

**Brand**: ${brandName}

**Response to analyze**:
${responseText}

**Extract narratives about**:
- Pricing (is it expensive, affordable, good value?)
- Features (what capabilities are mentioned?)
- Quality/Reliability (is it reliable, high-quality, buggy?)
- Support (how is customer support described?)
- Ease of use (is it user-friendly, complex, intuitive?)
- Performance (is it fast, slow, scalable?)
- Security (is it secure, compliant, trustworthy?)
- Any other themes

**For each theme found, extract**:
- topic: One of the themes above (or "other")
- narrative_text: A concise summary of what's being said (1-2 sentences max)
- sentiment: "positive", "neutral", "negative", or "mixed"
- context_snippet: The exact text from the response that supports this narrative

**Return JSON array** of narratives. Only include themes actually mentioned. If brand not discussed, return empty array.
`;

    const response = await this.anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 4096,
      messages: [{
        role: 'user',
        content: prompt,
      }],
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Expected text response');
    }

    // Extract JSON
    const jsonMatch = content.text.match(/```json\n([\s\S]*?)\n```/) ||
                     content.text.match(/\[[\s\S]*\]/);

    if (!jsonMatch) {
      return [];
    }

    const narratives: ExtractedNarrative[] = JSON.parse(jsonMatch[1] || jsonMatch[0]);
    return narratives;
  }

  /**
   * Upsert narratives (increment frequency if exists)
   */
  private async upsertNarratives(
    orgId: string,
    brandId: string,
    narratives: ExtractedNarrative[]
  ): Promise<void> {
    for (const narrative of narratives) {
      // Try to find existing narrative
      const { data: existing } = await this.supabase
        .from('narratives')
        .select('id, frequency')
        .eq('org_id', orgId)
        .eq('brand_id', brandId)
        .eq('topic', narrative.topic)
        .eq('narrative_text', narrative.narrative_text)
        .single();

      if (existing) {
        // Update frequency and last_seen
        await this.supabase
          .from('narratives')
          .update({
            frequency: existing.frequency + 1,
            last_seen: new Date().toISOString(),
          })
          .eq('id', existing.id);
      } else {
        // Insert new narrative
        await this.supabase
          .from('narratives')
          .insert({
            org_id: orgId,
            brand_id: brandId,
            topic: narrative.topic,
            narrative_text: narrative.narrative_text,
            sentiment: narrative.sentiment,
            first_seen: new Date().toISOString(),
            last_seen: new Date().toISOString(),
          });
      }
    }
  }

  /**
   * Save narrative instances for historical tracking
   */
  private async saveNarrativeInstances(
    responseId: string,
    brandId: string,
    narratives: ExtractedNarrative[]
  ): Promise<void> {
    // Get query info
    const { data: response } = await this.supabase
      .from('llm_responses')
      .select('query_id, provider')
      .eq('id', responseId)
      .single();

    if (!response) return;

    // Get narrative IDs
    for (const narrative of narratives) {
      const { data: narrativeRow } = await this.supabase
        .from('narratives')
        .select('id')
        .eq('brand_id', brandId)
        .eq('topic', narrative.topic)
        .eq('narrative_text', narrative.narrative_text)
        .single();

      if (narrativeRow) {
        await this.supabase
          .from('narrative_instances')
          .insert({
            narrative_id: narrativeRow.id,
            response_id: responseId,
            query_id: response.query_id,
            context_snippet: narrative.context_snippet,
            provider: response.provider,
          });
      }
    }
  }
}
```

---

#### Sprint 2.3: Narrative Dashboard UI
**Tasks**:
- [ ] Create narrative dashboard page
- [ ] Create narrative topic breakdown
- [ ] Create narrative timeline (trends)
- [ ] Create narrative comparison (your brand vs competitors)

**Files**:
```
app/dashboard/narratives/
  ├── page.tsx              # Narrative dashboard
  └── [topic]/
      └── page.tsx          # Topic-specific narratives
components/narratives/
  ├── NarrativeTopics.tsx   # Topic breakdown cards
  ├── NarrativeTrends.tsx   # Timeline of narrative changes
  ├── NarrativeComparison.tsx # Your brand vs competitors
  └── NarrativeDetail.tsx   # Individual narrative detail
```

---

### Sprint 3: Search Volume Estimation (3-4 days)

#### Sprint 3.1: Database Schema
**Tasks**:
- [ ] Create `query_volume_estimates` table
- [ ] Create trending detection functions

**Migration**:
```sql
-- File: supabase/migrations/20251013000000_create_query_volumes.sql

-- Search volume estimates for queries
CREATE TABLE query_volume_estimates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL,

  -- Volume estimates
  estimated_daily_searches INTEGER,
  estimated_monthly_searches INTEGER,
  volume_source TEXT CHECK (volume_source IN ('inferred', 'trend_analysis', 'manual')) NOT NULL,
  confidence TEXT CHECK (confidence IN ('low', 'medium', 'high')) NOT NULL,

  -- Trends
  trending_direction TEXT CHECK (trending_direction IN ('up', 'down', 'stable')) DEFAULT 'stable',
  trend_percentage DECIMAL(5, 2), -- % change
  seasonality_detected BOOLEAN DEFAULT false,

  -- Metadata
  last_updated TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW(),

  UNIQUE(org_id, query_text)
);

CREATE INDEX idx_query_volumes_org ON query_volume_estimates(org_id);
CREATE INDEX idx_query_volumes_trending ON query_volume_estimates(org_id, trending_direction, estimated_monthly_searches DESC);

-- Enable RLS
ALTER TABLE query_volume_estimates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "org_query_volumes_policy"
  ON query_volume_estimates FOR ALL
  USING (org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid()));

-- Helper function: Detect trending queries
CREATE OR REPLACE FUNCTION detect_trending_queries(
  p_org_id UUID,
  p_threshold DECIMAL DEFAULT 0.2 -- 20% increase
)
RETURNS TABLE (
  query_text TEXT,
  current_volume INTEGER,
  trend_percentage DECIMAL,
  trending_direction TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    qve.query_text,
    qve.estimated_monthly_searches,
    qve.trend_percentage,
    qve.trending_direction
  FROM query_volume_estimates qve
  WHERE qve.org_id = p_org_id
    AND qve.trending_direction IN ('up', 'down')
    AND ABS(qve.trend_percentage) >= p_threshold
  ORDER BY ABS(qve.trend_percentage) DESC
  LIMIT 50;
END;
$$ LANGUAGE plpgsql STABLE;
```

---

#### Sprint 3.2: Volume Estimation Service
**Tasks**:
- [ ] Create `QueryVolumeService`
- [ ] Implement proxy metric estimation (Google Trends API)
- [ ] Implement frequency-based inference
- [ ] Implement trending detection

**Service**:
```typescript
// lib/services/query-volume-service.ts

export class QueryVolumeService {
  constructor(private supabase: SupabaseClient) {}

  /**
   * Estimate search volume for query
   * Uses multiple proxy signals
   */
  async estimateVolume(
    orgId: string,
    queryText: string
  ): Promise<void> {
    // 1. Check our own query frequency (internal data)
    const internalFreq = await this.getInternalFrequency(orgId, queryText);

    // 2. Use Google Trends as proxy (if available)
    const trendsData = await this.getGoogleTrends(queryText);

    // 3. Infer from related queries
    const relatedVolumes = await this.getRelatedQueryVolumes(queryText);

    // 4. Combine signals
    const estimate = this.calculateEstimate({
      internalFreq,
      trendsData,
      relatedVolumes,
    });

    // 5. Save estimate
    await this.saveEstimate(orgId, queryText, estimate);
  }

  /**
   * Get internal query frequency (how often we've run this query)
   */
  private async getInternalFrequency(
    orgId: string,
    queryText: string
  ): Promise<number> {
    const { count } = await this.supabase
      .from('llm_queries')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', orgId)
      .ilike('query_text', queryText);

    return count || 0;
  }

  /**
   * Get Google Trends data (proxy for search volume)
   */
  private async getGoogleTrends(queryText: string): Promise<number | null> {
    // TODO: Integrate with Google Trends API (unofficial or via SerpAPI)
    // For now, return null
    return null;
  }

  /**
   * Get volumes of semantically similar queries
   */
  private async getRelatedQueryVolumes(queryText: string): Promise<number[]> {
    // TODO: Use embeddings to find similar queries
    // Return their volume estimates
    return [];
  }

  /**
   * Combine multiple signals into final estimate
   */
  private calculateEstimate(signals: {
    internalFreq: number;
    trendsData: number | null;
    relatedVolumes: number[];
  }): {
    daily: number;
    monthly: number;
    confidence: 'low' | 'medium' | 'high';
  } {
    // Simple heuristic for now
    // TODO: Build ML model to improve estimates

    let estimate = 0;
    let confidence: 'low' | 'medium' | 'high' = 'low';

    if (signals.trendsData !== null) {
      // Use Trends data as primary signal
      estimate = signals.trendsData;
      confidence = 'high';
    } else if (signals.relatedVolumes.length > 0) {
      // Use average of related queries
      const avg = signals.relatedVolumes.reduce((a, b) => a + b, 0) / signals.relatedVolumes.length;
      estimate = avg;
      confidence = 'medium';
    } else if (signals.internalFreq > 0) {
      // Very rough estimate based on internal frequency
      // Assume we capture 1% of total searches (arbitrary)
      estimate = signals.internalFreq * 100;
      confidence = 'low';
    } else {
      // No data, assume baseline
      estimate = 100;
      confidence = 'low';
    }

    return {
      daily: Math.round(estimate / 30),
      monthly: Math.round(estimate),
      confidence,
    };
  }

  /**
   * Save volume estimate
   */
  private async saveEstimate(
    orgId: string,
    queryText: string,
    estimate: {
      daily: number;
      monthly: number;
      confidence: 'low' | 'medium' | 'high';
    }
  ): Promise<void> {
    await this.supabase
      .from('query_volume_estimates')
      .upsert({
        org_id: orgId,
        query_text: queryText,
        estimated_daily_searches: estimate.daily,
        estimated_monthly_searches: estimate.monthly,
        volume_source: 'inferred',
        confidence: estimate.confidence,
        last_updated: new Date().toISOString(),
      }, {
        onConflict: 'org_id,query_text',
      });
  }

  /**
   * Detect trending queries
   */
  async detectTrending(orgId: string): Promise<void> {
    // Get all queries with volume estimates
    const { data: queries } = await this.supabase
      .from('query_volume_estimates')
      .select('*')
      .eq('org_id', orgId)
      .order('created_at', { ascending: true });

    if (!queries || queries.length < 2) {
      return;
    }

    // Calculate trends (simple: compare current vs 30 days ago)
    for (const query of queries) {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      // TODO: Implement proper time-series analysis
      // For now, just mark as stable
      await this.supabase
        .from('query_volume_estimates')
        .update({
          trending_direction: 'stable',
          trend_percentage: 0,
        })
        .eq('id', query.id);
    }
  }
}
```

---

### Sprint 4: Integration & Dashboard (3-4 days)

#### Sprint 4.1: Integrate with Query Execution
**Tasks**:
- [ ] Hook brand mention extraction into query execution flow
- [ ] Hook narrative extraction into query execution flow
- [ ] Update QueryService to call extraction services
- [ ] Add background jobs for backfilling

**Updated Query Execution**:
```typescript
// lib/services/query-service.ts (UPDATE)

export class QueryService {
  constructor(
    private supabase: SupabaseClient,
    private llmService: LLMService,
    private brandMentionService: BrandMentionService, // NEW
    private narrativeService: NarrativeService, // NEW
    private queryVolumeService: QueryVolumeService // NEW
  ) {}

  async executeQuery(
    queryId: string,
    providers: string[],
    orgId: string
  ): Promise<void> {
    // ... existing execution logic ...

    // After LLM response is saved:
    for (const provider of providers) {
      const responseId = /* ... */;
      const responseText = /* ... */;

      // Extract brand mentions (async, non-blocking)
      this.brandMentionService.extractMentions(
        responseId,
        responseText,
        orgId
      ).catch(err => console.error('Brand mention extraction failed:', err));

      // Extract narratives for each brand mentioned
      const brands = await this.getBrandsToTrack(orgId);
      for (const brand of brands) {
        this.narrativeService.extractNarratives(
          responseId,
          responseText,
          brand.brand_name,
          orgId
        ).catch(err => console.error('Narrative extraction failed:', err));
      }
    }

    // Estimate query volume (once per query)
    const { data: query } = await this.supabase
      .from('llm_queries')
      .select('query_text')
      .eq('id', queryId)
      .single();

    if (query) {
      this.queryVolumeService.estimateVolume(
        orgId,
        query.query_text
      ).catch(err => console.error('Volume estimation failed:', err));
    }
  }
}
```

---

#### Sprint 4.2: Brand Intelligence Dashboard
**Tasks**:
- [ ] Create main brand intelligence page
- [ ] Add brand visibility score cards
- [ ] Add mention vs citation comparison
- [ ] Add sentiment breakdown
- [ ] Add narrative themes overview
- [ ] Add trending queries section

**Dashboard Layout**:
```tsx
// app/dashboard/brand-intelligence/page.tsx

export default async function BrandIntelligencePage() {
  const user = await requireAuth();
  const { orgId } = await getUserOrg(user.id);

  const brands = await getBrandDefinitions(orgId);
  const visibilityScores = await getBrandVisibilityScores(orgId);
  const narrativeSummary = await getNarrativeSummary(orgId);
  const trendingQueries = await getTrendingQueries(orgId);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Brand Intelligence</h1>
        <AddBrandDialog />
      </div>

      {/* Brand Visibility Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {brands.map(brand => (
          <BrandVisibilityCard
            key={brand.id}
            brand={brand}
            visibilityScore={visibilityScores[brand.id]}
          />
        ))}
      </div>

      {/* Mentions vs Citations */}
      <Card>
        <CardHeader>
          <CardTitle>Brand Visibility Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <MentionVsCitationChart brands={brands} />
        </CardContent>
      </Card>

      {/* Narrative Themes */}
      <Card>
        <CardHeader>
          <CardTitle>Narrative Themes</CardTitle>
        </CardHeader>
        <CardContent>
          <NarrativeTopicsGrid narratives={narrativeSummary} />
        </CardContent>
      </Card>

      {/* Trending Queries */}
      <Card>
        <CardHeader>
          <CardTitle>Trending Queries</CardTitle>
        </CardHeader>
        <CardContent>
          <TrendingQueriesList queries={trendingQueries} />
        </CardContent>
      </Card>
    </div>
  );
}
```

---

## Success Criteria

- ✅ Brand mentions tracked (with/without citations)
- ✅ Sentiment analysis for all mentions (positive/negative/neutral)
- ✅ Brand visibility score (0-100) calculated
- ✅ Narratives extracted and categorized by topic
- ✅ Narrative trends tracked over time
- ✅ Search volume estimates available for queries
- ✅ Trending queries detected
- ✅ Brand intelligence dashboard live
- ✅ Competitive feature parity with Peec.ai and Profound.ai

---

## Next Steps

After Phase 20:
- **Phase 21: Prompt Testing** - A/B test prompts, quality scoring
- **Phase 22: UX/Workflow** - Natural language filters, bulk operations
- **Phase 24: ML/Analytics** - Predictive citation scoring using brand intelligence data

---

**Created**: 2025-10-09
**Status**: Ready for Implementation
**Estimated Completion**: 2025-11-08 (3 weeks after Phase 19)
