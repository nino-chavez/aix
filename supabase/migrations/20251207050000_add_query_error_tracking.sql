-- Migration: Add error tracking for query execution failures
-- Date: 2025-12-07
-- Purpose: P1-013: Error Handling for Failed Queries

-- Add error tracking columns to llm_responses
ALTER TABLE llm_responses
  ADD COLUMN IF NOT EXISTS error_message TEXT,
  ADD COLUMN IF NOT EXISTS error_code TEXT,
  ADD COLUMN IF NOT EXISTS error_details JSONB,
  ADD COLUMN IF NOT EXISTS status TEXT CHECK (status IN ('success', 'failed', 'partial')) DEFAULT 'success',
  ADD COLUMN IF NOT EXISTS retry_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_error_at TIMESTAMP WITH TIME ZONE;

-- Add error tracking columns to llm_queries
ALTER TABLE llm_queries
  ADD COLUMN IF NOT EXISTS execution_status TEXT CHECK (execution_status IN ('pending', 'running', 'completed', 'failed', 'partial')) DEFAULT 'completed',
  ADD COLUMN IF NOT EXISTS error_summary TEXT,
  ADD COLUMN IF NOT EXISTS failed_providers TEXT[];

-- Create query_execution_errors table for detailed error logs
CREATE TABLE IF NOT EXISTS query_execution_errors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  response_id UUID REFERENCES llm_responses(id) ON DELETE CASCADE,
  batch_execution_id UUID REFERENCES batch_executions(id) ON DELETE CASCADE,
  org_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  
  -- Error details
  error_type TEXT NOT NULL CHECK (error_type IN ('api_error', 'timeout', 'rate_limit', 'authentication', 'validation', 'network', 'unknown')),
  error_code TEXT,
  error_message TEXT NOT NULL,
  error_details JSONB DEFAULT '{}',
  
  -- Context
  provider TEXT CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity')),
  query_text TEXT,
  retry_count INTEGER DEFAULT 0,
  
  -- Stack trace or additional debugging info
  stack_trace TEXT,
  
  -- Timestamps
  occurred_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID REFERENCES auth.users(id),
  
  -- Resolution
  resolution TEXT CHECK (resolution IN ('retried', 'skipped', 'manual_fix', 'pending')),
  resolution_notes TEXT
);

-- Indexes for error tracking
CREATE INDEX IF NOT EXISTS idx_query_errors_query_id ON query_execution_errors(query_id);
CREATE INDEX IF NOT EXISTS idx_query_errors_response_id ON query_execution_errors(response_id);
CREATE INDEX IF NOT EXISTS idx_query_errors_batch_id ON query_execution_errors(batch_execution_id);
CREATE INDEX IF NOT EXISTS idx_query_errors_org_id ON query_execution_errors(org_id);
CREATE INDEX IF NOT EXISTS idx_query_errors_type ON query_execution_errors(error_type);
CREATE INDEX IF NOT EXISTS idx_query_errors_resolution ON query_execution_errors(resolution) WHERE resolution = 'pending';
CREATE INDEX IF NOT EXISTS idx_query_errors_occurred_at ON query_execution_errors(occurred_at DESC);

-- Index for filtering failed responses
CREATE INDEX IF NOT EXISTS idx_llm_responses_status ON llm_responses(status) WHERE status != 'success';
CREATE INDEX IF NOT EXISTS idx_llm_responses_error ON llm_responses(error_message) WHERE error_message IS NOT NULL;

-- Index for filtering failed queries
CREATE INDEX IF NOT EXISTS idx_llm_queries_execution_status ON llm_queries(execution_status) WHERE execution_status != 'completed';

-- Update batch_executions to store error details
ALTER TABLE batch_executions
  ADD COLUMN IF NOT EXISTS error_summary TEXT,
  ADD COLUMN IF NOT EXISTS error_log JSONB DEFAULT '[]'::jsonb;

-- RLS Policies for query_execution_errors
ALTER TABLE query_execution_errors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view org errors"
  ON query_execution_errors
  FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create errors"
  ON query_execution_errors
  FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM organization_members WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update errors"
  ON query_execution_errors
  FOR UPDATE
  USING (
    org_id IN (
      SELECT org_id FROM organization_members WHERE user_id = auth.uid()
    )
  );

-- Comments
COMMENT ON TABLE query_execution_errors IS 'Detailed error logs for query execution failures (P1-013)';
COMMENT ON COLUMN llm_responses.error_message IS 'Error message if response failed (P1-013)';
COMMENT ON COLUMN llm_responses.status IS 'Status of response: success, failed, or partial (P1-013)';
COMMENT ON COLUMN llm_queries.execution_status IS 'Overall execution status for the query (P1-013)';

