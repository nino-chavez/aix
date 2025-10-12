# Fix: Claude Model Not Found Error

## Problem

Production is failing with this error:
```
Claude query (model: claude-3-5-sonnet-20241022) failed after 3 attempts.
Last error: 404 {"type":"error","error":{"type":"not_found_error","message":"model: claude-3-5-sonnet-20241022"}}
```

## Root Cause

The model `claude-3-5-sonnet-20241022` has been deprecated by Anthropic and no longer exists in their API. Your production database has this old model ID stored in the `model_configurations` table.

## Solution

Apply the migration to update all references to the new valid model: `claude-sonnet-4-5-20250929`

### Option 1: Using Supabase CLI (Recommended)

```bash
cd /Users/nino/Workspace/02-local-dev/apps/aiq

# Link to your production project (if not already linked)
npx supabase link --project-ref YOUR_PROJECT_REF

# Push the migration to production
npx supabase db push
```

### Option 2: Using Supabase Dashboard

1. Go to https://supabase.com/dashboard/project/YOUR_PROJECT_ID
2. Navigate to **SQL Editor**
3. Copy and paste the contents of:
   `/Users/nino/Workspace/02-local-dev/apps/aiq/supabase/migrations/20251012000000_fix_claude_model_references.sql`
4. Click **Run**

### Option 3: Manual SQL Update (Quick Fix)

If you need an immediate fix, run this SQL directly in production:

```sql
-- Update default models
UPDATE model_configurations
SET default_model = 'claude-sonnet-4-5-20250929'
WHERE default_model = 'claude-3-5-sonnet-20241022';

-- Update query generation models
UPDATE model_configurations
SET query_generation_model = 'claude-sonnet-4-5-20250929'
WHERE query_generation_model = 'claude-3-5-sonnet-20241022';

-- Mark old model as inactive
UPDATE available_models
SET is_active = false, description = 'DEPRECATED - Use claude-sonnet-4-5-20250929 instead'
WHERE model_id = 'claude-3-5-sonnet-20241022';
```

## Verification

After applying the fix, verify in your database:

```sql
SELECT
  org_id,
  default_model,
  query_generation_model
FROM model_configurations
WHERE default_model LIKE '%claude%'
   OR query_generation_model LIKE '%claude%';
```

All should show `claude-sonnet-4-5-20250929` or `claude-3-5-sonnet-20250110` (valid models).

## Valid Claude Models (as of Jan 2025)

- `claude-sonnet-4-5-20250929` ✅ (Recommended - Best for coding and agents)
- `claude-3-7-sonnet-20250219` ✅ (Recommended - Hybrid reasoning)
- `claude-3-5-sonnet-20250110` ✅ (Valid but older)
- `claude-3-5-haiku-20241022` ✅ (Fast and efficient)
- `claude-3-5-sonnet-20241022` ❌ (DEPRECATED - causes 404 errors)

## Future Prevention

The codebase already has the correct default model (`claude-sonnet-4-5-20250929`) in:
- `/Users/nino/Workspace/02-local-dev/apps/aiq/lib/api/llm-client-factory.ts` (line 41)
- `/Users/nino/Workspace/02-local-dev/apps/aiq/lib/api/claude-client.ts` (line 60)

The issue only occurs when the database has an override configured. After this migration, new organizations will automatically use the correct model.
