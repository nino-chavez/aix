/**
 * Migration: Crawler Logs
 * Phase 8: Source Intelligence - Week 4
 *
 * Track AI crawler visits for analytics
 */

-- =====================================================
-- Crawler Logs Table
-- =====================================================

CREATE TABLE IF NOT EXISTS crawler_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Domain Information
  domain TEXT NOT NULL,

  -- Crawler Information
  crawler_type TEXT NOT NULL, -- 'gptbot', 'claude-web', 'google-extended', 'perplexity', 'other'
  user_agent TEXT NOT NULL,
  ip_address TEXT,

  -- Request Information
  url_path TEXT NOT NULL,
  http_method TEXT NOT NULL DEFAULT 'GET',
  status_code INTEGER,
  response_time_ms INTEGER,

  -- Metadata
  crawled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- Indexes
-- =====================================================

CREATE INDEX idx_crawler_logs_organization_id ON crawler_logs(organization_id);
CREATE INDEX idx_crawler_logs_crawler_type ON crawler_logs(crawler_type);
CREATE INDEX idx_crawler_logs_crawled_at ON crawler_logs(crawled_at DESC);
CREATE INDEX idx_crawler_logs_domain ON crawler_logs(domain);
CREATE INDEX idx_crawler_logs_org_crawler ON crawler_logs(organization_id, crawler_type);
CREATE INDEX idx_crawler_logs_org_domain ON crawler_logs(organization_id, domain);

-- =====================================================
-- Row Level Security (RLS)
-- =====================================================

ALTER TABLE crawler_logs ENABLE ROW LEVEL SECURITY;

-- Organizations can only see their own crawler logs
CREATE POLICY crawler_logs_organization_isolation ON crawler_logs
  FOR ALL
  USING (organization_id IN (
    SELECT organization_id
    FROM organization_users
    WHERE user_id = auth.uid()
  ));

-- =====================================================
-- Updated At Trigger
-- =====================================================

CREATE TRIGGER crawler_logs_updated_at
  BEFORE UPDATE ON crawler_logs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- Comments
-- =====================================================

COMMENT ON TABLE crawler_logs IS 'Track AI crawler visits for analytics';
COMMENT ON COLUMN crawler_logs.crawler_type IS 'Type of AI crawler: gptbot, claude-web, google-extended, perplexity, other';
COMMENT ON COLUMN crawler_logs.domain IS 'Domain being crawled';
COMMENT ON COLUMN crawler_logs.url_path IS 'URL path visited by crawler';
COMMENT ON COLUMN crawler_logs.status_code IS 'HTTP status code returned (200, 404, etc.)';
COMMENT ON COLUMN crawler_logs.response_time_ms IS 'Response time in milliseconds';
