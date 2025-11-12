-- Migration: Add brand_id to llm_queries for multi-brand support
-- Description: Enable associating queries with specific brands for consultant workflows
-- Date: 2025-12-07

-- Add brand_id column to llm_queries
ALTER TABLE llm_queries
ADD COLUMN brand_id UUID REFERENCES brand_definitions(id) ON DELETE SET NULL;

-- Add index for brand-based queries
CREATE INDEX idx_llm_queries_brand_id ON llm_queries(brand_id);

-- Add composite index for org + brand queries (for multi-tenant filtering)
CREATE INDEX idx_llm_queries_org_brand ON llm_queries(org_id, brand_id) WHERE brand_id IS NOT NULL;

-- Add comment
COMMENT ON COLUMN llm_queries.brand_id IS 'Optional brand association for multi-brand consultant workflows. Allows filtering queries by specific client brands (e.g., Best Buy vs Rocksbox).';

-- Migration rollback (if needed)
-- ALTER TABLE llm_queries DROP COLUMN IF EXISTS brand_id;
-- DROP INDEX IF EXISTS idx_llm_queries_brand_id;
-- DROP INDEX IF EXISTS idx_llm_queries_org_brand;
