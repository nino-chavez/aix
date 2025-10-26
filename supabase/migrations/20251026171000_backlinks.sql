/**
 * Migration: Backlinks
 * Phase 8: Source Intelligence - Week 4
 *
 * Store backlink data from Ahrefs/Moz for correlation with AI citations
 */

-- =====================================================
-- Backlinks Table
-- =====================================================

CREATE TABLE IF NOT EXISTS backlinks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Source Information (linking to us)
  source_domain TEXT NOT NULL,
  source_url TEXT NOT NULL,

  -- Target Information (our content)
  target_domain TEXT NOT NULL,
  target_url TEXT NOT NULL,

  -- Link Details
  anchor_text TEXT,
  is_dofollow BOOLEAN DEFAULT true,

  -- Quality Metrics
  domain_rating INTEGER, -- DR from Ahrefs or DA from Moz (0-100)
  url_rating INTEGER, -- UR from Ahrefs (0-100)
  referring_domains INTEGER, -- Number of domains linking to source

  -- Citation Correlation
  is_cited BOOLEAN DEFAULT false, -- True if also appears as AI citation

  -- Provider
  provider TEXT NOT NULL, -- 'ahrefs' or 'moz'

  -- Timestamps
  first_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_checked TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Constraints
  CONSTRAINT unique_backlink UNIQUE(organization_id, source_url, target_url)
);

-- =====================================================
-- Indexes
-- =====================================================

CREATE INDEX idx_backlinks_organization_id ON backlinks(organization_id);
CREATE INDEX idx_backlinks_source_domain ON backlinks(source_domain);
CREATE INDEX idx_backlinks_target_domain ON backlinks(target_domain);
CREATE INDEX idx_backlinks_is_cited ON backlinks(is_cited);
CREATE INDEX idx_backlinks_domain_rating ON backlinks(domain_rating DESC NULLS LAST);
CREATE INDEX idx_backlinks_org_source ON backlinks(organization_id, source_domain);
CREATE INDEX idx_backlinks_org_target ON backlinks(organization_id, target_domain);
CREATE INDEX idx_backlinks_first_seen ON backlinks(first_seen DESC);

-- =====================================================
-- Row Level Security (RLS)
-- =====================================================

ALTER TABLE backlinks ENABLE ROW LEVEL SECURITY;

-- Organizations can only see their own backlinks
CREATE POLICY backlinks_organization_isolation ON backlinks
  FOR ALL
  USING (organization_id IN (
    SELECT organization_id
    FROM organization_users
    WHERE user_id = auth.uid()
  ));

-- =====================================================
-- Updated At Trigger
-- =====================================================

CREATE TRIGGER backlinks_updated_at
  BEFORE UPDATE ON backlinks
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- Comments
-- =====================================================

COMMENT ON TABLE backlinks IS 'Store backlink data from Ahrefs/Moz for correlation with AI citations';
COMMENT ON COLUMN backlinks.source_domain IS 'Domain linking to our content';
COMMENT ON COLUMN backlinks.source_url IS 'Full URL linking to our content';
COMMENT ON COLUMN backlinks.target_domain IS 'Our domain being linked to';
COMMENT ON COLUMN backlinks.target_url IS 'Our URL being linked to';
COMMENT ON COLUMN backlinks.domain_rating IS 'DR from Ahrefs or DA from Moz (0-100)';
COMMENT ON COLUMN backlinks.url_rating IS 'UR from Ahrefs (0-100)';
COMMENT ON COLUMN backlinks.is_cited IS 'True if source domain also cites us in AI answers';
COMMENT ON COLUMN backlinks.is_dofollow IS 'True if link passes SEO value (dofollow)';
