-- =====================================================
-- Citation Sources Table
-- Phase 8: Source Intelligence - Week 1
--
-- Store domain authority metrics for citation sources
-- =====================================================

-- Create citation_sources table
CREATE TABLE IF NOT EXISTS citation_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  domain TEXT NOT NULL,

  -- Authority Metrics
  domain_authority INTEGER CHECK (domain_authority >= 0 AND domain_authority <= 100), -- Moz DA (0-100)
  domain_rating INTEGER CHECK (domain_rating >= 0 AND domain_rating <= 100), -- Ahrefs DR (0-100)
  referring_domains INTEGER CHECK (referring_domains >= 0), -- Total backlinks
  organic_traffic INTEGER CHECK (organic_traffic >= 0), -- Estimated monthly organic traffic

  -- Trust Metrics (Majestic)
  trust_flow INTEGER CHECK (trust_flow >= 0 AND trust_flow <= 100), -- Majestic TF (0-100)
  citation_flow INTEGER CHECK (citation_flow >= 0 AND citation_flow <= 100), -- Majestic CF (0-100)

  -- Spam Detection
  spam_score INTEGER CHECK (spam_score >= 0 AND spam_score <= 100), -- Moz spam score (0-100)

  -- Metadata
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT unique_org_domain UNIQUE(organization_id, domain)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_citation_sources_org
  ON citation_sources(organization_id);

CREATE INDEX IF NOT EXISTS idx_citation_sources_domain_authority
  ON citation_sources(domain_authority DESC);

CREATE INDEX IF NOT EXISTS idx_citation_sources_domain
  ON citation_sources(domain);

CREATE INDEX IF NOT EXISTS idx_citation_sources_last_updated
  ON citation_sources(last_updated DESC);

-- Updated_at trigger
CREATE TRIGGER update_citation_sources_updated_at
  BEFORE UPDATE ON citation_sources
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- Row Level Security (RLS)
-- =====================================================

-- Enable RLS
ALTER TABLE citation_sources ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only access their organization's citation sources
CREATE POLICY citation_sources_isolation_policy ON citation_sources
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations WHERE user_id = auth.uid()
  ));

-- Policy: Users can insert citation sources for their organization
CREATE POLICY citation_sources_insert_policy ON citation_sources
  FOR INSERT
  WITH CHECK (organization_id IN (
    SELECT organization_id FROM user_organizations WHERE user_id = auth.uid()
  ));

-- Policy: Users can update their organization's citation sources
CREATE POLICY citation_sources_update_policy ON citation_sources
  FOR UPDATE
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations WHERE user_id = auth.uid()
  ));

-- Policy: Users can delete their organization's citation sources
CREATE POLICY citation_sources_delete_policy ON citation_sources
  FOR DELETE
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations WHERE user_id = auth.uid()
  ));

-- =====================================================
-- Comments
-- =====================================================

COMMENT ON TABLE citation_sources IS 'Store domain authority metrics for citation sources';
COMMENT ON COLUMN citation_sources.domain_authority IS 'Moz Domain Authority (0-100)';
COMMENT ON COLUMN citation_sources.domain_rating IS 'Ahrefs Domain Rating (0-100)';
COMMENT ON COLUMN citation_sources.referring_domains IS 'Total number of referring domains';
COMMENT ON COLUMN citation_sources.organic_traffic IS 'Estimated monthly organic traffic';
COMMENT ON COLUMN citation_sources.trust_flow IS 'Majestic Trust Flow (0-100)';
COMMENT ON COLUMN citation_sources.citation_flow IS 'Majestic Citation Flow (0-100)';
COMMENT ON COLUMN citation_sources.spam_score IS 'Moz Spam Score (0-100, higher = more spam)';
COMMENT ON COLUMN citation_sources.last_updated IS 'When metrics were last updated from external API';
