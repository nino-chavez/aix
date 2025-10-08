-- Migration: Create LLM testing pipeline tables
-- Date: 2025-10-07
-- Purpose: Store queries, responses, and citations for multi-LLM testing

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: llm_queries
-- Stores all queries executed across LLMs
CREATE TABLE llm_queries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  query_text TEXT NOT NULL,
  persona_id TEXT,
  journey_stage TEXT CHECK (journey_stage IN ('awareness', 'consideration', 'decision')),
  problem_focused BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: llm_responses
-- Stores responses from each LLM provider
CREATE TABLE llm_responses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  query_id UUID NOT NULL REFERENCES llm_queries(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity')),
  model TEXT NOT NULL,
  response_text TEXT NOT NULL,
  tokens_input INTEGER NOT NULL DEFAULT 0,
  tokens_output INTEGER NOT NULL DEFAULT 0,
  tokens_total INTEGER GENERATED ALWAYS AS (tokens_input + tokens_output) STORED,
  cost DECIMAL(10, 6) NOT NULL DEFAULT 0,
  latency_ms INTEGER NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Ensure one response per provider per query
  UNIQUE(query_id, provider)
);

-- Table: citations
-- Stores citations extracted from responses
CREATE TABLE citations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  response_id UUID NOT NULL REFERENCES llm_responses(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  domain TEXT NOT NULL,
  title TEXT,
  snippet TEXT,
  position INTEGER NOT NULL,
  citation_type TEXT CHECK (citation_type IN ('markdown', 'numbered', 'plain_url', 'inline', 'native')),
  source_text TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: batch_executions
-- Tracks batch execution runs
CREATE TABLE batch_executions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT,
  description TEXT,
  total_queries INTEGER NOT NULL DEFAULT 0,
  completed_queries INTEGER NOT NULL DEFAULT 0,
  failed_queries INTEGER NOT NULL DEFAULT 0,
  total_cost DECIMAL(10, 6) NOT NULL DEFAULT 0,
  status TEXT CHECK (status IN ('pending', 'running', 'completed', 'failed')) DEFAULT 'pending',
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: batch_execution_queries
-- Links queries to batch executions
CREATE TABLE batch_execution_queries (
  batch_id UUID NOT NULL REFERENCES batch_executions(id) ON DELETE CASCADE,
  query_id UUID NOT NULL REFERENCES llm_queries(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  PRIMARY KEY (batch_id, query_id)
);

-- Indexes for performance
CREATE INDEX idx_llm_queries_persona_id ON llm_queries(persona_id);
CREATE INDEX idx_llm_queries_journey_stage ON llm_queries(journey_stage);
CREATE INDEX idx_llm_queries_created_at ON llm_queries(created_at DESC);

CREATE INDEX idx_llm_responses_query_id ON llm_responses(query_id);
CREATE INDEX idx_llm_responses_provider ON llm_responses(provider);
CREATE INDEX idx_llm_responses_cost ON llm_responses(cost DESC);
CREATE INDEX idx_llm_responses_created_at ON llm_responses(created_at DESC);

CREATE INDEX idx_citations_response_id ON citations(response_id);
CREATE INDEX idx_citations_domain ON citations(domain);
CREATE INDEX idx_citations_url ON citations(url);
CREATE INDEX idx_citations_position ON citations(position);

CREATE INDEX idx_batch_executions_status ON batch_executions(status);
CREATE INDEX idx_batch_executions_created_at ON batch_executions(created_at DESC);

-- Functions for automatic timestamp updates
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for automatic timestamp updates
CREATE TRIGGER update_llm_queries_updated_at BEFORE UPDATE ON llm_queries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_llm_responses_updated_at BEFORE UPDATE ON llm_responses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_citations_updated_at BEFORE UPDATE ON citations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_batch_executions_updated_at BEFORE UPDATE ON batch_executions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Views for common queries

-- View: citation_statistics
-- Aggregate citation statistics by domain and provider
CREATE VIEW citation_statistics AS
SELECT
  c.domain,
  r.provider,
  COUNT(*) as citation_count,
  COUNT(DISTINCT c.response_id) as response_count,
  COUNT(DISTINCT r.query_id) as query_count,
  AVG(c.position) as avg_position
FROM citations c
JOIN llm_responses r ON c.response_id = r.id
GROUP BY c.domain, r.provider
ORDER BY citation_count DESC;

-- View: provider_performance
-- Performance metrics by provider
CREATE VIEW provider_performance AS
SELECT
  provider,
  model,
  COUNT(*) as total_responses,
  AVG(tokens_total) as avg_tokens,
  SUM(cost) as total_cost,
  AVG(cost) as avg_cost,
  AVG(latency_ms) as avg_latency_ms,
  MIN(latency_ms) as min_latency_ms,
  MAX(latency_ms) as max_latency_ms
FROM llm_responses
GROUP BY provider, model
ORDER BY provider;

-- View: query_comparison
-- Compare responses across providers for the same queries
CREATE VIEW query_comparison AS
SELECT
  q.id as query_id,
  q.query_text,
  q.persona_id,
  q.journey_stage,
  json_agg(
    json_build_object(
      'provider', r.provider,
      'model', r.model,
      'cost', r.cost,
      'latency_ms', r.latency_ms,
      'tokens_total', r.tokens_total,
      'citation_count', (
        SELECT COUNT(*)
        FROM citations c
        WHERE c.response_id = r.id
      )
    )
  ) as responses
FROM llm_queries q
LEFT JOIN llm_responses r ON q.id = r.query_id
GROUP BY q.id, q.query_text, q.persona_id, q.journey_stage;

-- Comments for documentation
COMMENT ON TABLE llm_queries IS 'Stores all queries executed across LLM providers';
COMMENT ON TABLE llm_responses IS 'Stores responses from each LLM provider for queries';
COMMENT ON TABLE citations IS 'Stores citations extracted from LLM responses';
COMMENT ON TABLE batch_executions IS 'Tracks batch execution runs for testing';
COMMENT ON TABLE batch_execution_queries IS 'Links queries to batch executions';

COMMENT ON VIEW citation_statistics IS 'Aggregate citation statistics by domain and provider';
COMMENT ON VIEW provider_performance IS 'Performance metrics by LLM provider';
COMMENT ON VIEW query_comparison IS 'Compare responses across providers for the same queries';
