/**
 * Library Sharing Schema
 * Public link sharing with permissions and audit logging
 */

-- ============================================================================
-- Table: library_share_links
-- Shareable public links for query sets and templates
-- ============================================================================

CREATE TABLE library_share_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Item identification
  item_type TEXT NOT NULL CHECK (item_type IN ('query_set', 'prompt_template')),
  item_id UUID NOT NULL,

  -- Share link
  share_token TEXT UNIQUE NOT NULL, -- URL-safe random token
  public_url TEXT, -- Full public URL (generated)

  -- Permissions
  permission_level TEXT NOT NULL CHECK (permission_level IN ('view', 'execute', 'copy')) DEFAULT 'view',
  allow_downloads BOOLEAN DEFAULT false,
  require_auth BOOLEAN DEFAULT false,
  allowed_domains TEXT[], -- Email domain whitelist (e.g., ['company.com'])

  -- Access control
  password_hash TEXT, -- Optional password protection
  max_access_count INTEGER, -- Maximum number of accesses (null = unlimited)
  current_access_count INTEGER DEFAULT 0,
  expires_at TIMESTAMP WITH TIME ZONE,

  -- Tracking
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  last_accessed_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true,

  -- Metadata
  title TEXT, -- Custom title for the share
  description TEXT, -- Custom description
  metadata JSONB DEFAULT '{}'::jsonb,

  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_library_share_links_org_id ON library_share_links(organization_id);
CREATE INDEX idx_library_share_links_item ON library_share_links(item_type, item_id);
CREATE INDEX idx_library_share_links_token ON library_share_links(share_token);
CREATE INDEX idx_library_share_links_active ON library_share_links(is_active) WHERE is_active = true;
CREATE INDEX idx_library_share_links_expires_at ON library_share_links(expires_at) WHERE expires_at IS NOT NULL;

-- ============================================================================
-- Table: library_share_access_log
-- Audit log for share link access
-- ============================================================================

CREATE TABLE library_share_access_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Share link reference
  share_link_id UUID NOT NULL REFERENCES library_share_links(id) ON DELETE CASCADE,

  -- Access details
  accessed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- Null if anonymous
  access_email TEXT, -- Email if require_auth = true
  action TEXT NOT NULL CHECK (action IN ('view', 'execute', 'copy', 'download')),

  -- Request metadata
  ip_address INET,
  user_agent TEXT,
  referrer TEXT,
  country_code TEXT,

  -- Result
  success BOOLEAN DEFAULT true,
  error_message TEXT,

  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  accessed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_library_share_access_log_link_id ON library_share_access_log(share_link_id);
CREATE INDEX idx_library_share_access_log_accessed_at ON library_share_access_log(accessed_at DESC);
CREATE INDEX idx_library_share_access_log_accessed_by ON library_share_access_log(accessed_by);
CREATE INDEX idx_library_share_access_log_ip ON library_share_access_log(ip_address);

-- ============================================================================
-- Table: library_share_permissions
-- Granular permissions for shared items
-- ============================================================================

CREATE TABLE library_share_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Share link reference
  share_link_id UUID NOT NULL REFERENCES library_share_links(id) ON DELETE CASCADE,

  -- Permissions
  can_view_content BOOLEAN DEFAULT true,
  can_execute_queries BOOLEAN DEFAULT false,
  can_copy_content BOOLEAN DEFAULT false,
  can_download_data BOOLEAN DEFAULT false,
  can_view_analytics BOOLEAN DEFAULT false,
  can_view_versions BOOLEAN DEFAULT false,

  -- Rate limiting
  rate_limit_requests INTEGER, -- Max requests per hour
  rate_limit_executions INTEGER, -- Max executions per hour

  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(share_link_id)
);

-- Index for performance
CREATE INDEX idx_library_share_perms_link_id ON library_share_permissions(share_link_id);

-- ============================================================================
-- Functions: Share Link Management
-- ============================================================================

-- Function to generate a unique share token
CREATE OR REPLACE FUNCTION generate_share_token()
RETURNS TEXT AS $$
DECLARE
  v_token TEXT;
  v_exists BOOLEAN;
BEGIN
  LOOP
    -- Generate a URL-safe random token (16 characters)
    v_token := encode(gen_random_bytes(12), 'base64');
    v_token := replace(replace(replace(v_token, '+', ''), '/', ''), '=', '');
    v_token := substring(v_token, 1, 16);

    -- Check if token already exists
    SELECT EXISTS(SELECT 1 FROM library_share_links WHERE share_token = v_token)
    INTO v_exists;

    EXIT WHEN NOT v_exists;
  END LOOP;

  RETURN v_token;
END;
$$ LANGUAGE plpgsql;

-- Function to create a share link
CREATE OR REPLACE FUNCTION create_library_share_link(
  p_organization_id UUID,
  p_item_type TEXT,
  p_item_id UUID,
  p_created_by UUID,
  p_permission_level TEXT DEFAULT 'view',
  p_expires_days INTEGER DEFAULT NULL,
  p_title TEXT DEFAULT NULL,
  p_description TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_share_link_id UUID;
  v_share_token TEXT;
  v_expires_at TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Generate unique token
  v_share_token := generate_share_token();

  -- Calculate expiration
  IF p_expires_days IS NOT NULL THEN
    v_expires_at := NOW() + (p_expires_days || ' days')::INTERVAL;
  END IF;

  -- Create share link
  INSERT INTO library_share_links (
    organization_id,
    item_type,
    item_id,
    share_token,
    permission_level,
    expires_at,
    created_by,
    title,
    description
  ) VALUES (
    p_organization_id,
    p_item_type,
    p_item_id,
    v_share_token,
    p_permission_level,
    v_expires_at,
    p_created_by,
    p_title,
    p_description
  )
  RETURNING id INTO v_share_link_id;

  -- Create default permissions
  INSERT INTO library_share_permissions (
    share_link_id,
    can_view_content,
    can_execute_queries,
    can_copy_content,
    can_download_data
  ) VALUES (
    v_share_link_id,
    true,
    p_permission_level IN ('execute', 'copy'),
    p_permission_level = 'copy',
    p_permission_level = 'copy'
  );

  RETURN v_share_link_id;
END;
$$ LANGUAGE plpgsql;

-- Function to log share access
CREATE OR REPLACE FUNCTION log_share_access(
  p_share_link_id UUID,
  p_action TEXT,
  p_accessed_by UUID DEFAULT NULL,
  p_access_email TEXT DEFAULT NULL,
  p_ip_address INET DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL,
  p_success BOOLEAN DEFAULT true,
  p_error_message TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_log_id UUID;
BEGIN
  -- Insert access log
  INSERT INTO library_share_access_log (
    share_link_id,
    accessed_by,
    access_email,
    action,
    ip_address,
    user_agent,
    success,
    error_message
  ) VALUES (
    p_share_link_id,
    p_accessed_by,
    p_access_email,
    p_action,
    p_ip_address,
    p_user_agent,
    p_success,
    p_error_message
  )
  RETURNING id INTO v_log_id;

  -- Update share link stats
  UPDATE library_share_links
  SET
    current_access_count = current_access_count + 1,
    last_accessed_at = NOW()
  WHERE id = p_share_link_id;

  RETURN v_log_id;
END;
$$ LANGUAGE plpgsql;

-- Function to validate share access
CREATE OR REPLACE FUNCTION validate_share_access(
  p_share_token TEXT,
  p_action TEXT DEFAULT 'view',
  p_email TEXT DEFAULT NULL
)
RETURNS TABLE (
  is_valid BOOLEAN,
  share_link_id UUID,
  item_type TEXT,
  item_id UUID,
  error_message TEXT
) AS $$
DECLARE
  v_link RECORD;
  v_perms RECORD;
BEGIN
  -- Get share link
  SELECT * INTO v_link
  FROM library_share_links
  WHERE share_token = p_share_token AND is_active = true;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::UUID, NULL::TEXT, NULL::UUID, 'Share link not found or inactive';
    RETURN;
  END IF;

  -- Check expiration
  IF v_link.expires_at IS NOT NULL AND v_link.expires_at < NOW() THEN
    RETURN QUERY SELECT false, v_link.id, NULL::TEXT, NULL::UUID, 'Share link has expired';
    RETURN;
  END IF;

  -- Check access count
  IF v_link.max_access_count IS NOT NULL AND v_link.current_access_count >= v_link.max_access_count THEN
    RETURN QUERY SELECT false, v_link.id, NULL::TEXT, NULL::UUID, 'Maximum access count reached';
    RETURN;
  END IF;

  -- Check email domain if required
  IF v_link.allowed_domains IS NOT NULL AND array_length(v_link.allowed_domains, 1) > 0 THEN
    IF p_email IS NULL THEN
      RETURN QUERY SELECT false, v_link.id, NULL::TEXT, NULL::UUID, 'Email required for access';
      RETURN;
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM unnest(v_link.allowed_domains) AS domain
      WHERE p_email LIKE '%@' || domain
    ) THEN
      RETURN QUERY SELECT false, v_link.id, NULL::TEXT, NULL::UUID, 'Email domain not allowed';
      RETURN;
    END IF;
  END IF;

  -- Check permissions
  SELECT * INTO v_perms
  FROM library_share_permissions
  WHERE share_link_id = v_link.id;

  IF p_action = 'execute' AND NOT v_perms.can_execute_queries THEN
    RETURN QUERY SELECT false, v_link.id, NULL::TEXT, NULL::UUID, 'Execution not permitted';
    RETURN;
  END IF;

  IF p_action = 'copy' AND NOT v_perms.can_copy_content THEN
    RETURN QUERY SELECT false, v_link.id, NULL::TEXT, NULL::UUID, 'Copying not permitted';
    RETURN;
  END IF;

  IF p_action = 'download' AND NOT v_perms.can_download_data THEN
    RETURN QUERY SELECT false, v_link.id, NULL::TEXT, NULL::UUID, 'Downloading not permitted';
    RETURN;
  END IF;

  -- Valid access
  RETURN QUERY SELECT true, v_link.id, v_link.item_type, v_link.item_id, NULL::TEXT;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

ALTER TABLE library_share_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE library_share_access_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE library_share_permissions ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view share links for their organization
CREATE POLICY library_share_links_org_policy ON library_share_links
  FOR SELECT
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations
    WHERE user_id = auth.uid()
  ));

-- Policy: Users can create share links for their organization
CREATE POLICY library_share_links_insert_policy ON library_share_links
  FOR INSERT
  WITH CHECK (organization_id IN (
    SELECT organization_id FROM user_organizations
    WHERE user_id = auth.uid()
  ));

-- Policy: Users can update/delete their organization's share links
CREATE POLICY library_share_links_update_policy ON library_share_links
  FOR UPDATE
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations
    WHERE user_id = auth.uid()
  ));

CREATE POLICY library_share_links_delete_policy ON library_share_links
  FOR DELETE
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations
    WHERE user_id = auth.uid()
  ));

-- Policy: Users can view access logs for their organization's shares
CREATE POLICY library_share_access_log_policy ON library_share_access_log
  FOR SELECT
  USING (share_link_id IN (
    SELECT id FROM library_share_links
    WHERE organization_id IN (
      SELECT organization_id FROM user_organizations
      WHERE user_id = auth.uid()
    )
  ));

-- Policy: System can insert access logs
CREATE POLICY library_share_access_log_insert_policy ON library_share_access_log
  FOR INSERT
  WITH CHECK (true); -- Allow service role to insert

-- Policy: Users can view permissions for their organization's shares
CREATE POLICY library_share_perms_policy ON library_share_permissions
  FOR SELECT
  USING (share_link_id IN (
    SELECT id FROM library_share_links
    WHERE organization_id IN (
      SELECT organization_id FROM user_organizations
      WHERE user_id = auth.uid()
    )
  ));

-- Policy: Users can manage permissions for their organization's shares
CREATE POLICY library_share_perms_manage_policy ON library_share_permissions
  FOR ALL
  USING (share_link_id IN (
    SELECT id FROM library_share_links
    WHERE organization_id IN (
      SELECT organization_id FROM user_organizations
      WHERE user_id = auth.uid()
    )
  ));

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE library_share_links IS 'Shareable public links for query sets and prompt templates';
COMMENT ON TABLE library_share_access_log IS 'Audit log for share link access';
COMMENT ON TABLE library_share_permissions IS 'Granular permissions for shared items';
COMMENT ON FUNCTION create_library_share_link IS 'Creates a new share link with default permissions';
COMMENT ON FUNCTION log_share_access IS 'Logs an access event for a share link';
COMMENT ON FUNCTION validate_share_access IS 'Validates if a share link can be accessed with the given parameters';
