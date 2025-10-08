-- Enable public read access to analytics tables
-- This allows the analytics dashboard to work without authentication

-- Drop existing policies if any (idempotent)
DROP POLICY IF EXISTS "Enable read access for all users" ON llm_queries;
DROP POLICY IF EXISTS "Enable read access for all users" ON llm_responses;
DROP POLICY IF EXISTS "Enable read access for all users" ON citations;
DROP POLICY IF EXISTS "Enable read access for all users" ON batch_executions;
DROP POLICY IF EXISTS "Enable read access for all users" ON batch_execution_queries;

-- Create policies for public read access
CREATE POLICY "Enable read access for all users" ON llm_queries
  FOR SELECT USING (true);

CREATE POLICY "Enable read access for all users" ON llm_responses
  FOR SELECT USING (true);

CREATE POLICY "Enable read access for all users" ON citations
  FOR SELECT USING (true);

CREATE POLICY "Enable read access for all users" ON batch_executions
  FOR SELECT USING (true);

CREATE POLICY "Enable read access for all users" ON batch_execution_queries
  FOR SELECT USING (true);

-- Verify RLS is enabled on all tables
ALTER TABLE llm_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE llm_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE citations ENABLE ROW LEVEL SECURITY;
ALTER TABLE batch_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE batch_execution_queries ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON POLICY "Enable read access for all users" ON llm_queries IS
  'Allow anonymous read access for analytics dashboard';
