# Query Data Cleanup Scripts

These scripts help clean up query execution history and citation data while preserving your organization, user, and configuration data.

## When to Use

Use these scripts when you need to:
- Test new citation extraction fixes with fresh data
- Clear out old/incorrect query data
- Reset analytics to start fresh
- Debug citation extraction issues

## What Gets Deleted ❌

- **All LLM Queries** (`llm_queries`)
- **All LLM Responses** (`llm_responses`)
- **All Citations** (`citations`)
- **All Content Briefs** (`content_briefs`)
- **All Content Opportunities** (`content_opportunities`)
- **All Content Gaps** (`content_gaps`)
- **All Competitive Benchmarks** (`competitive_benchmarks`)
- **All Brand Alerts** (`brand_alerts`)
- **All Client Scores** (`client_scores`)
- **All Batch Executions** (`batch_executions`)

## What Gets Preserved ✅

- **Organizations** (`organizations`)
- **Users** (`auth.users`)
- **Team Members** (`organization_members`)
- **API Keys** (`organization_api_keys`)
- **Scheduled Reports** (`scheduled_reports`)
- **Report Configurations** (all settings)

## Available Scripts

### Option 1: TypeScript Script (Recommended)

**Best for:** Interactive cleanup with safety checks and confirmation prompts

```bash
npx tsx scripts/cleanup-query-data.ts
```

**Features:**
- Shows before/after counts
- Requires confirmation before deleting
- Validates data integrity after cleanup
- Transaction-safe (rolls back on error)
- Color-coded output

**Example Output:**
```
╔══════════════════════════════════════════════════════════════╗
║   AIQ Query and Citation Data Cleanup                      ║
╚══════════════════════════════════════════════════════════════╝

✅ Connected to production database

📊 Current Data Counts:
────────────────────────────────────────────────────────────
   Organizations              6  ✅ WILL PRESERVE
   Users                      8  ✅ WILL PRESERVE
   LLM Queries              571  🗑️  WILL DELETE
   LLM Responses          1,694  🗑️  WILL DELETE
   Citations              3,136  🗑️  WILL DELETE

📈 Summary:
────────────────────────────────────────────────────────────
   Records to preserve: 14
   Records to delete:   5,401

⚠️  THIS WILL PERMANENTLY DELETE:
   - All LLM queries, responses, and citations
   - All content briefs, opportunities, and gaps
   - All competitive benchmarks and client scores
   - All brand alerts

Do you want to proceed with cleanup? (yes/no):
```

### Option 2: Simple SQL Script

**Best for:** Running in Supabase SQL Editor

```bash
# Copy the file contents
cat scripts/cleanup-query-data-simple.sql
```

Then paste into Supabase Dashboard → SQL Editor

**Steps:**
1. Run the first SELECT query to see current counts
2. Review what will be deleted
3. Run the DELETE statements
4. Run the final SELECT queries to verify

### Option 3: Interactive SQL Script

**Best for:** Advanced users with psql access

```bash
psql "$DATABASE_URL" < scripts/cleanup-query-data.sql
```

**Features:**
- Interactive prompts with `\echo` statements
- Transaction remains open for manual COMMIT/ROLLBACK
- Detailed integrity checks

## Safety Features

All scripts include:

1. **Before/After Counts**: See exactly what will be deleted
2. **Preserve Checks**: Verifies org/user data won't be touched
3. **Transaction Safety**: Uses BEGIN/COMMIT (can ROLLBACK on error)
4. **FK Order**: Deletes in correct order respecting foreign keys
5. **Integrity Checks**: Verifies no orphaned records remain

## Common Use Cases

### After Citation Fix Deployment

```bash
# 1. Clean old data
npx tsx scripts/cleanup-query-data.ts

# 2. Run fresh queries
# (Use the dashboard to execute new queries)

# 3. Validate new data quality
npx tsx scripts/validate-data-quality.ts
```

### Testing Different Models

```bash
# Clean data between test runs
npx tsx scripts/cleanup-query-data.ts

# Update model in llm-client-factory.ts
# Run test queries
# Compare results
```

### Debugging Citation Extraction

```bash
# 1. Clean data
npx tsx scripts/cleanup-query-data.ts

# 2. Run single query with one provider
# 3. Inspect citations immediately
npx tsx scripts/inspect-citation-samples.ts
```

## Troubleshooting

### "Table not found" errors

Some tables may not exist in your schema. This is normal - the script will skip them.

```
Deleting Content Generations... ⚠️  (table not found)
```

### Foreign key constraint errors

If you get FK errors, the script's deletion order may need adjustment. Contact the team or check the schema.

### Rollback on error

If cleanup fails mid-way, the transaction automatically rolls back:

```
❌ Error during cleanup: ...
⚠️  Transaction rolled back. No data was deleted.
```

### Orphaned records detected

If integrity checks fail after cleanup:

```
⚠️  Integrity issues detected. Manual review recommended.
   Orphaned Citations:  5 ❌
```

This usually means a FK constraint is missing. Run these manually:

```sql
-- Clean up orphaned citations
DELETE FROM citations c
WHERE NOT EXISTS (
  SELECT 1 FROM llm_responses r WHERE r.id = c.response_id
);

-- Clean up orphaned responses
DELETE FROM llm_responses r
WHERE NOT EXISTS (
  SELECT 1 FROM llm_queries q WHERE q.id = r.query_id
);
```

## Verification Queries

After cleanup, verify data state:

```sql
-- Should be 0
SELECT COUNT(*) FROM llm_queries;
SELECT COUNT(*) FROM llm_responses;
SELECT COUNT(*) FROM citations;

-- Should be > 0 (preserved)
SELECT COUNT(*) FROM organizations;
SELECT COUNT(*) FROM auth.users;
SELECT COUNT(*) FROM organization_api_keys;

-- Check integrity
SELECT
  c.id,
  c.response_id,
  r.id as response_exists
FROM citations c
LEFT JOIN llm_responses r ON c.response_id = r.id
WHERE r.id IS NULL
LIMIT 5;
```

## Next Steps After Cleanup

1. **Verify Dashboard**: Check that analytics show 0 queries/citations
2. **Run Fresh Queries**: Execute new queries with fixed citation extraction
3. **Monitor Citations**: Use validation scripts to check citation quality
4. **Compare Providers**: Check GPT-4 and Perplexity now return citations

## Related Scripts

- `validate-data-quality.ts` - Check citation quality and distribution
- `check-production-metrics.ts` - Verify dashboard accuracy
- `inspect-citation-samples.ts` - Sample citations by provider
- `inspect-gemini-citations.ts` - Deep dive Gemini structure
- `inspect-perplexity-gpt4.ts` - Analyze Perplexity/GPT-4 responses

## Support

If you encounter issues:

1. Check the script output for specific error messages
2. Verify database connection with `check-production-metrics.ts`
3. Review foreign key constraints in Supabase dashboard
4. Contact the development team with error output
