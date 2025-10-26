-- Content Library Migration
-- Phase 7: Content Intelligence
-- Foundation for content-based query generation

CREATE TABLE IF NOT EXISTS content_library (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  content_type TEXT NOT NULL CHECK (content_type IN ('blog_post', 'product_page', 'landing_page', 'faq', 'guide', 'whitepaper')),
  funnel_stage TEXT NOT NULL CHECK (funnel_stage IN ('awareness', 'consideration', 'decision')),
  primary_intent TEXT NOT NULL CHECK (primary_intent IN ('informational', 'navigational', 'transactional', 'commercial')),
  body_text TEXT,
  excerpt TEXT,
  word_count INTEGER,
  keyphrases JSONB DEFAULT '[]'::jsonb,
  generated_queries JSONB DEFAULT '[]'::jsonb,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT unique_content_url UNIQUE(organization_id, url)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_content_library_org ON content_library(organization_id);
CREATE INDEX IF NOT EXISTS idx_content_library_funnel ON content_library(organization_id, funnel_stage);
CREATE INDEX IF NOT EXISTS idx_content_library_type ON content_library(organization_id, content_type);
CREATE INDEX IF NOT EXISTS idx_content_library_intent ON content_library(organization_id, primary_intent);
CREATE INDEX IF NOT EXISTS idx_content_library_created ON content_library(organization_id, created_at DESC);

-- Row Level Security
ALTER TABLE content_library ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own organization content" ON content_library
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id FROM user_organizations WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own organization content" ON content_library
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM user_organizations WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own organization content" ON content_library
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id FROM user_organizations WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own organization content" ON content_library
  FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id FROM user_organizations WHERE user_id = auth.uid()
    )
  );

-- Updated at trigger
CREATE OR REPLACE FUNCTION update_content_library_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER content_library_updated_at
  BEFORE UPDATE ON content_library
  FOR EACH ROW
  EXECUTE FUNCTION update_content_library_updated_at();

-- Comments
COMMENT ON TABLE content_library IS 'Stores organization content for content intelligence features (Phase 7)';
COMMENT ON COLUMN content_library.funnel_stage IS 'Buyer journey stage: awareness, consideration, or decision';
COMMENT ON COLUMN content_library.primary_intent IS 'Search intent: informational, navigational, transactional, or commercial';
COMMENT ON COLUMN content_library.content_type IS 'Content format: blog_post, product_page, landing_page, faq, guide, or whitepaper';
COMMENT ON COLUMN content_library.keyphrases IS 'Extracted keyphrases with scores (JSON array)';
COMMENT ON COLUMN content_library.generated_queries IS 'Queries derived from this content (JSON array)';
