/**
 * Create Query Schedules Tables
 * Enables scheduling of recurring query executions
 */

-- Query Schedules Table
CREATE TABLE IF NOT EXISTS query_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,

  -- What to execute
  query_set_id uuid REFERENCES query_sets(id) ON DELETE SET NULL,
  query_ids uuid[] DEFAULT '{}', -- Alternative: specific query IDs
  providers text[] NOT NULL, -- ['claude', 'gpt4', 'perplexity', 'gemini']

  -- Scheduling
  frequency text NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'custom')),
  cron_expression text, -- For custom schedules, e.g., "0 9 * * 1" (9am Mondays)
  day_of_week integer CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sunday, 6=Saturday (for weekly)
  day_of_month integer CHECK (day_of_month BETWEEN 1 AND 31), -- for monthly
  time_of_day time NOT NULL DEFAULT '09:00:00',
  timezone text DEFAULT 'UTC',

  -- State
  is_active boolean DEFAULT true,
  next_run timestamptz,
  last_run timestamptz,

  -- Notifications
  notify_on_complete boolean DEFAULT false,
  notify_recipients text[] DEFAULT '{}',

  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Execution history
CREATE TABLE IF NOT EXISTS schedule_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id uuid NOT NULL REFERENCES query_schedules(id) ON DELETE CASCADE,
  batch_execution_id uuid REFERENCES batch_executions(id) ON DELETE SET NULL,

  started_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  status text NOT NULL CHECK (status IN ('running', 'completed', 'failed', 'cancelled')),

  queries_executed integer DEFAULT 0,
  queries_succeeded integer DEFAULT 0,
  queries_failed integer DEFAULT 0,

  total_cost numeric(10, 4) DEFAULT 0,
  total_citations integer DEFAULT 0,

  error text,
  metadata jsonb DEFAULT '{}'::jsonb,

  created_at timestamptz DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_query_schedules_org ON query_schedules(org_id);
CREATE INDEX IF NOT EXISTS idx_query_schedules_next_run ON query_schedules(next_run) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_query_schedules_active ON query_schedules(org_id, is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_schedule_executions_schedule ON schedule_executions(schedule_id);
CREATE INDEX IF NOT EXISTS idx_schedule_executions_status ON schedule_executions(status);
CREATE INDEX IF NOT EXISTS idx_schedule_executions_batch ON schedule_executions(batch_execution_id);

-- RLS Policies
ALTER TABLE query_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule_executions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist, then create new ones
DROP POLICY IF EXISTS "Users can view org schedules" ON query_schedules;
DROP POLICY IF EXISTS "Users can create schedules" ON query_schedules;
DROP POLICY IF EXISTS "Users can update their schedules" ON query_schedules;
DROP POLICY IF EXISTS "Users can delete their schedules" ON query_schedules;
DROP POLICY IF EXISTS "Users can view schedule executions" ON schedule_executions;

CREATE POLICY "Users can view org schedules" ON query_schedules
  FOR SELECT USING (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can create schedules" ON query_schedules
  FOR INSERT WITH CHECK (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can update their schedules" ON query_schedules
  FOR UPDATE USING (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can delete their schedules" ON query_schedules
  FOR DELETE USING (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can view schedule executions" ON schedule_executions
  FOR SELECT USING (
    schedule_id IN (
      SELECT id FROM query_schedules WHERE org_id IN (
        SELECT org_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_query_schedules_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists, then create
DROP TRIGGER IF EXISTS update_query_schedules_updated_at ON query_schedules;
CREATE TRIGGER update_query_schedules_updated_at
  BEFORE UPDATE ON query_schedules
  FOR EACH ROW
  EXECUTE FUNCTION update_query_schedules_updated_at();

