#!/bin/bash
# Check production database metrics directly via SQL

set -e

echo "🔍 Checking PRODUCTION Database Metrics"
echo "========================================"
echo ""

# Extract DATABASE_URL from .env.local
DB_URL=$(grep "^DATABASE_URL=" .env.local | cut -d'"' -f2)

if [ -z "$DB_URL" ]; then
  echo "❌ DATABASE_URL not found in .env.local"
  exit 1
fi

echo "📊 Querying production database..."
echo ""

# Run SQL query to get actual metrics
psql "$DB_URL" << 'SQL'
-- Total Citations
SELECT
  'Total Citations' as metric,
  COUNT(*) as count
FROM citations;

-- Total Queries
SELECT
  'Total Queries' as metric,
  COUNT(*) as count
FROM llm_queries;

-- Total Responses
SELECT
  'Total Responses' as metric,
  COUNT(*) as count
FROM llm_responses;

-- Average Citations per Query
SELECT
  'Avg Citations/Query' as metric,
  CASE
    WHEN COUNT(DISTINCT q.id) > 0
    THEN ROUND(COUNT(c.id)::numeric / COUNT(DISTINCT q.id)::numeric, 2)
    ELSE 0
  END as value
FROM llm_queries q
LEFT JOIN llm_responses r ON q.id = r.query_id
LEFT JOIN citations c ON r.id = c.response_id;

-- Organizations
SELECT
  'Organizations' as metric,
  COUNT(*) as count
FROM organizations;

SQL

echo ""
echo "✅ Production database query complete!"
