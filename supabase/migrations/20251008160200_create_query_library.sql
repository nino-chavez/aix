-- Create query library tables for Phase 9
-- Enables saving, organizing, and reusing generated queries

-- Table: query_sets
-- Stores collections of queries (e.g., "Home DIY Queries", "SaaS Comparison Queries")
CREATE TABLE query_sets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  industry TEXT NOT NULL,
  focus TEXT,
  total_queries INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Table: saved_queries
-- Individual queries within query sets
CREATE TABLE saved_queries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  query_set_id UUID REFERENCES query_sets(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL,
  persona TEXT,
  journey_stage TEXT CHECK (journey_stage IN ('awareness', 'consideration', 'decision')),
  category TEXT,
  intent TEXT,
  execution_count INTEGER NOT NULL DEFAULT 0,
  last_executed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Table: query_set_tags
-- Tags for categorizing query sets
CREATE TABLE query_set_tags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  query_set_id UUID NOT NULL REFERENCES query_sets(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(query_set_id, tag)
);

-- Indexes for performance
CREATE INDEX idx_query_sets_industry ON query_sets(industry);
CREATE INDEX idx_query_sets_created_at ON query_sets(created_at DESC);
CREATE INDEX idx_saved_queries_query_set_id ON saved_queries(query_set_id);
CREATE INDEX idx_saved_queries_journey_stage ON saved_queries(journey_stage);
CREATE INDEX idx_saved_queries_persona ON saved_queries(persona);
CREATE INDEX idx_query_set_tags_tag ON query_set_tags(tag);
CREATE INDEX idx_query_set_tags_query_set_id ON query_set_tags(query_set_id);

-- Function to update query_sets.total_queries
CREATE OR REPLACE FUNCTION update_query_set_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE query_sets
    SET total_queries = total_queries + 1, updated_at = NOW()
    WHERE id = NEW.query_set_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE query_sets
    SET total_queries = total_queries - 1, updated_at = NOW()
    WHERE id = OLD.query_set_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger to maintain query count
CREATE TRIGGER update_query_set_count_trigger
AFTER INSERT OR DELETE ON saved_queries
FOR EACH ROW EXECUTE FUNCTION update_query_set_count();

-- Function for automatic timestamp updates
CREATE TRIGGER update_query_sets_updated_at BEFORE UPDATE ON query_sets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_saved_queries_updated_at BEFORE UPDATE ON saved_queries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- RLS Policies (public read access for now)
ALTER TABLE query_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE query_set_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for all users" ON query_sets
  FOR SELECT USING (true);

CREATE POLICY "Enable read access for all users" ON saved_queries
  FOR SELECT USING (true);

CREATE POLICY "Enable read access for all users" ON query_set_tags
  FOR SELECT USING (true);

-- Allow inserts/updates for authenticated users (future: add auth)
CREATE POLICY "Enable write access for all users" ON query_sets
  FOR ALL USING (true);

CREATE POLICY "Enable write access for all users" ON saved_queries
  FOR ALL USING (true);

CREATE POLICY "Enable write access for all users" ON query_set_tags
  FOR ALL USING (true);

-- Comments for documentation
COMMENT ON TABLE query_sets IS 'Collections of queries organized by industry/topic';
COMMENT ON TABLE saved_queries IS 'Individual queries within query sets';
COMMENT ON TABLE query_set_tags IS 'Tags for categorizing and filtering query sets';
COMMENT ON COLUMN saved_queries.execution_count IS 'Number of times this query has been executed';
COMMENT ON COLUMN saved_queries.last_executed_at IS 'Timestamp of most recent execution';
