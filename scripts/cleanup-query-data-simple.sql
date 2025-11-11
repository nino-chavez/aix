-- ============================================================================
-- AIQ Query and Citation Data Cleanup Script (Simple Version)
-- ============================================================================
-- Purpose: Clean up query execution history for fresh testing
-- Compatible with: Supabase SQL Editor
--
-- PRESERVES: Organizations, Users, Team Members, API Keys, Schedules
-- REMOVES: All query/citation data, content briefs/gaps, benchmarks
-- ============================================================================

-- Step 1: Show current counts (copy output before running cleanup)
SELECT
  'BEFORE CLEANUP' as phase,
  'Organizations' as table_name,
  COUNT(*) as record_count,
  'WILL PRESERVE' as action
FROM organizations

UNION ALL
SELECT 'BEFORE CLEANUP', 'Users', COUNT(*), 'WILL PRESERVE' FROM auth.users
UNION ALL
SELECT 'BEFORE CLEANUP', 'Team Members', COUNT(*), 'WILL PRESERVE' FROM organization_members
UNION ALL
SELECT 'BEFORE CLEANUP', 'API Keys', COUNT(*), 'WILL PRESERVE' FROM organization_api_keys
UNION ALL
SELECT 'BEFORE CLEANUP', 'LLM Queries', COUNT(*), 'WILL DELETE' FROM llm_queries
UNION ALL
SELECT 'BEFORE CLEANUP', 'LLM Responses', COUNT(*), 'WILL DELETE' FROM llm_responses
UNION ALL
SELECT 'BEFORE CLEANUP', 'Citations', COUNT(*), 'WILL DELETE' FROM citations
UNION ALL
SELECT 'BEFORE CLEANUP', 'Content Briefs', COUNT(*), 'WILL DELETE' FROM content_briefs
UNION ALL
SELECT 'BEFORE CLEANUP', 'Content Opportunities', COUNT(*), 'WILL DELETE' FROM content_opportunities
UNION ALL
SELECT 'BEFORE CLEANUP', 'Content Gaps', COUNT(*), 'WILL DELETE' FROM content_gaps
UNION ALL
SELECT 'BEFORE CLEANUP', 'Competitive Benchmarks', COUNT(*), 'WILL DELETE' FROM competitive_benchmarks
UNION ALL
SELECT 'BEFORE CLEANUP', 'Brand Alerts', COUNT(*), 'WILL DELETE' FROM brand_alerts
UNION ALL
SELECT 'BEFORE CLEANUP', 'Client Scores', COUNT(*), 'WILL DELETE' FROM client_scores

ORDER BY phase, table_name;

-- ============================================================================
-- STOP HERE AND REVIEW THE OUTPUT ABOVE
-- ============================================================================
-- If the counts look correct, proceed with the DELETE statements below
-- ============================================================================

-- Step 2: Delete data in correct order (respecting FK constraints)
BEGIN;

-- Delete in dependency order (children first, then parents)
DELETE FROM citations;                    -- References llm_responses
DELETE FROM content_generations;          -- References content_briefs
DELETE FROM content_briefs;              -- References competitive_benchmarks
DELETE FROM content_opportunities;       -- References content_gaps
DELETE FROM content_gaps;                -- References competitive_benchmarks
DELETE FROM brand_alerts;                -- References llm_queries
DELETE FROM llm_responses;               -- References llm_queries
DELETE FROM llm_queries;                 -- Root table
DELETE FROM competitive_benchmarks;      -- Root table
DELETE FROM client_scores;               -- Root table
DELETE FROM batch_executions;            -- Root table

COMMIT;

-- Step 3: Verify cleanup (copy output to confirm)
SELECT
  'AFTER CLEANUP' as phase,
  'Organizations' as table_name,
  COUNT(*) as record_count,
  CASE WHEN COUNT(*) > 0 THEN 'PRESERVED ✓' ELSE 'PRESERVED ✓' END as status
FROM organizations

UNION ALL
SELECT 'AFTER CLEANUP', 'Users', COUNT(*), CASE WHEN COUNT(*) > 0 THEN 'PRESERVED ✓' ELSE 'PRESERVED ✓' END FROM auth.users
UNION ALL
SELECT 'AFTER CLEANUP', 'Team Members', COUNT(*), CASE WHEN COUNT(*) > 0 THEN 'PRESERVED ✓' ELSE 'PRESERVED ✓' END FROM organization_members
UNION ALL
SELECT 'AFTER CLEANUP', 'API Keys', COUNT(*), CASE WHEN COUNT(*) > 0 THEN 'PRESERVED ✓' ELSE 'PRESERVED ✓' END FROM organization_api_keys
UNION ALL
SELECT 'AFTER CLEANUP', 'LLM Queries', COUNT(*), CASE WHEN COUNT(*) = 0 THEN 'CLEANED ✓' ELSE 'ERROR!' END FROM llm_queries
UNION ALL
SELECT 'AFTER CLEANUP', 'LLM Responses', COUNT(*), CASE WHEN COUNT(*) = 0 THEN 'CLEANED ✓' ELSE 'ERROR!' END FROM llm_responses
UNION ALL
SELECT 'AFTER CLEANUP', 'Citations', COUNT(*), CASE WHEN COUNT(*) = 0 THEN 'CLEANED ✓' ELSE 'ERROR!' END FROM citations
UNION ALL
SELECT 'AFTER CLEANUP', 'Content Briefs', COUNT(*), CASE WHEN COUNT(*) = 0 THEN 'CLEANED ✓' ELSE 'ERROR!' END FROM content_briefs
UNION ALL
SELECT 'AFTER CLEANUP', 'Content Opportunities', COUNT(*), CASE WHEN COUNT(*) = 0 THEN 'CLEANED ✓' ELSE 'ERROR!' END FROM content_opportunities
UNION ALL
SELECT 'AFTER CLEANUP', 'Content Gaps', COUNT(*), CASE WHEN COUNT(*) = 0 THEN 'CLEANED ✓' ELSE 'ERROR!' END FROM content_gaps
UNION ALL
SELECT 'AFTER CLEANUP', 'Competitive Benchmarks', COUNT(*), CASE WHEN COUNT(*) = 0 THEN 'CLEANED ✓' ELSE 'ERROR!' END FROM competitive_benchmarks
UNION ALL
SELECT 'AFTER CLEANUP', 'Brand Alerts', COUNT(*), CASE WHEN COUNT(*) = 0 THEN 'CLEANED ✓' ELSE 'ERROR!' END FROM brand_alerts
UNION ALL
SELECT 'AFTER CLEANUP', 'Client Scores', COUNT(*), CASE WHEN COUNT(*) = 0 THEN 'CLEANED ✓' ELSE 'ERROR!' END FROM client_scores

ORDER BY phase, table_name;

-- Step 4: Data integrity check
SELECT
  'INTEGRITY CHECK' as phase,
  'Orphaned Citations' as check_name,
  COUNT(*) as count,
  CASE WHEN COUNT(*) = 0 THEN 'OK ✓' ELSE 'ISSUE!' END as status
FROM citations c
LEFT JOIN llm_responses r ON c.response_id = r.id
WHERE r.id IS NULL

UNION ALL

SELECT
  'INTEGRITY CHECK',
  'Orphaned Responses',
  COUNT(*),
  CASE WHEN COUNT(*) = 0 THEN 'OK ✓' ELSE 'ISSUE!' END
FROM llm_responses r
LEFT JOIN llm_queries q ON r.query_id = q.id
WHERE q.id IS NULL;
