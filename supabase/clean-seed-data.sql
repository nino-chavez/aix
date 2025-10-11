-- Clean Seed Data from Production
-- Run this in Supabase SQL Editor to remove fake analytics data
--
-- WARNING: This deletes data tied to the hardcoded seed organization
-- org_id: 00000000-0000-0000-0000-000000000001
--
-- This will NOT affect real user data (different org_ids)

-- Delete all data for the seed organization
DELETE FROM llm_queries
WHERE org_id = '00000000-0000-0000-0000-000000000001';

-- Verify deletion
SELECT
  'llm_queries' as table_name,
  COUNT(*) as remaining_seed_records
FROM llm_queries
WHERE org_id = '00000000-0000-0000-0000-000000000001'

UNION ALL

SELECT
  'llm_responses' as table_name,
  COUNT(*) as remaining_seed_records
FROM llm_responses r
JOIN llm_queries q ON q.id = r.query_id
WHERE q.org_id = '00000000-0000-0000-0000-000000000001'

UNION ALL

SELECT
  'citations' as table_name,
  COUNT(*) as remaining_seed_records
FROM citations c
JOIN llm_responses r ON r.id = c.response_id
JOIN llm_queries q ON q.id = r.query_id
WHERE q.org_id = '00000000-0000-0000-0000-000000000001';

-- Expected output: All counts should be 0
