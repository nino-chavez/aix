# Google OAuth Setup Guide for AIQ

This guide walks you through setting up Google OAuth authentication for the AIQ application.

## Current Implementation Status ✅

The following code is **already implemented** and ready to use:

### Client-Side Implementation
- ✅ `signInWithGoogle()` function in [lib/auth/client-auth.ts](lib/auth/client-auth.ts:98-111)
- ✅ Google login button in [LoginForm.tsx](components/auth/LoginForm.tsx:131-157)
- ✅ Google login button in SignupForm.tsx
- ✅ OAuth callback handler in [app/(auth)/auth/callback/route.ts](app/(auth)/auth/callback/route.ts)
- ✅ User profile creation on OAuth signup

### What's Missing: Supabase Configuration

You need to configure the Google OAuth provider in your Supabase project dashboard.

---

## Step 1: Create Google OAuth Credentials

### 1.1 Go to Google Cloud Console
1. Navigate to https://console.cloud.google.com/
2. Select your project (or create a new one)
3. Enable the **Google+ API**:
   - Go to "APIs & Services" → "Library"
   - Search for "Google+ API"
   - Click "Enable"

### 1.2 Create OAuth 2.0 Credentials
1. Go to "APIs & Services" → "Credentials"
2. Click "+ CREATE CREDENTIALS" → "OAuth client ID"
3. Configure OAuth consent screen (if not done):
   - User Type: **External** (or Internal for Google Workspace)
   - App name: **AIQ - Answer Intelligence Quotient**
   - User support email: Your email
   - Developer contact: Your email
   - Scopes: Add `email` and `profile` (these are default)
   - Test users: Add your email for testing
   - Click "Save and Continue"

4. Create OAuth Client ID:
   - Application type: **Web application**
   - Name: **AIQ Production**
   - Authorized JavaScript origins:
     ```
     http://localhost:3000
     https://aiq.signalx.studio
     ```
   - Authorized redirect URIs:
     ```
     http://localhost:3000/auth/callback
     https://aiq.signalx.studio/auth/callback
     https://<your-supabase-project-ref>.supabase.co/auth/v1/callback
     ```
   - Click "Create"

### 1.3 Save Your Credentials
You'll receive:
- **Client ID**: `123456789-abc123.apps.googleusercontent.com`
- **Client Secret**: `GOCSPX-abc123xyz...`

**⚠️ Keep these safe! You'll need them in the next step.**

---

## Step 2: Configure Supabase

### 2.1 Access Supabase Dashboard
1. Go to https://supabase.com/dashboard
2. Select your AIQ project
3. Navigate to **Authentication** → **Providers**

### 2.2 Enable Google Provider
1. Find "Google" in the provider list
2. Toggle it **ON**
3. Enter your credentials:
   - **Client ID**: Paste from Google Cloud Console
   - **Client Secret**: Paste from Google Cloud Console
4. Click **Save**

### 2.3 Get Supabase Callback URL
The callback URL should be:
```
https://<your-project-ref>.supabase.co/auth/v1/callback
```

Replace `<your-project-ref>` with your actual Supabase project reference.

### 2.4 Verify Configuration
1. In Supabase dashboard, check that Google provider shows as **Enabled**
2. Note the callback URL provided by Supabase
3. Verify this callback URL is added to Google Cloud Console (Step 1.2)

---

## Step 3: Update Environment Variables (if needed)

Your `.env.local` should already have:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key

# Application
NEXT_PUBLIC_APP_URL=http://localhost:3000  # or https://aiq.signalx.studio for production
```

**No additional environment variables needed** - OAuth configuration is stored in Supabase.

---

## Step 4: Test OAuth Flow

### 4.1 Local Testing
1. Start your development server:
   ```bash
   npm run dev
   ```

2. Navigate to http://localhost:3000/login

3. Click "Sign in with Google"

4. You should be redirected to Google's consent screen

5. After authorizing, you should be redirected back to `/onboarding`

6. Check Supabase Authentication dashboard to verify user was created

### 4.2 Verify User Profile Creation
After successful OAuth login:

1. Go to Supabase dashboard → Table Editor
2. Check `user_profiles` table
3. Verify a profile was created with:
   - `id` matching the auth user ID
   - `full_name` from Google profile
   - `avatar_url` from Google profile (if provided)

### 4.3 Check for Errors
If login fails, check:

1. **Browser Console**:
   - Any JavaScript errors?
   - Network tab: Check `/auth/callback` request

2. **Supabase Logs** (Dashboard → Logs):
   - Authentication errors
   - Database errors

3. **Google Cloud Console** (APIs & Services → Credentials):
   - Verify redirect URIs match exactly
   - Check OAuth consent screen status

---

## Common Issues & Solutions

### Issue: "Redirect URI Mismatch"
**Cause**: Google redirect URI doesn't match Supabase callback URL

**Solution**:
1. Get exact callback URL from Supabase dashboard
2. Add it to Google Cloud Console → Authorized redirect URIs
3. Format: `https://<project-ref>.supabase.co/auth/v1/callback`

### Issue: "Access Blocked: This app isn't verified"
**Cause**: Google OAuth consent screen not verified (normal for development)

**Solution**:
1. For development: Click "Advanced" → "Go to AIQ (unsafe)"
2. For production: Submit app for verification (if needed for public use)
3. Alternative: Use Internal app type (Google Workspace only)

### Issue: "User profile not created"
**Cause**: Database permissions or RLS policy issue

**Solution**:
1. Check `user_profiles` RLS policies allow inserts
2. Verify service role key is set correctly
3. Check callback handler logs for errors

### Issue: "Email already exists"
**Cause**: User signed up with email/password, now trying OAuth with same email

**Solution**:
This is expected behavior. Supabase will:
- Link the OAuth provider to existing account
- User can now sign in with either method

---

## Security Checklist ✅

Before deploying to production:

- [ ] Google OAuth Client Secret is kept secure (never committed to git)
- [ ] Redirect URIs only include your actual domains (no wildcards)
- [ ] OAuth consent screen has privacy policy and terms of service URLs
- [ ] Supabase RLS policies are enabled for `user_profiles` table
- [ ] Service role key is stored securely (environment variable, not code)
- [ ] SSL/HTTPS is enabled for production domain

---

## OAuth Flow Diagram

```
┌─────────┐                                      ┌──────────┐
│  User   │                                      │  Google  │
└────┬────┘                                      └─────┬────┘
     │                                                 │
     │ 1. Click "Sign in with Google"                 │
     ├──────────────────────────────────────────────> │
     │                                                 │
     │ 2. Redirect to Google consent screen           │
     │ <──────────────────────────────────────────────┤
     │                                                 │
     │ 3. User authorizes app                         │
     ├──────────────────────────────────────────────> │
     │                                                 │
     │ 4. Redirect to Supabase with auth code         │
     │ <──────────────────────────────────────────────┤
     │                                                 │
     ▼                                                 │
┌─────────────┐                                       │
│  Supabase   │                                       │
└──────┬──────┘                                       │
       │                                              │
       │ 5. Exchange code for tokens                 │
       ├─────────────────────────────────────────────>│
       │                                              │
       │ 6. Return user info & tokens                │
       │<─────────────────────────────────────────────┤
       │                                              │
       │ 7. Create session                            │
       │                                              │
       │ 8. Redirect to /auth/callback                │
       ▼                                              │
┌──────────────┐                                      │
│  AIQ App     │                                      │
└──────┬───────┘                                      │
       │                                              │
       │ 9. ensureUserProfile() creates profile       │
       │    in user_profiles table                    │
       │                                              │
       │ 10. Redirect to /onboarding                  │
       ▼                                              │
┌──────────────┐
│  Onboarding  │
└──────────────┘
```

---

## Code Reference

### Client-Side: Sign in with Google
```typescript
// lib/auth/client-auth.ts
export async function signInWithGoogle(): Promise<{
  error: Error | null;
}> {
  const supabase = getSupabaseClient();

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  });

  return { error };
}
```

### Server-Side: Callback Handler
```typescript
// app/(auth)/auth/callback/route.ts
export async function GET(request: NextRequest) {
  const code = requestUrl.searchParams.get('code');

  if (code) {
    const supabase = createServerClient(/* ... */);
    const { data } = await supabase.auth.exchangeCodeForSession(code);

    // Create user profile
    if (data.user) {
      await ensureUserProfile(data.user);
    }
  }

  return NextResponse.redirect(new URL('/onboarding', request.url));
}
```

### UI: Google Login Button
```tsx
// components/auth/LoginForm.tsx
<Button
  type="button"
  variant="outline"
  onClick={handleGoogleSignIn}
  disabled={loading}
>
  <GoogleIcon />
  Sign in with Google
</Button>
```

---

## Production Deployment Checklist

When deploying to production (Vercel):

1. **Update Google Cloud Console**:
   - Add production domain to Authorized JavaScript origins:
     ```
     https://aiq.signalx.studio
     ```
   - Add production callback to Authorized redirect URIs:
     ```
     https://aiq.signalx.studio/auth/callback
     https://<supabase-ref>.supabase.co/auth/v1/callback
     ```

2. **Update Vercel Environment Variables**:
   ```bash
   NEXT_PUBLIC_APP_URL=https://aiq.signalx.studio
   ```

3. **Verify Supabase Configuration**:
   - Ensure Google provider is enabled
   - Test OAuth flow on production domain

4. **Test End-to-End**:
   - Visit https://aiq.signalx.studio/login
   - Click "Sign in with Google"
   - Verify successful authentication
   - Check user profile creation in Supabase

---

## Additional Features (Optional)

### Add More OAuth Providers
The same pattern works for:
- GitHub: `signInWithOAuth({ provider: 'github' })`
- Microsoft: `signInWithOAuth({ provider: 'azure' })`
- LinkedIn: `signInWithOAuth({ provider: 'linkedin' })`

### Customize OAuth Scopes
```typescript
await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    scopes: 'email profile',
    queryParams: {
      access_type: 'offline',
      prompt: 'consent',
    },
  },
});
```

### Link Multiple Providers
Users can link multiple OAuth providers to one account:
```typescript
await supabase.auth.linkIdentity({
  provider: 'github',
});
```

---

## Support & Resources

- **Supabase OAuth Docs**: https://supabase.com/docs/guides/auth/social-login/auth-google
- **Google OAuth Docs**: https://developers.google.com/identity/protocols/oauth2
- **AIQ Codebase**: See files referenced throughout this guide

---

## Quick Start (TL;DR)

1. **Google Cloud Console**:
   - Create OAuth client ID
   - Add redirect URI: `https://<supabase-ref>.supabase.co/auth/v1/callback`
   - Copy Client ID & Secret

2. **Supabase Dashboard**:
   - Go to Authentication → Providers
   - Enable Google
   - Paste Client ID & Secret
   - Save

3. **Test**:
   - Visit http://localhost:3000/login
   - Click "Sign in with Google"
   - Authorize app
   - Verify redirect to `/onboarding`

That's it! Your Google OAuth is now configured. 🎉

---

**Document Version**: 1.0
**Last Updated**: January 2025
**Status**: Ready for Implementation
