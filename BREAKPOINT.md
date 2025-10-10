# Session Breakpoint - Onboarding RLS Investigation

**Date**: 2025-10-09
**Context**: Multiple dev sessions causing conflicts, need fresh start

## Current Issue

Organization creation failing during onboarding with RLS policy error:
```
{
  code: '42501',
  message: 'new row violates row-level security policy for table "organizations"'
}
```

## What We Discovered

1. **Testing Methodology Was Wrong**: We were testing locally with direct SQL (using postgres superuser), which doesn't reproduce the same conditions as remote (API + anon key + session auth)

2. **Created Proper Test Script**: `scripts/test-onboarding-flow.sh` - Uses curl to test via API with anon key, mimicking production environment

3. **Successfully Reproduced Error Locally**: After creating the proper test, we confirmed the error happens locally too when testing the right way

4. **Database Was Reset**: Ran `npx supabase db reset` to apply all migrations including:
   - Migration 20251029: Changed organizations INSERT policy from `TO authenticated` to `WITH CHECK (auth.uid() IS NOT NULL)`
   - Migration 20251028: Proper RLS fix using SECURITY DEFINER functions for organization_members

5. **Attempted Playwright Debugging**: Started creating Playwright test to see browser console + network + server logs, but test kept timing out (likely due to multiple dev sessions)

## Current State

- ✅ Local database reset with all migrations applied
- ✅ Test script created: `scripts/test-onboarding-flow.sh`
- ✅ Error reproduced locally (when testing properly)
- ✅ Users seeded: admin@geoapp.com / demo@geoapp.com (password: password123)
- ⚠️ Playwright test created but timing out: `__tests__/e2e/debug-onboarding.spec.ts`
- ⚠️ Multiple dev sessions may be causing port conflicts

## Files Modified This Session

### New Files
- `scripts/test-onboarding-flow.sh` - Proper test that mimics production (API + anon key)
- `__tests__/e2e/debug-onboarding.spec.ts` - Playwright test for debugging (incomplete)

### Modified Files
- `scripts/test-onboarding-flow.sh` - Changed port from 3000 to 3002, added unique email generation
- `playwright.config.ts` - Changed baseURL and webServer.url from port 3000 to 3002

### Database Migrations Applied
All migrations through 20251029 are now applied locally:
- 20251027: (BAD) Disabled RLS temporarily
- 20251028: (GOOD) Re-enabled RLS with proper SECURITY DEFINER functions
- 20251029: (GOOD) Fixed organizations INSERT policy to use `WITH CHECK (auth.uid() IS NOT NULL)`

## Next Steps After Fresh Start

1. **Kill All Dev Sessions**
   ```bash
   # Find and kill any running Next.js dev servers
   lsof -ti:3000,3002 | xargs kill -9

   # Kill any running Supabase instances
   npx supabase stop
   ```

2. **Start Clean**
   ```bash
   # Start Supabase
   npx supabase start

   # Verify database is ready
   npx supabase db reset

   # Seed users
   npm run seed:users

   # Start dev server (should get port 3000)
   npm run dev
   ```

3. **Run Proper Test**
   ```bash
   # This test uses API + anon key like production
   ./scripts/test-onboarding-flow.sh
   ```

4. **If Test Still Fails**: The error is real and needs investigation:
   - Check what auth context the API route receives
   - Verify the Supabase client in API route is using correct auth
   - Check if auth.uid() is returning NULL for some reason
   - May need to log the actual auth context in the API route

5. **If Test Passes**: Issue is only on remote:
   - Verify remote database has all migrations applied
   - Check if remote is using different Supabase config
   - Verify remote environment variables are correct

## Key Insight from User

User's critical feedback: **"i dont' understand why we keep running into an issue on remote db if we can't reproduce it locally"**

This led to discovering we weren't testing properly - we were using direct SQL instead of going through the API with session auth like production does.

## Files to Keep

- ✅ `scripts/test-onboarding-flow.sh` - Keep this, it's the proper way to test
- ✅ `scripts/seed-users.sql` - Keep this for seeding demo users
- ⚠️ `__tests__/e2e/debug-onboarding.spec.ts` - May need to fix or remove if causes issues

## Environment Notes

- Dev server running on port 3002 (port 3000 was taken)
- Supabase local: http://127.0.0.1:54321
- Anon key: `sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH`
- DB: postgresql://postgres:postgres@127.0.0.1:54322/postgres

## Test Command That Works

```bash
# This properly tests the onboarding flow
./scripts/test-onboarding-flow.sh
```

The script will:
1. Create a user via Supabase auth API (with anon key)
2. Get access token
3. Call POST /api/organizations with Bearer token
4. Show success or reproduce the RLS error

---

**Resume Point**: Start fresh with no conflicting sessions, run the test script, and if it still fails, add logging to the API route to see what's happening with auth.uid().
