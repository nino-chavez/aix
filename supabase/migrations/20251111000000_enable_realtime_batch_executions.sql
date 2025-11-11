-- Enable Realtime for batch_executions table
-- This allows real-time progress updates in the dashboard without polling

-- Set replica identity to FULL so Realtime can see all column changes
ALTER TABLE batch_executions REPLICA IDENTITY FULL;

-- Add batch_executions to the supabase_realtime publication
-- This enables Realtime listeners to receive updates
ALTER PUBLICATION supabase_realtime ADD TABLE batch_executions;

-- Add comment for documentation
COMMENT ON TABLE batch_executions IS 'Tracks batch execution runs (Realtime enabled for live progress updates)';
