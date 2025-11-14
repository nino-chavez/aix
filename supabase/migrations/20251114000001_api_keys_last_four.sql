-- ============================================================================
-- Migration: Add last_four_chars column to api_keys
-- Date: 2025-11-14
-- Purpose: Store last 4 characters of API keys for display without decryption
-- Security: Reduces attack surface by avoiding unnecessary decryption operations
-- ============================================================================

-- Add column to store last 4 characters of API key (plaintext)
-- This allows us to display masked keys without decrypting the full key
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS last_four_chars TEXT;

-- Add comment explaining purpose
COMMENT ON COLUMN api_keys.last_four_chars IS
  'Last 4 characters of API key (plaintext) for display purposes. Avoids decryption for listing.';

-- Create index for debugging/support (optional)
CREATE INDEX IF NOT EXISTS idx_api_keys_last_four ON api_keys(last_four_chars);

-- ============================================================================
-- Backfill existing keys (if any exist)
-- ============================================================================
-- Note: This requires decrypting existing keys once, but future operations
-- won't need decryption for display purposes.
-- For production: Run this carefully or handle in application code during next key update.

COMMENT ON TABLE api_keys IS
  'Encrypted API keys for LLM providers. encrypted_key stores AES-256-GCM ciphertext, last_four_chars stores last 4 chars for display.';

-- ============================================================================
-- Migration Complete
-- ============================================================================
