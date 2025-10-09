-- ============================================================================
-- Phase 19: Add org_id to Remaining Tables
-- ============================================================================
-- Purpose: Add org_id column to tables created before multi-tenancy
-- Tables: query_sets, saved_queries, query_set_tags, citation_snapshots,
--         citation_changes, citation_volatility, domain_citations, etc.

-- ============================================================================
-- Query Library Tables
-- ============================================================================

-- Add org_id to query_sets
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'query_sets' AND column_name = 'org_id'
  ) THEN
    ALTER TABLE query_sets ADD COLUMN org_id UUID REFERENCES organizations(id) ON DELETE CASCADE;

    -- Migrate existing data to default org
    UPDATE query_sets SET org_id = '00000000-0000-0000-0000-000000000001'::uuid
    WHERE org_id IS NULL;

    -- Make org_id NOT NULL
    ALTER TABLE query_sets ALTER COLUMN org_id SET NOT NULL;

    -- Add index
    CREATE INDEX idx_query_sets_org_id ON query_sets(org_id);
  END IF;
END $$;

-- Add org_id to saved_queries (via query_set relationship)
-- saved_queries already has query_set_id, so org filtering happens through JOIN

-- Update RLS policies for query_sets
DROP POLICY IF EXISTS "Enable read access for all users" ON query_sets;
DROP POLICY IF EXISTS "Enable write access for all users" ON query_sets;

CREATE POLICY "users_see_org_query_sets"
  ON query_sets FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "users_manage_org_query_sets"
  ON query_sets FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Update RLS policies for saved_queries
DROP POLICY IF EXISTS "Enable read access for all users" ON saved_queries;
DROP POLICY IF EXISTS "Enable write access for all users" ON saved_queries;

CREATE POLICY "users_see_org_saved_queries"
  ON saved_queries FOR SELECT
  USING (
    query_set_id IN (
      SELECT id FROM query_sets
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "users_manage_org_saved_queries"
  ON saved_queries FOR ALL
  USING (
    query_set_id IN (
      SELECT id FROM query_sets
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- Update RLS policies for query_set_tags
DROP POLICY IF EXISTS "Enable read access for all users" ON query_set_tags;
DROP POLICY IF EXISTS "Enable write access for all users" ON query_set_tags;

CREATE POLICY "users_see_org_query_set_tags"
  ON query_set_tags FOR SELECT
  USING (
    query_set_id IN (
      SELECT id FROM query_sets
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "users_manage_org_query_set_tags"
  ON query_set_tags FOR ALL
  USING (
    query_set_id IN (
      SELECT id FROM query_sets
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- ============================================================================
-- Citation Tracking Tables
-- ============================================================================

-- citation_snapshots, citation_changes, citation_volatility filter through query_id
-- Update RLS policies to use org-aware query filtering

DROP POLICY IF EXISTS "Allow public read access to citation_snapshots" ON citation_snapshots;
DROP POLICY IF EXISTS "Service role can manage citation_snapshots" ON citation_snapshots;

CREATE POLICY "users_see_org_citation_snapshots"
  ON citation_snapshots FOR SELECT
  USING (
    query_id IN (
      SELECT id FROM llm_queries
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "users_manage_org_citation_snapshots"
  ON citation_snapshots FOR ALL
  USING (
    query_id IN (
      SELECT id FROM llm_queries
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- citation_changes
DROP POLICY IF EXISTS "Allow public read access to citation_changes" ON citation_changes;
DROP POLICY IF EXISTS "Service role can manage citation_changes" ON citation_changes;

CREATE POLICY "users_see_org_citation_changes"
  ON citation_changes FOR SELECT
  USING (
    query_id IN (
      SELECT id FROM llm_queries
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "users_manage_org_citation_changes"
  ON citation_changes FOR ALL
  USING (
    query_id IN (
      SELECT id FROM llm_queries
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- citation_volatility
DROP POLICY IF EXISTS "Allow public read access to citation_volatility" ON citation_volatility;
DROP POLICY IF EXISTS "Service role can manage citation_volatility" ON citation_volatility;

CREATE POLICY "users_see_org_citation_volatility"
  ON citation_volatility FOR SELECT
  USING (
    query_id IN (
      SELECT id FROM llm_queries
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "users_manage_org_citation_volatility"
  ON citation_volatility FOR ALL
  USING (
    query_id IN (
      SELECT id FROM llm_queries
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- ============================================================================
-- Competitive Intelligence Tables
-- ============================================================================

-- domain_citations filters through query_id
DROP POLICY IF EXISTS "Allow public read access to domain_citations" ON domain_citations;
DROP POLICY IF EXISTS "Service role can manage domain_citations" ON domain_citations;

CREATE POLICY "users_see_org_domain_citations"
  ON domain_citations FOR SELECT
  USING (
    query_id IN (
      SELECT id FROM llm_queries
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "users_manage_org_domain_citations"
  ON domain_citations FOR ALL
  USING (
    query_id IN (
      SELECT id FROM llm_queries
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- competitor_relationships needs org_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'competitor_relationships' AND column_name = 'org_id'
  ) THEN
    ALTER TABLE competitor_relationships ADD COLUMN org_id UUID REFERENCES organizations(id) ON DELETE CASCADE;
    UPDATE competitor_relationships SET org_id = '00000000-0000-0000-0000-000000000001'::uuid
    WHERE org_id IS NULL;
    ALTER TABLE competitor_relationships ALTER COLUMN org_id SET NOT NULL;
    CREATE INDEX idx_competitor_relationships_org_id ON competitor_relationships(org_id);
  END IF;
END $$;

DROP POLICY IF EXISTS "Allow public read access to competitor_relationships" ON competitor_relationships;
DROP POLICY IF EXISTS "Service role can manage competitor_relationships" ON competitor_relationships;

CREATE POLICY "users_see_org_competitor_relationships"
  ON competitor_relationships FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "users_manage_org_competitor_relationships"
  ON competitor_relationships FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- market_share_snapshots needs org_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'market_share_snapshots' AND column_name = 'org_id'
  ) THEN
    ALTER TABLE market_share_snapshots ADD COLUMN org_id UUID REFERENCES organizations(id) ON DELETE CASCADE;
    UPDATE market_share_snapshots SET org_id = '00000000-0000-0000-0000-000000000001'::uuid
    WHERE org_id IS NULL;
    ALTER TABLE market_share_snapshots ALTER COLUMN org_id SET NOT NULL;
    CREATE INDEX idx_market_share_snapshots_org_id ON market_share_snapshots(org_id);
  END IF;
END $$;

DROP POLICY IF EXISTS "Allow public read access to market_share_snapshots" ON market_share_snapshots;
DROP POLICY IF EXISTS "Service role can manage market_share_snapshots" ON market_share_snapshots;

CREATE POLICY "users_see_org_market_share_snapshots"
  ON market_share_snapshots FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "users_manage_org_market_share_snapshots"
  ON market_share_snapshots FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- citation_overlaps filters through query_id
DROP POLICY IF EXISTS "Allow public read access to citation_overlaps" ON citation_overlaps;
DROP POLICY IF EXISTS "Service role can manage citation_overlaps" ON citation_overlaps;

CREATE POLICY "users_see_org_citation_overlaps"
  ON citation_overlaps FOR SELECT
  USING (
    query_id IN (
      SELECT id FROM llm_queries
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "users_manage_org_citation_overlaps"
  ON citation_overlaps FOR ALL
  USING (
    query_id IN (
      SELECT id FROM llm_queries
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- ============================================================================
-- Content Performance Tables
-- ============================================================================

-- content_assets needs org_id
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'content_assets') THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'content_assets' AND column_name = 'org_id'
    ) THEN
      ALTER TABLE content_assets ADD COLUMN org_id UUID REFERENCES organizations(id) ON DELETE CASCADE;
      UPDATE content_assets SET org_id = '00000000-0000-0000-0000-000000000001'::uuid
      WHERE org_id IS NULL;
      ALTER TABLE content_assets ALTER COLUMN org_id SET NOT NULL;
      CREATE INDEX idx_content_assets_org_id ON content_assets(org_id);
    END IF;
  END IF;
END $$;

-- content_performance_snapshots filters through content_id
-- Will be handled by content_assets org_id filtering

-- ============================================================================
-- Content Gaps Tables
-- ============================================================================

-- citation_gaps filters through query_id (already org-aware via llm_queries)
-- gap_analysis_runs needs org_id
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'gap_analysis_runs') THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'gap_analysis_runs' AND column_name = 'org_id'
    ) THEN
      ALTER TABLE gap_analysis_runs ADD COLUMN org_id UUID REFERENCES organizations(id) ON DELETE CASCADE;
      UPDATE gap_analysis_runs SET org_id = '00000000-0000-0000-0000-000000000001'::uuid
      WHERE org_id IS NULL;
      ALTER TABLE gap_analysis_runs ALTER COLUMN org_id SET NOT NULL;
      CREATE INDEX idx_gap_analysis_runs_org_id ON gap_analysis_runs(org_id);
    END IF;
  END IF;
END $$;

-- content_recommendations filters through gap_id or query_id

-- ============================================================================
-- Topic Clustering Tables
-- ============================================================================

-- query_embeddings filters through query_id (already org-aware)
-- query_topics needs org_id
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'query_topics') THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'query_topics' AND column_name = 'org_id'
    ) THEN
      ALTER TABLE query_topics ADD COLUMN org_id UUID REFERENCES organizations(id) ON DELETE CASCADE;
      UPDATE query_topics SET org_id = '00000000-0000-0000-0000-000000000001'::uuid
      WHERE org_id IS NULL;
      ALTER TABLE query_topics ALTER COLUMN org_id SET NOT NULL;
      CREATE INDEX idx_query_topics_org_id ON query_topics(org_id);
    END IF;
  END IF;
END $$;

-- query_topic_assignments filters through query_id and topic_id

-- ============================================================================
-- Scheduled Reports Tables
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'scheduled_reports') THEN
    -- scheduled_reports already has org_id from its creation migration
    -- Just ensure RLS is enabled
    ALTER TABLE scheduled_reports ENABLE ROW LEVEL SECURITY;
    ALTER TABLE report_executions ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- ============================================================================
-- Custom Dashboards Tables
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'custom_dashboards') THEN
    -- custom_dashboards already has org_id from its creation migration
    -- Just ensure RLS is enabled
    ALTER TABLE custom_dashboards ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

COMMENT ON COLUMN query_sets.org_id IS 'Organization that owns this query set';
COMMENT ON COLUMN competitor_relationships.org_id IS 'Organization tracking these competitors';
COMMENT ON COLUMN market_share_snapshots.org_id IS 'Organization this market share data belongs to';
