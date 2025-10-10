#!/bin/bash
# Test the actual onboarding flow locally to reproduce remote issues
# This uses the ANON key and goes through the API, just like the remote app

set -e

echo "🧪 Testing Onboarding Flow (mimicking remote environment)"
echo "=========================================================="
echo ""

# Supabase local URLs
SUPABASE_URL="http://127.0.0.1:54321"
ANON_KEY="sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH"

# Step 1: Create a test user and get auth token
echo "1️⃣  Creating test user and getting auth token..."
# Use a unique email each time to avoid conflicts
TEST_EMAIL="test-onboarding-$(date +%s)@example.com"
SIGNUP_RESPONSE=$(curl -s -X POST "${SUPABASE_URL}/auth/v1/signup" \
  -H "apikey: ${ANON_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "'"${TEST_EMAIL}"'",
    "password": "testpassword123",
    "data": {
      "full_name": "Test User"
    }
  }')

# Extract access token
ACCESS_TOKEN=$(echo $SIGNUP_RESPONSE | grep -o '"access_token":"[^"]*' | cut -d'"' -f4)

if [ -z "$ACCESS_TOKEN" ]; then
  echo "❌ Failed to create user or get token"
  echo "Response: $SIGNUP_RESPONSE"
  exit 1
fi

echo "   ✓ User created, access token obtained"
echo ""

# Step 2: Test organization creation through API (like onboarding does)
echo "2️⃣  Creating organization via API (mimicking onboarding)..."
ORG_RESPONSE=$(curl -s -X POST "http://localhost:3000/api/organizations" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d '{
    "name": "Test Organization",
    "slug": "test-org",
    "your_domain": "test.com"
  }')

echo "Response: $ORG_RESPONSE"
echo ""

# Check if successful
if echo "$ORG_RESPONSE" | grep -q '"success":true'; then
  echo "✅ TEST PASSED - Organization created successfully!"
  echo ""
  echo "This means the issue is NOT reproducible locally."
  echo "Remote DB might have different migrations applied."
else
  echo "❌ TEST FAILED - Same error as remote!"
  echo ""
  echo "Error reproduced locally. Fix needed."
  exit 1
fi
