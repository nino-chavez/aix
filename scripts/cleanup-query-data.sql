-- ============================================================================
-- AIQ Query and Citation Data Cleanup Script
-- ============================================================================
-- Purpose: Clean up query execution history and related data to test new
--          citation extraction fixes with fresh data
--
-- PRESERVES:
--   - Organizations
--   - Users and team members
--   - API keys and settings
--   - Brand configurations
--   - Reports and schedules
--
-- REMOVES:
--   - All query executions and responses
--   - All citations
--   - Content briefs and opportunities
--   - Content gaps
--   - Competitive benchmarks
--   - Brand alerts
--
-- Usage: Run this in Supabase SQL Editor or via psql
-- ============================================================================

BEGIN;

-- ============================================================================
-- PHASE 1: Show what will be deleted
-- ============================================================================

\echo '📊 Current Data Counts:'
\echo '----------------------'

SELECT 'Organizations' as table_name, COUNT(*) as count FROM organizations
UNION ALL
SELECT 'Users', COUNT(*) FROM auth.users
UNION ALL
SELECT 'Team Members', COUNT(*) FROM organization_members
UNION ALL
SELECT 'API Keys', COUNT(*) FROM organization_api_keys
UNION ALL
SELECT 'LLM Queries', COUNT(*) FROM llm_queries
UNION ALL
SELECT 'LLM Responses', COUNT(*) FROM llm_responses
UNION ALL
SELECT 'Citations', COUNT(*) FROM citations
UNION ALL
SELECT 'Content Briefs', COUNT(*) FROM content_briefs
UNION ALL
SELECT 'Content Opportunities', COUNT(*) FROM content_opportunities
UNION ALL
SELECT 'Content Gaps', COUNT(*) FROM content_gaps
UNION ALL
SELECT 'Competitive Benchmarks', COUNT(*) FROM competitive_benchmarks
UNION ALL
SELECT 'Brand Alerts', COUNT(*) FROM brand_alerts
UNION ALL
SELECT 'Client Scores', COUNT(*) FROM client_scores
ORDER BY table_name;

\echo ''
\echo '⚠️  ABOUT TO DELETE:'
\echo '-------------------'
\echo '  - All LLM queries, responses, and citations'
\echo '  - All content briefs, opportunities, and gaps'
\echo '  - All competitive benchmarks'
\echo '  - All brand alerts'
\echo '  - All client scores'
\echo ''
\echo '✅ WILL PRESERVE:'
\echo '----------------'
\echo '  - Organizations and settings'
\echo '  - Users and team members'
\echo '  - API keys'
\echo '  - Scheduled reports'
\echo ''

-- Uncomment the following line to see detailed breakdown by organization
-- SELECT
--   o.name as organization,
--   COUNT(DISTINCT q.id) as queries,
--   COUNT(DISTINCT r.id) as responses,
--   COUNT(DISTINCT c.id) as citations
-- FROM organizations o
-- LEFT JOIN llm_queries q ON o.id = q.organization_id
-- LEFT JOIN llm_responses r ON q.id = r.query_id
-- LEFT JOIN citations c ON r.id = c.response_id
-- GROUP BY o.id, o.name
-- ORDER BY queries DESC;

-- ============================================================================
-- PHASE 2: Delete data in correct order (respecting foreign key constraints)
-- ============================================================================

\echo ''
\echo '🗑️  Starting cleanup...'
\echo ''

-- 1. Delete citations (references llm_responses)
\echo '  Deleting citations...'
DELETE FROM citations;

-- 2. Delete content generations (references content_briefs)
\echo '  Deleting content generations...'
DELETE FROM content_generations;

-- 3. Delete content briefs (references competitive_benchmarks)
\echo '  Deleting content briefs...'
DELETE FROM content_briefs;

-- 4. Delete content opportunities (references content_gaps)
\echo '  Deleting content opportunities...'
DELETE FROM content_opportunities;

-- 5. Delete content gaps (references competitive_benchmarks)
\echo '  Deleting content gaps...'
DELETE FROM content_gaps;

-- 6. Delete brand alerts (references llm_queries)
\echo '  Deleting brand alerts...'
DELETE FROM brand_alerts;

-- 7. Delete llm_responses (references llm_queries)
\echo '  Deleting LLM responses...'
DELETE FROM llm_responses;

-- 8. Delete llm_queries (root table)
\echo '  Deleting LLM queries...'
DELETE FROM llm_queries;

-- 9. Delete competitive benchmarks (root table)
\echo '  Deleting competitive benchmarks...'
DELETE FROM competitive_benchmarks;

-- 10. Delete client scores (root table)
\echo '  Deleting client scores...'
DELETE FROM client_scores;

-- 11. Delete batch executions if they exist
\echo '  Deleting batch executions...'
DELETE FROM batch_executions WHERE true;

-- 12. Reset sequences (optional - keeps IDs low)
-- Uncomment if you want to reset auto-increment IDs
-- ALTER SEQUENCE IF EXISTS llm_queries_id_seq RESTART WITH 1;
-- ALTER SEQUENCE IF EXISTS llm_responses_id_seq RESTART WITH 1;
-- ALTER SEQUENCE IF EXISTS citations_id_seq RESTART WITH 1;

-- ============================================================================
-- PHASE 3: Verify cleanup
-- ============================================================================

\echo ''
\echo '✅ Cleanup complete!'
\echo ''
\echo '📊 Final Data Counts:'
\echo '--------------------'

SELECT 'Organizations' as table_name, COUNT(*) as count, '✅ PRESERVED' as status FROM organizations
UNION ALL
SELECT 'Users', COUNT(*), '✅ PRESERVED' FROM auth.users
UNION ALL
SELECT 'Team Members', COUNT(*), '✅ PRESERVED' FROM organization_members
UNION ALL
SELECT 'API Keys', COUNT(*), '✅ PRESERVED' FROM organization_api_keys
UNION ALL
SELECT 'LLM Queries', COUNT(*), '🗑️ CLEANED' FROM llm_queries
UNION ALL
SELECT 'LLM Responses', COUNT(*), '🗑️ CLEANED' FROM llm_responses
UNION ALL
SELECT 'Citations', COUNT(*), '🗑️ CLEANED' FROM citations
UNION ALL
SELECT 'Content Briefs', COUNT(*), '🗑️ CLEANED' FROM content_briefs
UNION ALL
SELECT 'Content Opportunities', COUNT(*), '🗑️ CLEANED' FROM content_opportunities
UNION ALL
SELECT 'Content Gaps', COUNT(*), '🗑️ CLEANED' FROM content_gaps
UNION ALL
SELECT 'Competitive Benchmarks', COUNT(*), '🗑️ CLEANED' FROM competitive_benchmarks
UNION ALL
SELECT 'Brand Alerts', COUNT(*), '🗑️ CLEANED' FROM brand_alerts
UNION ALL
SELECT 'Client Scores', COUNT(*), '🗑️ CLEANED' FROM client_scores
ORDER BY table_name;

-- ============================================================================
-- PHASE 4: Verify data integrity
-- ============================================================================

\echo ''
\echo '🔍 Verifying Data Integrity:'
\echo '---------------------------'

-- Check for orphaned records (should be 0)
SELECT
  'Orphaned Citations' as check_name,
  COUNT(*) as count,
  CASE WHEN COUNT(*) = 0 THEN '✅ OK' ELSE '❌ ISSUE' END as status
FROM citations c
LEFT JOIN llm_responses r ON c.response_id = r.id
WHERE r.id IS NULL

UNION ALL

SELECT
  'Orphaned Responses',
  COUNT(*),
  CASE WHEN COUNT(*) = 0 THEN '✅ OK' ELSE '❌ ISSUE' END
FROM llm_responses r
LEFT JOIN llm_queries q ON r.query_id = q.id
WHERE q.id IS NULL

UNION ALL

SELECT
  'Organizations with API Keys',
  COUNT(DISTINCT o.id),
  '✅ PRESERVED'
FROM organizations o
INNER JOIN organization_api_keys k ON o.id = k.organization_id

UNION ALL

SELECT
  'Organizations with Members',
  COUNT(DISTINCT o.id),
  '✅ PRESERVED'
FROM organizations o
INNER JOIN organization_members m ON o.id = m.organization_id;

-- ============================================================================
-- COMMIT or ROLLBACK
-- ============================================================================

\echo ''
\echo '💾 Transaction ready to commit.'
\echo ''
\echo 'Review the output above. If everything looks correct:'
\echo '  - Type COMMIT; to apply changes'
\echo '  - Type ROLLBACK; to cancel'
\echo ''

-- Uncomment one of the following:
-- COMMIT;  -- Apply the changes
-- ROLLBACK;  -- Cancel the changes

-- For interactive use, leave transaction open so user can review and decide
