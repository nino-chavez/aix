# Google OAuth Quick Start - AIQ

**⏱️ Time Required**: 10 minutes
**💡 Status**: Code ready, configuration needed

---

## What's Already Done ✅

All the code for Google OAuth is **already implemented**:

- ✅ Sign in button with Google logo
- ✅ OAuth redirect flow
- ✅ User profile creation on signup
- ✅ Session management
- ✅ Supabase local config updated

**You just need to configure the credentials!**

---

## Quick Setup Steps

### 1️⃣ Get Google OAuth Credentials (5 min)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create/select a project
3. Enable **Google+ API** (APIs & Services → Library)
4. Create OAuth Client ID (APIs & Services → Credentials):
   - Type: **Web application**
   - Authorized JavaScript origins:
     ```
     http://localhost:3000
     ```
   - Authorized redirect URIs:
     ```
     http://localhost:3000/auth/callback
     http://localhost:54321/auth/v1/callback
     ```
   - Save **Client ID** and **Client Secret**

### 2️⃣ Add to Local Environment (1 min)

Add to your `.env.local` file:

```bash
# Google OAuth (Local Development)
GOOGLE_OAUTH_CLIENT_ID=123456789-abc123.apps.googleusercontent.com
GOOGLE_OAUTH_CLIENT_SECRET=GOCSPX-your_secret_here
```

### 3️⃣ Test It Out (1 min)

```bash
# Restart Supabase (to pick up new OAuth config)
npx supabase stop
npx supabase start

# Start Next.js
npm run dev

# Visit http://localhost:3000/login
# Click "Sign in with Google"
# 🎉 Done!
```

---

## Production Setup (Supabase Dashboard)

For your **production** Supabase project (not local):

1. **Supabase Dashboard** → Authentication → Providers
2. Enable **Google**
3. Enter:
   - **Client ID**: (from Google Cloud Console)
   - **Client Secret**: (from Google Cloud Console)
4. In Google Cloud Console, add production callback:
   ```
   https://<your-project-ref>.supabase.co/auth/v1/callback
   https://aiq.signalx.studio/auth/callback
   ```

---

## Troubleshooting

### "Redirect URI mismatch"
✅ **Fix**: Add `http://localhost:54321/auth/v1/callback` to Google Cloud Console

### "OAuth not working locally"
✅ **Fix**: Make sure you restarted Supabase after adding env vars:
```bash
npx supabase stop && npx supabase start
```

### "User profile not created"
✅ **Fix**: This is handled automatically in the callback handler. Check Supabase logs.

---

## What Happens When User Signs In?

1. **User clicks "Sign in with Google"**
2. **Redirected to Google** → User authorizes
3. **Google redirects back** with auth code
4. **Supabase exchanges code** for session
5. **AIQ creates user profile** in `user_profiles` table
6. **User redirected** to `/onboarding`

---

## Files Modified

| File | Change |
|------|--------|
| `supabase/config.toml` | Added `[auth.external.google]` config |
| `.env.example` | Added OAuth env var examples |
| `GOOGLE_OAUTH_SETUP.md` | Full setup documentation |

**No code changes needed** - OAuth code was already implemented!

---

## Testing Checklist

- [ ] Google OAuth client created in Google Cloud Console
- [ ] Redirect URIs configured (localhost + Supabase)
- [ ] Environment variables added to `.env.local`
- [ ] Supabase restarted (`npx supabase stop && start`)
- [ ] Clicked "Sign in with Google" at `/login`
- [ ] Successfully redirected to `/onboarding`
- [ ] User profile created in `user_profiles` table

---

## Next Steps

After OAuth is working:

1. **Add more providers** (GitHub, Microsoft, etc.)
2. **Customize OAuth scopes** (if needed)
3. **Test production deployment**
4. **Enable MFA** (optional)

---

## Support

- **Full docs**: See `GOOGLE_OAUTH_SETUP.md`
- **Supabase OAuth docs**: https://supabase.com/docs/guides/auth/social-login/auth-google
- **Code reference**:
  - Client: [lib/auth/client-auth.ts](lib/auth/client-auth.ts:98-111)
  - Server: [app/(auth)/auth/callback/route.ts](app/(auth)/auth/callback/route.ts)

---

**That's it!** 🎉 Once you add the credentials, Google OAuth will work immediately.
