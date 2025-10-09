-- ============================================================================
-- Phase 19: Authentication & Multi-Tenancy
-- ============================================================================
-- Purpose: Create organization structure, user roles, and enable data isolation
-- Features: Organizations, members, roles, user profiles, API keys

-- ============================================================================
-- Organizations Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  your_domain TEXT, -- Primary domain for citation tracking (e.g., "example.com")
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_organizations_slug ON organizations(slug);

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_organizations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER organizations_updated_at
  BEFORE UPDATE ON organizations
  FOR EACH ROW
  EXECUTE FUNCTION update_organizations_updated_at();

COMMENT ON TABLE organizations IS 'Organizations (workspaces) that users belong to';
COMMENT ON COLUMN organizations.your_domain IS 'Primary domain for citation tracking';

-- ============================================================================
-- Organization Members Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT CHECK (role IN ('admin', 'editor', 'analyst', 'viewer')) NOT NULL,
  joined_at TIMESTAMP DEFAULT NOW(),
  invited_by UUID REFERENCES auth.users(id),
  UNIQUE(org_id, user_id)
);

CREATE INDEX idx_organization_members_org ON organization_members(org_id);
CREATE INDEX idx_organization_members_user ON organization_members(user_id);
CREATE INDEX idx_organization_members_role ON organization_members(org_id, role);

COMMENT ON TABLE organization_members IS 'Users membership in organizations with roles';
COMMENT ON COLUMN organization_members.role IS 'Role hierarchy: admin > editor > analyst > viewer';

-- ============================================================================
-- User Profiles Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  default_org_id UUID REFERENCES organizations(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_user_profiles_default_org ON user_profiles(default_org_id);

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_user_profiles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_user_profiles_updated_at();

COMMENT ON TABLE user_profiles IS 'Extended user profile information';

-- ============================================================================
-- API Keys Table (Encrypted)
-- ============================================================================

CREATE TABLE IF NOT EXISTS api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('anthropic', 'openai', 'google', 'perplexity')),
  encrypted_key TEXT NOT NULL,
  key_name TEXT, -- e.g., "Production", "Testing"
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  last_used_at TIMESTAMP,
  UNIQUE(org_id, provider, key_name)
);

CREATE INDEX idx_api_keys_org ON api_keys(org_id);
CREATE INDEX idx_api_keys_provider ON api_keys(org_id, provider) WHERE is_active = true;

COMMENT ON TABLE api_keys IS 'Encrypted API keys for LLM providers per organization';
COMMENT ON COLUMN api_keys.encrypted_key IS 'AES-256 encrypted API key';

-- ============================================================================
-- Invites Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT CHECK (role IN ('admin', 'editor', 'analyst', 'viewer')) NOT NULL,
  token TEXT UNIQUE NOT NULL,
  invited_by UUID NOT NULL REFERENCES auth.users(id),
  expires_at TIMESTAMP NOT NULL,
  accepted_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_invites_org ON invites(org_id);
CREATE INDEX idx_invites_token ON invites(token) WHERE accepted_at IS NULL;
CREATE INDEX idx_invites_email ON invites(org_id, email) WHERE accepted_at IS NULL;

COMMENT ON TABLE invites IS 'Pending organization invitations';

-- ============================================================================
-- Migrate Existing Data to Default Organization
-- ============================================================================

-- Create default organization for existing data
INSERT INTO organizations (id, name, slug, your_domain)
VALUES (
  '00000000-0000-0000-0000-000000000001'::uuid,
  'Default Organization',
  'default',
  NULL
)
ON CONFLICT (id) DO NOTHING;

-- Add org_id column to existing tables (if not exists)
DO $$
BEGIN
  -- Check and add org_id to llm_queries
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'llm_queries' AND column_name = 'org_id'
  ) THEN
    ALTER TABLE llm_queries ADD COLUMN org_id UUID REFERENCES organizations(id);
  END IF;

  -- Update existing queries to default org
  UPDATE llm_queries SET org_id = '00000000-0000-0000-0000-000000000001'::uuid
  WHERE org_id IS NULL;

  -- Make org_id NOT NULL
  ALTER TABLE llm_queries ALTER COLUMN org_id SET NOT NULL;
END $$;

-- ============================================================================
-- Row Level Security (RLS) Policies
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE invites ENABLE ROW LEVEL SECURITY;

-- Organizations: Users can see orgs they're members of
CREATE POLICY "users_see_own_orgs"
  ON organizations FOR SELECT
  USING (
    id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Organizations: Admins can update their orgs
CREATE POLICY "admins_update_orgs"
  ON organizations FOR UPDATE
  USING (
    id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Organization Members: Users can see members of their orgs
CREATE POLICY "users_see_org_members"
  ON organization_members FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Organization Members: Admins can manage members
CREATE POLICY "admins_manage_members"
  ON organization_members FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- User Profiles: Users can see all profiles (for collaboration)
CREATE POLICY "users_see_profiles"
  ON user_profiles FOR SELECT
  USING (true);

-- User Profiles: Users can update their own profile
CREATE POLICY "users_update_own_profile"
  ON user_profiles FOR UPDATE
  USING (id = auth.uid());

-- API Keys: Users can see keys for their orgs
CREATE POLICY "users_see_org_api_keys"
  ON api_keys FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- API Keys: Admins can manage keys
CREATE POLICY "admins_manage_api_keys"
  ON api_keys FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Invites: Users can see invites for their orgs
CREATE POLICY "users_see_org_invites"
  ON invites FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Invites: Admins can manage invites
CREATE POLICY "admins_manage_invites"
  ON invites FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================================================
-- Enable RLS on Existing Tables
-- ============================================================================

ALTER TABLE llm_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE llm_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE citations ENABLE ROW LEVEL SECURITY;
ALTER TABLE batch_executions ENABLE ROW LEVEL SECURITY;

-- Queries: Users can only see queries from their org
CREATE POLICY "users_see_org_queries"
  ON llm_queries FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Responses: Users can only see responses from their org's queries
CREATE POLICY "users_see_org_responses"
  ON llm_responses FOR ALL
  USING (
    query_id IN (
      SELECT id FROM llm_queries
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- Citations: Users can only see citations from their org's responses
CREATE POLICY "users_see_org_citations"
  ON citations FOR ALL
  USING (
    response_id IN (
      SELECT lr.id FROM llm_responses lr
      JOIN llm_queries lq ON lq.id = lr.query_id
      WHERE lq.org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- Batch Executions: Add org_id if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'batch_executions' AND column_name = 'org_id'
  ) THEN
    ALTER TABLE batch_executions ADD COLUMN org_id UUID REFERENCES organizations(id);
    UPDATE batch_executions SET org_id = '00000000-0000-0000-0000-000000000001'::uuid
    WHERE org_id IS NULL;
    ALTER TABLE batch_executions ALTER COLUMN org_id SET NOT NULL;
  END IF;
END $$;

CREATE POLICY "users_see_org_batches"
  ON batch_executions FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- ============================================================================
-- Helper Functions
-- ============================================================================

-- Get user's organizations
CREATE OR REPLACE FUNCTION get_user_orgs(user_id UUID)
RETURNS TABLE (org_id UUID, org_name TEXT, role TEXT) AS $$
BEGIN
  RETURN QUERY
  SELECT om.org_id, o.name AS org_name, om.role
  FROM organization_members om
  JOIN organizations o ON o.id = om.org_id
  WHERE om.user_id = get_user_orgs.user_id
  ORDER BY om.joined_at ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check if user has role in org
CREATE OR REPLACE FUNCTION user_has_role(
  check_user_id UUID,
  check_org_id UUID,
  required_role TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
  user_role TEXT;
  role_levels JSONB := '{"viewer": 0, "analyst": 1, "editor": 2, "admin": 3}'::jsonb;
BEGIN
  SELECT role INTO user_role
  FROM organization_members
  WHERE user_id = check_user_id
    AND org_id = check_org_id;

  IF user_role IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Check role hierarchy
  RETURN (role_levels->>user_role)::int >= (role_levels->>required_role)::int;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get org member count
CREATE OR REPLACE FUNCTION get_org_member_count(org_id UUID)
RETURNS INTEGER AS $$
DECLARE
  member_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO member_count
  FROM organization_members
  WHERE organization_members.org_id = get_org_member_count.org_id;

  RETURN member_count;
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION get_user_orgs IS 'Get all organizations a user is a member of';
COMMENT ON FUNCTION user_has_role IS 'Check if user has required role in organization (role hierarchy aware)';
COMMENT ON FUNCTION get_org_member_count IS 'Get number of members in an organization';

-- ============================================================================
-- Trigger: Auto-create user profile on signup
-- ============================================================================

CREATE OR REPLACE FUNCTION create_user_profile()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_user_profile();

COMMENT ON FUNCTION create_user_profile IS 'Auto-create user profile when auth user is created';
