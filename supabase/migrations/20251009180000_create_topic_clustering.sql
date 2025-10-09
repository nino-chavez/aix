-- ============================================================================
-- Phase 16 Sprint 3: Topic Clustering Database Schema
-- ============================================================================
-- Purpose: Auto-cluster queries by semantic similarity for better organization
-- Features: Embeddings storage, topic clustering, topic-level analytics

-- ============================================================================
-- Enable Extensions
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Note: pgvector extension for vector similarity search
-- CREATE EXTENSION IF NOT EXISTS vector;
-- Uncomment above when pgvector is available in Supabase instance

-- ============================================================================
-- Main Tables
-- ============================================================================

-- Topics (semantic clusters of queries)
CREATE TABLE IF NOT EXISTS query_topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL,

  -- Topic details
  name TEXT NOT NULL,
  description TEXT,
  emoji TEXT, -- Visual identifier (e.g., "🔧" for SEO tools)
  color TEXT, -- Hex color for charts (e.g., "#3B82F6")

  -- Auto-generated or manual
  is_auto_generated BOOLEAN DEFAULT true,
  cluster_method TEXT CHECK (
    cluster_method IN ('kmeans', 'hierarchical', 'manual', 'ai_suggested')
  ),
  cluster_params JSONB, -- Store clustering parameters used

  -- Topic metrics
  query_count INTEGER DEFAULT 0,
  total_citations INTEGER DEFAULT 0,
  avg_citation_rate DECIMAL(5, 2),
  avg_opportunity_score DECIMAL(5, 2),

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by UUID, -- User who created (for manual topics)

  CONSTRAINT unique_org_topic_name UNIQUE (org_id, name)
);

CREATE INDEX idx_query_topics_org ON query_topics(org_id);
CREATE INDEX idx_query_topics_auto ON query_topics(org_id, is_auto_generated);

-- Add trigger to update updated_at
CREATE OR REPLACE FUNCTION update_query_topics_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER query_topics_updated_at
  BEFORE UPDATE ON query_topics
  FOR EACH ROW
  EXECUTE FUNCTION update_query_topics_updated_at();

-- ============================================================================
-- Query to Topic Mapping
-- ============================================================================

-- Map queries to topics (many-to-many relationship)
CREATE TABLE IF NOT EXISTS query_topic_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  topic_id UUID REFERENCES query_topics(id) ON DELETE CASCADE,

  -- Assignment details
  confidence_score DECIMAL(4, 3) CHECK (confidence_score >= 0 AND confidence_score <= 1), -- 0-1 for auto-assignments
  is_manual BOOLEAN DEFAULT false,
  assigned_by UUID, -- User who manually assigned
  assigned_at TIMESTAMP DEFAULT NOW(),

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT unique_query_topic UNIQUE (query_id, topic_id)
);

CREATE INDEX idx_topic_assignments_query ON query_topic_assignments(query_id);
CREATE INDEX idx_topic_assignments_topic ON query_topic_assignments(topic_id);
CREATE INDEX idx_topic_assignments_manual ON query_topic_assignments(topic_id, is_manual);

-- ============================================================================
-- Query Embeddings
-- ============================================================================

-- Store query embeddings for similarity search
CREATE TABLE IF NOT EXISTS query_embeddings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL, -- Denormalized for faster lookup

  -- Embedding data
  embedding_model TEXT NOT NULL, -- 'text-embedding-3-small', 'text-embedding-ada-002'
  embedding_dimensions INTEGER NOT NULL,

  -- Store as JSONB for now (will migrate to vector type when pgvector available)
  embedding_vector JSONB NOT NULL, -- Array of floats
  -- Future: embedding_vector VECTOR(1536) when pgvector enabled

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT unique_query_embedding UNIQUE (query_id, embedding_model)
);

CREATE INDEX idx_query_embeddings_query ON query_embeddings(query_id);
CREATE INDEX idx_query_embeddings_model ON query_embeddings(embedding_model);

-- Vector similarity index (when pgvector is available)
-- CREATE INDEX idx_query_embeddings_vector ON query_embeddings
--   USING ivfflat (embedding_vector vector_cosine_ops) WITH (lists = 100);

-- ============================================================================
-- Topic Performance Snapshots
-- ============================================================================

-- Track topic performance over time
CREATE TABLE IF NOT EXISTS topic_performance_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_id UUID REFERENCES query_topics(id) ON DELETE CASCADE,

  -- Performance metrics
  query_count INTEGER NOT NULL,
  total_citations INTEGER NOT NULL,
  avg_citation_rate DECIMAL(5, 2),
  avg_citation_position DECIMAL(4, 2),

  -- Trends
  trending_direction TEXT CHECK (trending_direction IN ('up', 'down', 'stable')) DEFAULT 'stable',
  growth_rate DECIMAL(5, 2), -- Percentage growth since last snapshot

  -- Top queries in topic
  top_queries JSONB, -- Top 5 queries by citations

  -- Snapshot metadata
  snapshot_date DATE NOT NULL,
  snapshot_type TEXT CHECK (snapshot_type IN ('weekly', 'monthly')) NOT NULL,

  CONSTRAINT unique_topic_snapshot UNIQUE (topic_id, snapshot_date, snapshot_type)
);

CREATE INDEX idx_topic_snapshots_topic ON topic_performance_snapshots(topic_id, snapshot_date DESC);
CREATE INDEX idx_topic_snapshots_date ON topic_performance_snapshots(snapshot_date DESC);

-- ============================================================================
-- Helper Functions
-- ============================================================================

-- Calculate cosine similarity between two vectors (stored as JSONB arrays)
CREATE OR REPLACE FUNCTION cosine_similarity_jsonb(
  vec1 JSONB,
  vec2 JSONB
)
RETURNS DECIMAL AS $$
DECLARE
  dot_product DECIMAL := 0;
  magnitude1 DECIMAL := 0;
  magnitude2 DECIMAL := 0;
  i INTEGER;
  val1 DECIMAL;
  val2 DECIMAL;
BEGIN
  -- Calculate dot product and magnitudes
  FOR i IN 0..jsonb_array_length(vec1)-1 LOOP
    val1 := (vec1->i)::TEXT::DECIMAL;
    val2 := (vec2->i)::TEXT::DECIMAL;

    dot_product := dot_product + (val1 * val2);
    magnitude1 := magnitude1 + (val1 * val1);
    magnitude2 := magnitude2 + (val2 * val2);
  END LOOP;

  -- Avoid division by zero
  IF magnitude1 = 0 OR magnitude2 = 0 THEN
    RETURN 0;
  END IF;

  -- Return cosine similarity
  RETURN dot_product / (SQRT(magnitude1) * SQRT(magnitude2));
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Find similar queries by embedding
CREATE OR REPLACE FUNCTION find_similar_queries(
  p_query_id UUID,
  p_similarity_threshold DECIMAL DEFAULT 0.7,
  p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
  query_id UUID,
  query_text TEXT,
  similarity DECIMAL
) AS $$
DECLARE
  target_embedding JSONB;
  target_model TEXT;
BEGIN
  -- Get target query embedding
  SELECT embedding_vector, embedding_model
  INTO target_embedding, target_model
  FROM query_embeddings
  WHERE query_embeddings.query_id = p_query_id
  LIMIT 1;

  IF target_embedding IS NULL THEN
    RETURN;
  END IF;

  -- Find similar queries
  RETURN QUERY
  SELECT
    qe.query_id,
    qe.query_text,
    cosine_similarity_jsonb(target_embedding, qe.embedding_vector) AS similarity
  FROM query_embeddings qe
  WHERE
    qe.query_id != p_query_id
    AND qe.embedding_model = target_model
    AND cosine_similarity_jsonb(target_embedding, qe.embedding_vector) >= p_similarity_threshold
  ORDER BY similarity DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql STABLE;

-- Get topic metrics
CREATE OR REPLACE FUNCTION get_topic_metrics(
  p_org_id UUID
)
RETURNS TABLE (
  topic_id UUID,
  topic_name TEXT,
  query_count INTEGER,
  total_citations INTEGER,
  avg_citation_rate DECIMAL,
  trending_direction TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    qt.id AS topic_id,
    qt.name AS topic_name,
    COUNT(DISTINCT qta.query_id)::INTEGER AS query_count,
    COALESCE(SUM((SELECT COUNT(*) FROM citations c
      JOIN llm_responses lr ON lr.id = c.response_id
      WHERE lr.query_id = qta.query_id)), 0)::INTEGER AS total_citations,
    qt.avg_citation_rate,
    COALESCE(tps.trending_direction, 'stable') AS trending_direction
  FROM query_topics qt
  LEFT JOIN query_topic_assignments qta ON qta.topic_id = qt.id
  LEFT JOIN LATERAL (
    SELECT * FROM topic_performance_snapshots
    WHERE topic_id = qt.id
    ORDER BY snapshot_date DESC
    LIMIT 1
  ) tps ON true
  WHERE qt.org_id = p_org_id
  GROUP BY qt.id, qt.name, qt.avg_citation_rate, tps.trending_direction;
END;
$$ LANGUAGE plpgsql STABLE;

-- Update topic metrics (call after adding/removing queries from topic)
CREATE OR REPLACE FUNCTION update_topic_metrics(
  p_topic_id UUID
)
RETURNS VOID AS $$
DECLARE
  new_query_count INTEGER;
  new_total_citations INTEGER;
  new_avg_rate DECIMAL;
BEGIN
  -- Count queries in topic
  SELECT COUNT(*) INTO new_query_count
  FROM query_topic_assignments
  WHERE topic_id = p_topic_id;

  -- Count total citations for queries in topic
  SELECT COALESCE(SUM(citation_count), 0) INTO new_total_citations
  FROM (
    SELECT COUNT(c.id) AS citation_count
    FROM query_topic_assignments qta
    JOIN llm_responses lr ON lr.query_id = qta.query_id
    JOIN citations c ON c.response_id = lr.id
    WHERE qta.topic_id = p_topic_id
    GROUP BY qta.query_id
  ) subquery;

  -- Update topic metrics
  UPDATE query_topics
  SET
    query_count = new_query_count,
    total_citations = new_total_citations,
    updated_at = NOW()
  WHERE id = p_topic_id;
END;
$$ LANGUAGE plpgsql;

-- Automatically update topic metrics when assignments change
CREATE OR REPLACE FUNCTION trigger_update_topic_metrics()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM update_topic_metrics(NEW.topic_id);
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM update_topic_metrics(OLD.topic_id);
  ELSIF TG_OP = 'UPDATE' AND NEW.topic_id != OLD.topic_id THEN
    PERFORM update_topic_metrics(OLD.topic_id);
    PERFORM update_topic_metrics(NEW.topic_id);
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER topic_assignments_update_metrics
  AFTER INSERT OR UPDATE OR DELETE ON query_topic_assignments
  FOR EACH ROW
  EXECUTE FUNCTION trigger_update_topic_metrics();

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

-- Note: RLS policies deferred until organization/team features are implemented
-- TODO: Enable RLS when organization_members table exists

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE query_topics IS 'Semantic clusters of related queries for better organization';
COMMENT ON TABLE query_topic_assignments IS 'Many-to-many mapping of queries to topics';
COMMENT ON TABLE query_embeddings IS 'Vector embeddings for semantic similarity search';
COMMENT ON TABLE topic_performance_snapshots IS 'Performance tracking for topics over time';

COMMENT ON FUNCTION cosine_similarity_jsonb IS 'Calculates cosine similarity between JSONB vector arrays';
COMMENT ON FUNCTION find_similar_queries IS 'Finds semantically similar queries using embeddings';
COMMENT ON FUNCTION get_topic_metrics IS 'Returns metrics for all topics in an organization';
COMMENT ON FUNCTION update_topic_metrics IS 'Recalculates and updates topic aggregated metrics';
