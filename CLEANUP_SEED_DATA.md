# Cleanup Seed Data & API Keys

## Issue 1: Seeded Citation Analytics Data

### Problem
The database seed script (`supabase/seed.sql`) creates fake analytics data with a hardcoded organization ID. Every new production user sees this confusing fake data.

### Current Seed Data
- 15 fake queries
- 60 fake LLM responses (4 providers × 15 queries)
- ~200 fake citations
- All tied to org_id: `00000000-0000-0000-0000-000000000001`

### Solution: Disable Seed Data for Production

**Option 1: Disable in Supabase Config** (Recommended)

Edit `supabase/config.toml`:

```toml
[db.seed]
# If enabled, seeds the database after migrations during a db reset.
enabled = false  # Change from true to false
```

This keeps the seed file for local development but prevents it from running in production.

**Option 2: Create Production-Safe Seed File**

Rename current seed file:
```bash
mv supabase/seed.sql supabase/seed.dev.sql
```

Create minimal production seed:
```bash
touch supabase/seed.sql
```

Add only essential data (if any):
```sql
-- Production Seed Data
-- Only include reference data, no fake analytics

-- Example: Add default prompt templates (if needed)
-- INSERT INTO prompt_templates (...) VALUES (...);
```

**Option 3: Clean Existing Data**

If seed data already exists in production database:

```sql
-- Run in Supabase SQL Editor (PRODUCTION)
-- WARNING: This deletes ALL citation analytics data

TRUNCATE
  llm_queries,
  llm_responses,
  citations,
  batch_executions,
  batch_execution_queries
CASCADE;
```

---

## Issue 2: Environment Variable API Keys

### How API Keys Work

The system uses a **two-tier fallback** for LLM API keys:

1. **Organization Keys** (Primary): Stored encrypted in `api_keys` table
   - Managed via Settings > API Keys UI
   - User-specific, encrypted at rest
   - User pays for their own usage

2. **Environment Variable Keys** (Fallback): Set in Vercel/environment
   - `ANTHROPIC_API_KEY`
   - `GOOGLE_AI_API_KEY`
   - `OPENAI_API_KEY`
   - `PERPLEXITY_API_KEY`
   - **YOU pay for usage** if users don't set their own keys

### Code Reference

From `lib/api/llm-client-factory.ts`:

```typescript
async function getApiKey(provider: LLMProvider): Promise<string> {
  // 1. Try organization-specific encrypted key
  const orgKey = await getDecryptedApiKey(dbProvider);

  if (orgKey) {
    return orgKey;  // Use user's key
  }

  // 2. Fall back to environment variable
  const envKey = process.env[ENV_KEY_MAP[provider]];

  if (!envKey) {
    throw new Error('No API key configured');  // Force user to add key
  }

  return envKey;  // Use YOUR key (you pay!)
}
```

### Production Recommendation: Remove Env Var Keys

**Why Remove Them:**
- ✅ Users must configure their own API keys
- ✅ You don't pay for user queries
- ✅ Better cost control and billing model
- ✅ Users have ownership of their API usage

**How to Remove:**

1. **In Vercel Dashboard**:
   - Go to Project Settings → Environment Variables
   - Delete these variables:
     - `ANTHROPIC_API_KEY`
     - `GOOGLE_AI_API_KEY`
     - `OPENAI_API_KEY`
     - `PERPLEXITY_API_KEY`

2. **Result**: Users will see this error when trying to execute queries without configuring keys:
   ```
   No API key configured for claude.
   Please configure an API key in Settings > API Keys.
   ```

3. **User Flow**:
   - User signs up → Onboarding
   - Tries to execute query → Error message
   - Goes to Settings > API Keys
   - Adds their own Anthropic/OpenAI/etc. key
   - Now queries work (they pay)

### Alternative: Keep Env Vars for Free Tier

If you want to offer a **free tier** or **trial**:

**Keep the env var keys** BUT:
1. Add usage limits per organization
2. Track API costs per org
3. Disable free tier after X queries or $Y spent
4. Prompt users to add their own keys when limit reached

**Implementation**:
```typescript
// Add to lib/api/llm-client-factory.ts
async function getApiKey(provider: LLMProvider): Promise<string> {
  const orgKey = await getDecryptedApiKey(dbProvider);

  if (orgKey) {
    return orgKey;
  }

  // Check if org has exceeded free tier
  const usage = await getOrganizationUsage(orgId);
  if (usage.queriesExecuted >= FREE_TIER_LIMIT) {
    throw new Error(
      'Free tier limit reached. Please add your own API key in Settings > API Keys.'
    );
  }

  // Use env var for free tier
  return process.env[ENV_KEY_MAP[provider]];
}
```

---

## Recommended Actions for Production

### Immediate (Before More Users Sign Up)

1. **Disable Seed Data**:
   ```toml
   # supabase/config.toml
   [db.seed]
   enabled = false
   ```

2. **Clean Existing Seed Data** (if already in production):
   ```sql
   -- Run in Supabase SQL Editor
   DELETE FROM llm_queries
   WHERE org_id = '00000000-0000-0000-0000-000000000001';
   ```

3. **Remove Env Var API Keys** (or decide on free tier strategy):
   - Option A: Delete from Vercel (users must configure)
   - Option B: Keep but add usage limits

### Longer Term

1. **Add Empty State UI**:
   - Show helpful message when no analytics data exists
   - Guide users to generate first query
   - Show example screenshots/videos

2. **Improve Onboarding**:
   - Add API key configuration to onboarding flow
   - Explain why they need API keys
   - Link to provider signup pages (Anthropic, OpenAI, etc.)

3. **Add Usage Tracking** (if keeping env var keys):
   - Track queries per organization
   - Show usage dashboard
   - Alert when approaching limits
   - Prompt to add own keys

---

## Testing After Cleanup

### Test Seed Data Removal

1. **Local Development**:
   ```bash
   # Reset database
   npx supabase db reset

   # Check if seed data exists
   npx supabase db query "SELECT COUNT(*) FROM llm_queries"
   # Should return 0 if seed disabled
   ```

2. **Production**:
   - Create new test account
   - Check Analytics page
   - Should see empty state, not fake data

### Test API Key Fallback

1. **Without Org Keys**:
   - Sign up as new user
   - Don't configure API keys in Settings
   - Try to execute query
   - **With env vars**: Query works (you pay)
   - **Without env vars**: Error message (user must configure)

2. **With Org Keys**:
   - Go to Settings > API Keys
   - Add Anthropic API key
   - Execute query
   - Should use org key (user pays)

---

## Decision Matrix

| Scenario | Keep Env Vars? | Enable Seed? | Result |
|----------|---------------|--------------|--------|
| **SaaS (Users Pay)** | ❌ No | ❌ No | Clean start, users configure keys |
| **Free Tier + Paid** | ✅ Yes + Limits | ❌ No | Free queries until limit, then prompt |
| **Demo/Trial** | ✅ Yes | ❌ No | Users can try immediately |
| **Local Dev** | ✅ Yes (local .env) | ✅ Yes | Fast development with test data |

---

## Quick Commands

### Disable Seed Data
```bash
# Edit supabase/config.toml
# Change: enabled = true → enabled = false
```

### Clean Prod Data (SQL Editor)
```sql
TRUNCATE llm_queries CASCADE;
```

### Remove Env Vars (Vercel CLI)
```bash
vercel env rm ANTHROPIC_API_KEY production
vercel env rm GOOGLE_AI_API_KEY production
vercel env rm OPENAI_API_KEY production
vercel env rm PERPLEXITY_API_KEY production
```

### Keep Env Vars (No Action)
```
# Just leave them in Vercel dashboard
# Users can still override with their own keys
```

---

**Recommendation**:
1. Disable seed data immediately
2. Remove env var API keys (force users to configure)
3. Add clear error messages guiding users to Settings > API Keys
4. Improve onboarding to include API key setup

This gives you the cleanest production setup with proper cost isolation!
