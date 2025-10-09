-- Phase 22 Sprint 3: Bulk Operations
-- Enable batch operations on multiple items with progress tracking

-- =====================================================
-- TABLES
-- =====================================================

-- Bulk operation tracking
CREATE TABLE bulk_operations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Operation metadata
  operation_type TEXT NOT NULL, -- 'delete', 'export', 'tag', 'categorize', 'update_status', 'archive', etc.
  target_table TEXT NOT NULL, -- 'llm_queries', 'prompt_templates', 'prompt_tests', etc.
  operation_name TEXT NOT NULL, -- Human-readable description

  -- Status tracking
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed', 'cancelled'
  progress_current INTEGER NOT NULL DEFAULT 0,
  progress_total INTEGER NOT NULL DEFAULT 0,

  -- Results
  successful_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  result_data JSONB, -- Stores operation results, export URLs, etc.

  -- Timing
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,

  -- Settings
  can_undo BOOLEAN NOT NULL DEFAULT false, -- Whether operation supports undo
  undo_data JSONB, -- Data needed for undo operation

  -- Constraints
  CONSTRAINT valid_status CHECK (
    status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')
  ),
  CONSTRAINT valid_operation_type CHECK (
    operation_type IN (
      'delete', 'export', 'tag', 'categorize', 'update_status',
      'archive', 'restore', 'assign', 'bulk_update', 'duplicate'
    )
  ),
  CONSTRAINT valid_target_table CHECK (
    target_table IN (
      'llm_queries', 'prompt_templates', 'prompt_tests', 'ab_tests',
      'brand_definitions', 'saved_views', 'query_recommendations'
    )
  ),
  CONSTRAINT progress_valid CHECK (progress_current >= 0 AND progress_current <= progress_total)
);

-- Individual items in bulk operation
CREATE TABLE bulk_operation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bulk_operation_id UUID NOT NULL REFERENCES bulk_operations(id) ON DELETE CASCADE,

  -- Item reference
  item_id UUID NOT NULL, -- ID of the item being operated on
  item_order INTEGER NOT NULL DEFAULT 0, -- Processing order

  -- Status
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed', 'skipped'
  error_message TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ,

  -- Item metadata (snapshot for undo)
  item_data JSONB, -- Original item data before operation

  -- Constraints
  CONSTRAINT valid_item_status CHECK (
    status IN ('pending', 'processing', 'completed', 'failed', 'skipped')
  ),
  UNIQUE(bulk_operation_id, item_id)
);

-- Bulk operation logs for audit trail
CREATE TABLE bulk_operation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bulk_operation_id UUID NOT NULL REFERENCES bulk_operations(id) ON DELETE CASCADE,

  log_level TEXT NOT NULL, -- 'info', 'warning', 'error'
  message TEXT NOT NULL,
  details JSONB,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT valid_log_level CHECK (log_level IN ('info', 'warning', 'error'))
);

-- =====================================================
-- INDEXES
-- =====================================================

-- Bulk operations indexes
CREATE INDEX idx_bulk_operations_org ON bulk_operations(organization_id);
CREATE INDEX idx_bulk_operations_creator ON bulk_operations(created_by);
CREATE INDEX idx_bulk_operations_status ON bulk_operations(status);
CREATE INDEX idx_bulk_operations_type ON bulk_operations(operation_type);
CREATE INDEX idx_bulk_operations_table ON bulk_operations(target_table);
CREATE INDEX idx_bulk_operations_created ON bulk_operations(created_at DESC);
CREATE INDEX idx_bulk_operations_active ON bulk_operations(organization_id, status)
  WHERE status IN ('pending', 'processing');

-- Bulk operation items indexes
CREATE INDEX idx_bulk_operation_items_operation ON bulk_operation_items(bulk_operation_id);
CREATE INDEX idx_bulk_operation_items_item ON bulk_operation_items(item_id);
CREATE INDEX idx_bulk_operation_items_status ON bulk_operation_items(status);
CREATE INDEX idx_bulk_operation_items_order ON bulk_operation_items(bulk_operation_id, item_order);

-- Bulk operation logs indexes
CREATE INDEX idx_bulk_operation_logs_operation ON bulk_operation_logs(bulk_operation_id);
CREATE INDEX idx_bulk_operation_logs_level ON bulk_operation_logs(log_level);
CREATE INDEX idx_bulk_operation_logs_created ON bulk_operation_logs(created_at DESC);

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE bulk_operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_operation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_operation_logs ENABLE ROW LEVEL SECURITY;

-- Bulk operations policies
CREATE POLICY "Users can view operations in their org"
  ON bulk_operations FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create operations in their org"
  ON bulk_operations FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
    )
    AND created_by = auth.uid()
  );

CREATE POLICY "Users can update own operations"
  ON bulk_operations FOR UPDATE
  USING (created_by = auth.uid());

CREATE POLICY "Users can delete own operations"
  ON bulk_operations FOR DELETE
  USING (created_by = auth.uid());

-- Bulk operation items policies
CREATE POLICY "Users can view items for accessible operations"
  ON bulk_operation_items FOR SELECT
  USING (
    bulk_operation_id IN (
      SELECT id FROM bulk_operations
      WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can manage items for own operations"
  ON bulk_operation_items FOR ALL
  USING (
    bulk_operation_id IN (
      SELECT id FROM bulk_operations WHERE created_by = auth.uid()
    )
  );

-- Bulk operation logs policies
CREATE POLICY "Users can view logs for accessible operations"
  ON bulk_operation_logs FOR SELECT
  USING (
    bulk_operation_id IN (
      SELECT id FROM bulk_operations
      WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Service can insert logs"
  ON bulk_operation_logs FOR INSERT
  WITH CHECK (true); -- Service role can log

-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

-- Update operation progress
CREATE OR REPLACE FUNCTION update_bulk_operation_progress(
  p_operation_id UUID,
  p_increment INTEGER DEFAULT 1
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE bulk_operations
  SET
    progress_current = progress_current + p_increment,
    status = CASE
      WHEN progress_current + p_increment >= progress_total THEN 'completed'
      WHEN status = 'pending' THEN 'processing'
      ELSE status
    END,
    started_at = CASE
      WHEN started_at IS NULL AND status = 'pending' THEN now()
      ELSE started_at
    END,
    completed_at = CASE
      WHEN progress_current + p_increment >= progress_total THEN now()
      ELSE completed_at
    END
  WHERE id = p_operation_id;
END;
$$;

-- Mark operation item as completed
CREATE OR REPLACE FUNCTION mark_bulk_item_completed(
  p_item_id UUID,
  p_success BOOLEAN DEFAULT true,
  p_error_message TEXT DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_operation_id UUID;
BEGIN
  -- Update item status
  UPDATE bulk_operation_items
  SET
    status = CASE WHEN p_success THEN 'completed' ELSE 'failed' END,
    error_message = p_error_message,
    processed_at = now()
  WHERE id = p_item_id
  RETURNING bulk_operation_id INTO v_operation_id;

  -- Update operation counts and progress
  UPDATE bulk_operations
  SET
    successful_count = CASE WHEN p_success THEN successful_count + 1 ELSE successful_count END,
    failed_count = CASE WHEN NOT p_success THEN failed_count + 1 ELSE failed_count END
  WHERE id = v_operation_id;

  -- Update progress
  PERFORM update_bulk_operation_progress(v_operation_id, 1);
END;
$$;

-- Get active operations for user
CREATE OR REPLACE FUNCTION get_active_operations(
  p_user_id UUID,
  p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
  operation_id UUID,
  operation_name TEXT,
  operation_type TEXT,
  status TEXT,
  progress_current INTEGER,
  progress_total INTEGER,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    bo.id,
    bo.operation_name,
    bo.operation_type,
    bo.status,
    bo.progress_current,
    bo.progress_total,
    bo.created_at
  FROM bulk_operations bo
  WHERE bo.created_by = p_user_id
    AND bo.status IN ('pending', 'processing')
  ORDER BY bo.created_at DESC
  LIMIT p_limit;
END;
$$;

-- Get operation summary
CREATE OR REPLACE FUNCTION get_bulk_operation_summary(p_operation_id UUID)
RETURNS TABLE (
  total_items INTEGER,
  completed_items INTEGER,
  failed_items INTEGER,
  pending_items INTEGER,
  duration_seconds NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::INTEGER as total_items,
    COUNT(*) FILTER (WHERE status = 'completed')::INTEGER as completed_items,
    COUNT(*) FILTER (WHERE status = 'failed')::INTEGER as failed_items,
    COUNT(*) FILTER (WHERE status = 'pending')::INTEGER as pending_items,
    EXTRACT(EPOCH FROM (
      COALESCE(
        (SELECT completed_at FROM bulk_operations WHERE id = p_operation_id),
        now()
      ) -
      (SELECT started_at FROM bulk_operations WHERE id = p_operation_id)
    ))::NUMERIC as duration_seconds
  FROM bulk_operation_items
  WHERE bulk_operation_id = p_operation_id;
END;
$$;

-- Cancel operation
CREATE OR REPLACE FUNCTION cancel_bulk_operation(p_operation_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE bulk_operations
  SET
    status = 'cancelled',
    completed_at = now()
  WHERE id = p_operation_id
    AND status IN ('pending', 'processing');

  RETURN FOUND;
END;
$$;

-- Add log entry
CREATE OR REPLACE FUNCTION add_bulk_operation_log(
  p_operation_id UUID,
  p_level TEXT,
  p_message TEXT,
  p_details JSONB DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO bulk_operation_logs (
    bulk_operation_id,
    log_level,
    message,
    details
  ) VALUES (
    p_operation_id,
    p_level,
    p_message,
    p_details
  );
END;
$$;

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Auto-set started_at when status changes to processing
CREATE OR REPLACE FUNCTION set_bulk_operation_started()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'processing' AND OLD.status = 'pending' AND NEW.started_at IS NULL THEN
    NEW.started_at = now();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER bulk_operation_started
  BEFORE UPDATE ON bulk_operations
  FOR EACH ROW
  EXECUTE FUNCTION set_bulk_operation_started();

-- Auto-set completed_at when status changes to completed/failed/cancelled
CREATE OR REPLACE FUNCTION set_bulk_operation_completed()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status IN ('completed', 'failed', 'cancelled')
     AND OLD.status NOT IN ('completed', 'failed', 'cancelled')
     AND NEW.completed_at IS NULL THEN
    NEW.completed_at = now();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER bulk_operation_completed
  BEFORE UPDATE ON bulk_operations
  FOR EACH ROW
  EXECUTE FUNCTION set_bulk_operation_completed();

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE bulk_operations IS 'Tracks batch operations on multiple items with progress and undo support';
COMMENT ON TABLE bulk_operation_items IS 'Individual items in a bulk operation with status tracking';
COMMENT ON TABLE bulk_operation_logs IS 'Audit trail for bulk operations';

COMMENT ON COLUMN bulk_operations.can_undo IS 'Whether this operation can be undone';
COMMENT ON COLUMN bulk_operations.undo_data IS 'Data needed to undo the operation (e.g., original values)';
COMMENT ON COLUMN bulk_operation_items.item_data IS 'Snapshot of item before operation for undo support';

-- =====================================================
-- GRANTS
-- =====================================================

GRANT SELECT, INSERT, UPDATE, DELETE ON bulk_operations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON bulk_operation_items TO authenticated;
GRANT SELECT, INSERT ON bulk_operation_logs TO authenticated;

GRANT EXECUTE ON FUNCTION update_bulk_operation_progress(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION mark_bulk_item_completed(UUID, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_active_operations(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_bulk_operation_summary(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION cancel_bulk_operation(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION add_bulk_operation_log(UUID, TEXT, TEXT, JSONB) TO authenticated;
