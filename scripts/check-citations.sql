-- Check if we have any citations in the database
SELECT COUNT(*) as total_citations FROM citations;

-- Check citations by provider
SELECT
  lr.provider,
  COUNT(c.id) as citation_count,
  COUNT(DISTINCT c.response_id) as responses_with_citations,
  COUNT(DISTINCT lr.query_id) as queries_with_citations
FROM llm_responses lr
LEFT JOIN citations c ON c.response_id = lr.id
GROUP BY lr.provider
ORDER BY citation_count DESC;

-- Check recent responses (last 10) to see response text
SELECT
  lr.provider,
  lr.model,
  LENGTH(lr.response_text) as response_length,
  (SELECT COUNT(*) FROM citations WHERE response_id = lr.id) as citation_count,
  LEFT(lr.response_text, 500) as response_preview
FROM llm_responses lr
ORDER BY lr.created_at DESC
LIMIT 10;

-- Check if any citations exist at all
SELECT * FROM citations LIMIT 5;
