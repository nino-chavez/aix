-- Add citation source type and persona tracking to batch executions
-- This migration adds categorization for citation analysis and persona-based search tracking

-- Step 1: Add source_type to citations table
ALTER TABLE citations
ADD COLUMN IF NOT EXISTS source_type TEXT;

-- Add comment
COMMENT ON COLUMN citations.source_type IS 'Citation source type: consumer, commercial, academic, marketplace, media, reference, unknown';

-- Add check constraint for valid source types
ALTER TABLE citations
ADD CONSTRAINT citations_source_type_check
CHECK (source_type IS NULL OR source_type IN (
  'consumer',
  'commercial',
  'academic',
  'marketplace',
  'media',
  'reference',
  'unknown'
));

-- Step 2: Add persona to batch_executions table
ALTER TABLE batch_executions
ADD COLUMN IF NOT EXISTS persona TEXT DEFAULT 'default';

-- Add comment
COMMENT ON COLUMN batch_executions.persona IS 'Search persona used for this batch: consumer, enterprise-buyer, researcher, journalist, default';

-- Add check constraint for valid personas
ALTER TABLE batch_executions
ADD CONSTRAINT batch_executions_persona_check
CHECK (persona IN (
  'consumer',
  'enterprise-buyer',
  'researcher',
  'journalist',
  'default'
));

-- Step 3: Create index on source_type for analytics queries
CREATE INDEX IF NOT EXISTS idx_citations_source_type
ON citations(source_type)
WHERE source_type IS NOT NULL;

-- Step 4: Create index on persona for batch analytics
CREATE INDEX IF NOT EXISTS idx_batch_executions_persona
ON batch_executions(persona);

-- Step 5: Add citation source type statistics view
CREATE OR REPLACE VIEW citation_source_stats AS
SELECT
  lr.provider,
  c.source_type,
  COUNT(c.id) as citation_count,
  COUNT(DISTINCT c.response_id) as responses_with_type,
  COUNT(DISTINCT lr.query_id) as queries_with_type,
  ROUND(AVG(c.position), 2) as avg_position
FROM citations c
JOIN llm_responses lr ON lr.id = c.response_id
WHERE c.source_type IS NOT NULL
GROUP BY lr.provider, c.source_type
ORDER BY lr.provider, citation_count DESC;

-- Add comment
COMMENT ON VIEW citation_source_stats IS 'Citation statistics by provider and source type for analytics';

-- Step 6: Add persona effectiveness view
CREATE OR REPLACE VIEW persona_effectiveness AS
SELECT
  be.persona,
  lr.provider,
  COUNT(DISTINCT be.id) as batch_count,
  COUNT(DISTINCT lr.id) as total_responses,
  COUNT(c.id) as total_citations,
  ROUND(AVG(c.position), 2) as avg_citation_position,
  COUNT(CASE WHEN c.source_type = 'consumer' THEN 1 END) as consumer_citations,
  COUNT(CASE WHEN c.source_type = 'academic' THEN 1 END) as academic_citations,
  COUNT(CASE WHEN c.source_type = 'commercial' THEN 1 END) as commercial_citations,
  ROUND(
    100.0 * COUNT(CASE WHEN c.source_type = 'consumer' THEN 1 END) / NULLIF(COUNT(c.id), 0),
    2
  ) as consumer_percentage
FROM batch_executions be
LEFT JOIN batch_execution_queries beq ON beq.batch_id = be.id
LEFT JOIN llm_queries lq ON lq.id = beq.query_id
LEFT JOIN llm_responses lr ON lr.query_id = lq.id
LEFT JOIN citations c ON c.response_id = lr.id
WHERE be.persona IS NOT NULL
GROUP BY be.persona, lr.provider
ORDER BY be.persona, batch_count DESC;

-- Add comment
COMMENT ON VIEW persona_effectiveness IS 'Tracks persona effectiveness by measuring citation source type distribution';
