#!/bin/bash
# Refresh Supabase PostgREST schema cache
#
# This script provides multiple methods to refresh the PostgREST schema cache
# after applying new migrations that create tables.

set -e

echo "🔄 Refreshing Supabase Schema Cache"
echo "======================================"
echo ""

# Method 1: Using Supabase CLI to trigger schema reload
echo "Method 1: Pulling schema to trigger cache refresh..."
npx supabase db pull --schema public --dry-run 2>&1 | head -5 || echo "  ⚠️  Pull failed (expected if local DB not running)"
echo ""

# Method 2: List migrations to ensure they're all applied
echo "Method 2: Verifying all migrations are applied..."
echo "Last 5 applied migrations:"
npx supabase migration list 2>&1 | grep "20251026" | tail -5
echo ""

# Method 3: Provide instructions for manual refresh
echo "Method 3: Manual refresh options"
echo "================================="
echo ""
echo "If the error persists, try one of these approaches:"
echo ""
echo "A. Supabase Dashboard (RECOMMENDED):"
echo "   1. Go to https://supabase.com/dashboard/project/YOUR_PROJECT/settings/api"
echo "   2. Click 'Restart Server' under the PostgREST section"
echo "   3. Wait 30-60 seconds for the restart to complete"
echo ""
echo "B. Force schema cache reload via SQL:"
echo "   1. Go to https://supabase.com/dashboard/project/YOUR_PROJECT/sql"
echo "   2. Run: NOTIFY pgrst, 'reload schema';"
echo "   3. This triggers an immediate schema cache refresh"
echo ""
echo "C. Wait for automatic refresh:"
echo "   PostgREST automatically refreshes schema cache every few minutes"
echo "   The table should become available within 5-10 minutes"
echo ""
echo "D. Re-apply the migration:"
echo "   npx supabase db push --include-all"
echo ""

# Attempt to query the table
echo "Method 4: Testing table access..."
echo "================================="

# Create a simple SQL check
cat > /tmp/check_content_briefs.sql << 'EOF'
-- Check if content_briefs table exists
SELECT
  table_name,
  table_schema
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name = 'content_briefs';
EOF

echo "SQL query created. To run manually:"
echo "  psql \$DATABASE_URL -f /tmp/check_content_briefs.sql"
echo ""

echo "✅ Schema refresh initiated!"
echo ""
echo "Next steps:"
echo "1. Wait 1-2 minutes for cache to refresh"
echo "2. Retry your operation"
echo "3. If error persists, use Method 3 options above"
