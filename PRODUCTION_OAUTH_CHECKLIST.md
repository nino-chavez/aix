# Production OAuth Verification Checklist

**🚀 Deployment Status**: ✅ Complete
**Production URL**: https://aiq-9ycyw5h72-signal-x-studio-projects.vercel.app
**Vercel Project**: aiq

---

## Pre-Flight Checklist

Since you've already configured Google OAuth in both Google Cloud Console and Supabase, verify these settings:

### ✅ Google Cloud Console Configuration

1. **OAuth Client ID** (Web application type):
   - [ ] Authorized JavaScript origins includes:
     ```
     https://aiq-9ycyw5h72-signal-x-studio-projects.vercel.app
     https://aiq.signalx.studio (if custom domain configured)
     ```

   - [ ] Authorized redirect URIs includes:
     ```
     https://<your-supabase-project-ref>.supabase.co/auth/v1/callback
     https://aiq-9ycyw5h72-signal-x-studio-projects.vercel.app/auth/callback
     https://aiq.signalx.studio/auth/callback (if custom domain)
     ```

2. **OAuth Consent Screen**:
   - [ ] App name: AIQ - Answer Intelligence Quotient
   - [ ] User support email configured
   - [ ] Developer contact email configured
   - [ ] Scopes include: `email`, `profile`, `openid`

### ✅ Supabase Production Configuration

1. **Authentication → Providers → Google**:
   - [ ] Google provider is **Enabled**
   - [ ] Client ID matches Google Cloud Console
   - [ ] Client Secret matches Google Cloud Console
   - [ ] Callback URL shown (should be: `https://<project-ref>.supabase.co/auth/v1/callback`)

2. **Authentication → URL Configuration**:
   - [ ] Site URL: `https://aiq-9ycyw5h72-signal-x-studio-projects.vercel.app` (or custom domain)
   - [ ] Additional Redirect URLs includes all production URLs

3. **Authentication → Settings**:
   - [ ] Enable email confirmations: Recommended OFF for OAuth-only users
   - [ ] Enable sign ups: ON

### ✅ Vercel Environment Variables

Verify these are set in Vercel dashboard (Project Settings → Environment Variables):

**Required**:
- [ ] `NEXT_PUBLIC_SUPABASE_URL` - Your production Supabase URL
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Your production Supabase anon key
- [ ] `NEXT_PUBLIC_APP_URL` - Production app URL (https://aiq-...)
- [ ] `API_KEY_ENCRYPTION_SECRET` - Secure random string (32+ chars)

**Optional (LLM providers)**:
- [ ] `ANTHROPIC_API_KEY`
- [ ] `GOOGLE_AI_API_KEY`
- [ ] `OPENAI_API_KEY`

**Note**: Google OAuth credentials are NOT needed in Vercel env vars - they're configured in Supabase.

---

## Testing OAuth Flow

### Test 1: Basic OAuth Sign In

1. Visit: https://aiq-9ycyw5h72-signal-x-studio-projects.vercel.app/login
2. Click "Sign in with Google"
3. **Expected**: Redirect to Google consent screen
4. Authorize the app
5. **Expected**: Redirect to `/onboarding` page
6. **Expected**: User appears in Supabase Auth users table

**✅ Pass** / **❌ Fail**: ___________

**If Failed, Check**:
- Browser console for errors
- Network tab: `/auth/callback` request status
- Supabase Logs (Dashboard → Logs → Auth Logs)

### Test 2: User Profile Creation

1. After successful OAuth login
2. Go to Supabase Dashboard → Table Editor → `user_profiles`
3. **Expected**: New profile with:
   - `id` matching auth user ID
   - `full_name` from Google profile
   - `avatar_url` from Google profile (if provided)

**✅ Pass** / **❌ Fail**: ___________

### Test 3: Subsequent Logins

1. Sign out from AIQ
2. Visit `/login` again
3. Click "Sign in with Google"
4. **Expected**: Automatic sign-in (no consent screen)
5. **Expected**: Redirect to `/dashboard` (existing user)

**✅ Pass** / **❌ Fail**: ___________

### Test 4: New Organization Creation

1. After OAuth login as new user
2. Check `/onboarding` page loads
3. Complete onboarding (if implemented)
4. **Expected**: Organization created in `organizations` table
5. **Expected**: User is owner in `organization_members` table

**✅ Pass** / **❌ Fail**: ___________

---

## Common Production Issues

### Issue: "Redirect URI Mismatch"

**Symptoms**: Error message from Google after clicking "Sign in with Google"

**Cause**: Production callback URL not added to Google Cloud Console

**Fix**:
1. Get exact callback URL from Supabase Dashboard → Authentication → Providers → Google
2. Add to Google Cloud Console → Credentials → OAuth 2.0 Client IDs → Authorized redirect URIs
3. Format: `https://<project-ref>.supabase.co/auth/v1/callback`

### Issue: "Access Blocked: This app isn't verified"

**Symptoms**: Warning screen from Google before consent

**For Development/Testing**:
- Click "Advanced" → "Go to AIQ (unsafe)"
- Add yourself as test user in OAuth consent screen

**For Production**:
- Submit app for Google verification (if public)
- Or use "Internal" app type (Google Workspace only)

### Issue: User Profile Not Created

**Symptoms**: User exists in Auth but not in `user_profiles` table

**Check**:
1. Supabase Logs for errors during callback
2. Verify service role key is set (if using server-side profile creation)
3. Check RLS policies on `user_profiles` allow inserts

**Debug**:
```sql
-- In Supabase SQL Editor
SELECT * FROM auth.users WHERE email = 'test@example.com';
SELECT * FROM user_profiles WHERE id = '<user-id-from-above>';
```

### Issue: "Invalid Credentials" or Session Not Persisting

**Check**:
1. Verify `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel
2. Ensure they match your **production** Supabase project (not local)
3. Check browser cookies are enabled
4. Verify Supabase Site URL matches deployment URL

---

## Production URLs Reference

| Resource | URL |
|----------|-----|
| **AIQ Production** | https://aiq-9ycyw5h72-signal-x-studio-projects.vercel.app |
| **Vercel Dashboard** | https://vercel.com/signal-x-studio-projects/aiq |
| **Supabase Dashboard** | https://supabase.com/dashboard/project/[your-project-ref] |
| **Google Cloud Console** | https://console.cloud.google.com/apis/credentials |
| **Login Page** | https://aiq-9ycyw5h72-signal-x-studio-projects.vercel.app/login |
| **Onboarding** | https://aiq-9ycyw5h72-signal-x-studio-projects.vercel.app/onboarding |

---

## Security Verification

Before going fully public:

- [ ] HTTPS is enforced (Vercel does this automatically)
- [ ] Supabase RLS policies are enabled on all tables
- [ ] Service role key is stored securely (env var, not code)
- [ ] OAuth client secret is never exposed client-side
- [ ] Privacy policy URL added to OAuth consent screen
- [ ] Terms of service URL added to OAuth consent screen
- [ ] Error messages don't leak sensitive information

---

## Monitoring & Observability

After deployment, monitor:

1. **Supabase Auth Logs**:
   - Go to Dashboard → Logs → Auth Logs
   - Look for successful/failed OAuth attempts
   - Check for errors in user profile creation

2. **Vercel Logs**:
   - Go to Vercel Dashboard → Project → Logs
   - Filter by `/auth/callback` route
   - Check for runtime errors

3. **Google Cloud Console**:
   - APIs & Services → Credentials
   - Click on your OAuth 2.0 Client ID
   - No specific metrics, but verify config

4. **User Metrics**:
   - Track OAuth sign-ins vs email/password
   - Monitor drop-off rates at consent screen
   - Check user profile creation success rate

---

## Rollback Plan

If OAuth causes issues in production:

1. **Disable Google Provider**:
   - Supabase Dashboard → Authentication → Providers
   - Toggle Google **OFF**
   - Users can still sign in with email/password

2. **Revert Deployment**:
   ```bash
   vercel rollback
   ```

3. **Hide Google Button** (temporary fix):
   - Add feature flag in environment variables
   - Conditional rendering in LoginForm

---

## Custom Domain Setup (Optional)

If you want to use `aiq.signalx.studio`:

1. **Add domain in Vercel**:
   - Project Settings → Domains
   - Add `aiq.signalx.studio`
   - Configure DNS records

2. **Update Google Cloud Console**:
   - Add to Authorized JavaScript origins
   - Add to Authorized redirect URIs

3. **Update Supabase**:
   - Authentication → URL Configuration
   - Add to Additional Redirect URLs

4. **Update Environment Variables**:
   - `NEXT_PUBLIC_APP_URL=https://aiq.signalx.studio`

---

## Success Criteria ✅

OAuth is working correctly when:

- [ ] Users can sign in with Google without errors
- [ ] User profiles are created automatically
- [ ] Sessions persist across page reloads
- [ ] Returning users sign in automatically
- [ ] No errors in Supabase or Vercel logs
- [ ] OAuth flow completes in < 5 seconds

---

## Next Steps After Verification

Once OAuth is working:

1. **Analytics Setup**:
   - Track OAuth sign-in rate
   - Monitor conversion funnel (consent → onboarding → first query)
   - Set up alerts for auth failures

2. **Additional Providers** (optional):
   - GitHub OAuth
   - Microsoft OAuth
   - LinkedIn OAuth

3. **Enhanced Security**:
   - Enable MFA (Supabase Pro feature)
   - Implement session timeout policies
   - Add account linking for multiple providers

4. **User Experience**:
   - Pre-fill user data from OAuth profile
   - Show provider logo in account settings
   - Allow unlinking providers

---

**Deployment Time**: 2025-01-XX
**Deployed By**: Claude (via Claude Code)
**Status**: ✅ Ready for Testing

Test the OAuth flow and check off each item in this checklist!
