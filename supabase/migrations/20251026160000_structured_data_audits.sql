-- =====================================================
-- Structured Data Audits Table
-- Phase 8: Source Intelligence - Week 2
--
-- Store structured data audit results (JSON-LD, Microdata, RDFa)
-- =====================================================

-- Create structured_data_audits table
CREATE TABLE IF NOT EXISTS structured_data_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- URL Information
  url TEXT NOT NULL,
  page_title TEXT,

  -- Structured Data Content
  schema_type TEXT, -- 'Article', 'Product', 'Organization', 'LocalBusiness', etc.
  json_ld JSONB, -- Extracted JSON-LD data
  markup_format TEXT CHECK (markup_format IN ('json-ld', 'microdata', 'rdfa')), -- Format used

  -- Validation Results
  is_valid BOOLEAN DEFAULT false,
  validation_errors JSONB DEFAULT '[]'::jsonb, -- Array of error objects
  validation_warnings JSONB DEFAULT '[]'::jsonb, -- Array of warning objects

  -- Quality Metrics
  quality_score INTEGER CHECK (quality_score >= 0 AND quality_score <= 100), -- Overall score (0-100)
  completeness_score INTEGER CHECK (completeness_score >= 0 AND completeness_score <= 100), -- Required fields present
  richness_score INTEGER CHECK (richness_score >= 0 AND richness_score <= 100), -- Optional fields present

  -- Audit Metadata
  audit_date TIMESTAMPTZ DEFAULT NOW(),
  last_checked TIMESTAMPTZ DEFAULT NOW(),
  audit_version TEXT DEFAULT '1.0', -- Audit algorithm version
  metadata JSONB DEFAULT '{}'::jsonb,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT structured_data_audits_org_url_key UNIQUE(organization_id, url)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_structured_data_audits_org
  ON structured_data_audits(organization_id);

CREATE INDEX IF NOT EXISTS idx_structured_data_audits_url
  ON structured_data_audits(url);

CREATE INDEX IF NOT EXISTS idx_structured_data_audits_schema_type
  ON structured_data_audits(schema_type);

CREATE INDEX IF NOT EXISTS idx_structured_data_audits_quality_score
  ON structured_data_audits(quality_score DESC);

CREATE INDEX IF NOT EXISTS idx_structured_data_audits_audit_date
  ON structured_data_audits(audit_date DESC);

CREATE INDEX IF NOT EXISTS idx_structured_data_audits_is_valid
  ON structured_data_audits(is_valid);

-- Updated_at trigger
CREATE TRIGGER update_structured_data_audits_updated_at
  BEFORE UPDATE ON structured_data_audits
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- Row Level Security (RLS)
-- =====================================================

-- Enable RLS
ALTER TABLE structured_data_audits ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only access their organization's audits
CREATE POLICY structured_data_audits_isolation_policy ON structured_data_audits
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations WHERE user_id = auth.uid()
  ));

-- Policy: Users can insert audits for their organization
CREATE POLICY structured_data_audits_insert_policy ON structured_data_audits
  FOR INSERT
  WITH CHECK (organization_id IN (
    SELECT organization_id FROM user_organizations WHERE user_id = auth.uid()
  ));

-- Policy: Users can update their organization's audits
CREATE POLICY structured_data_audits_update_policy ON structured_data_audits
  FOR UPDATE
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations WHERE user_id = auth.uid()
  ));

-- Policy: Users can delete their organization's audits
CREATE POLICY structured_data_audits_delete_policy ON structured_data_audits
  FOR DELETE
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations WHERE user_id = auth.uid()
  ));

-- =====================================================
-- Helper Views
-- =====================================================

-- View: Audit summary by organization
CREATE OR REPLACE VIEW structured_data_audit_summary AS
SELECT
  organization_id,
  COUNT(*) as total_audits,
  COUNT(*) FILTER (WHERE is_valid = true) as valid_audits,
  COUNT(*) FILTER (WHERE is_valid = false) as invalid_audits,
  ROUND(AVG(quality_score)) as avg_quality_score,
  COUNT(DISTINCT schema_type) as schema_types_count,
  MAX(audit_date) as last_audit_date
FROM structured_data_audits
GROUP BY organization_id;

-- =====================================================
-- Comments
-- =====================================================

COMMENT ON TABLE structured_data_audits IS 'Store structured data audit results for Schema.org validation';
COMMENT ON COLUMN structured_data_audits.schema_type IS 'Schema.org type (Article, Product, Organization, etc.)';
COMMENT ON COLUMN structured_data_audits.json_ld IS 'Extracted JSON-LD structured data';
COMMENT ON COLUMN structured_data_audits.markup_format IS 'Format: json-ld, microdata, or rdfa';
COMMENT ON COLUMN structured_data_audits.quality_score IS 'Overall quality score (0-100)';
COMMENT ON COLUMN structured_data_audits.completeness_score IS 'Required properties present (0-100)';
COMMENT ON COLUMN structured_data_audits.richness_score IS 'Optional properties present (0-100)';
