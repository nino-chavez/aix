# OAuth Redirect Fix - Production Issue

## Problem

After clicking "Sign in with Google" on production, the OAuth flow is redirecting back to `localhost:3000` instead of the production URL, causing this error:

```
Cannot find module './4996.js'
```

This happens because:
1. Google redirects to Supabase callback: ✅ Working
2. Supabase redirects to `site_url` which is set to localhost: ❌ Wrong

## Solution

Update the **Site URL** in Supabase production dashboard:

### Step 1: Update Supabase Site URL

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your AIQ project
3. Navigate to **Authentication** → **URL Configuration**
4. Update **Site URL** to:
   ```
   https://aiq-9ycyw5h72-signal-x-studio-projects.vercel.app
   ```
   (Or your custom domain if configured)

5. In **Redirect URLs**, add:
   ```
   https://aiq-9ycyw5h72-signal-x-studio-projects.vercel.app/**
   ```

6. Click **Save**

### Step 2: Verify Google Cloud Console

Ensure your production callback is in Google Cloud Console:

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Click on your OAuth 2.0 Client ID
3. Under "Authorized redirect URIs", verify these exist:
   ```
   https://<your-supabase-ref>.supabase.co/auth/v1/callback
   https://aiq-9ycyw5h72-signal-x-studio-projects.vercel.app/auth/callback
   ```

### Step 3: Test Again

1. Visit: https://aiq-9ycyw5h72-signal-x-studio-projects.vercel.app/login
2. Click "Sign in with Google"
3. Authorize
4. **Expected**: Redirect to https://aiq-9ycyw5h72.../onboarding (not localhost)

---

## Why This Happened

The `site_url` in Supabase is used as the default redirect after authentication. When not explicitly set, it defaults to the value in your Supabase project settings, which was likely configured during local development.

## Environment Variables (Informational)

For reference, your Vercel production should have:

```bash
NEXT_PUBLIC_APP_URL=https://aiq-9ycyw5h72-signal-x-studio-projects.vercel.app
```

But Supabase doesn't read this - the Site URL must be configured in the Supabase dashboard itself.

---

## Custom Domain (Future)

If you configure `aiq.signalx.studio` as a custom domain:

1. **Vercel**: Add domain in Project Settings → Domains
2. **Supabase Site URL**: Update to `https://aiq.signalx.studio`
3. **Google OAuth**: Add `https://aiq.signalx.studio/auth/callback` to redirect URIs
4. **Supabase Redirect URLs**: Add `https://aiq.signalx.studio/**`

---

## Quick Checklist

- [ ] Supabase Site URL set to production URL (not localhost)
- [ ] Supabase Redirect URLs includes production URL with wildcard
- [ ] Google OAuth redirect URIs include Supabase callback URL
- [ ] Google OAuth redirect URIs include production app callback
- [ ] Test OAuth flow on production
- [ ] Verify redirect goes to production, not localhost

---

**Status**: Needs Supabase dashboard configuration update
**Impact**: All OAuth logins will fail until Site URL is corrected
**Fix Time**: 2 minutes
