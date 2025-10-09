#!/bin/bash
# Seed demo and admin users to remote Supabase database
#
# Usage:
#   1. Get your database connection string from Supabase Dashboard:
#      Settings > Database > Connection string (Transaction mode)
#   2. Run: ./scripts/seed-remote-users.sh "postgresql://postgres:[password]@[host]:5432/postgres"
#
# Or set SUPABASE_DB_URL environment variable:
#   export SUPABASE_DB_URL="postgresql://postgres:[password]@[host]:5432/postgres"
#   ./scripts/seed-remote-users.sh

set -e

# Get database URL from argument or environment variable
DB_URL="${1:-$SUPABASE_DB_URL}"

if [ -z "$DB_URL" ]; then
  echo "❌ Error: No database URL provided"
  echo ""
  echo "Usage:"
  echo "  ./scripts/seed-remote-users.sh \"postgresql://postgres:[password]@[host]:5432/postgres\""
  echo ""
  echo "Or set environment variable:"
  echo "  export SUPABASE_DB_URL=\"postgresql://postgres:[password]@[host]:5432/postgres\""
  echo "  ./scripts/seed-remote-users.sh"
  echo ""
  echo "Get your connection string from:"
  echo "  Supabase Dashboard > Settings > Database > Connection string (Transaction mode)"
  exit 1
fi

echo "🌱 Seeding users to remote database..."
echo ""

# Execute the seed script
psql "$DB_URL" -f scripts/seed-users.sql

echo ""
echo "✅ Remote users seeded successfully!"
echo ""
echo "You can now log in with:"
echo "  Admin: admin@geoapp.com / password123"
echo "  Demo:  demo@geoapp.com / password123"
