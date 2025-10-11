# Vercel Deployment Guide for AIQ

This repository contains **two separate applications** that need to be deployed independently:

1. **AIQ App** (Next.js) - Main application
2. **AIQ Documentation** (Docusaurus) - Documentation site

---

## 1. AIQ App Deployment

**Vercel Project Name:** `aiq` (or your main project)

### Project Settings (Vercel Dashboard)

- **Framework Preset:** Next.js
- **Root Directory:** `apps/clear-cite` (or leave as `.` if this is the repo root)
- **Build Command:** `next build` (automatically detected)
- **Output Directory:** `.next` (automatically detected)
- **Install Command:** `npm install` (automatically detected)

### Configuration Files

✅ **Already configured in the repository:**

- `vercel.json` - Specifies Next.js framework and cron jobs
- `.vercelignore` - Excludes `documentation/` folder from AIQ app builds

### Environment Variables (Required)

Set these in Vercel Dashboard → Settings → Environment Variables:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Database
DATABASE_URL=your_supabase_database_connection_string

# Google OAuth (Production)
GOOGLE_OAUTH_CLIENT_ID=your_google_oauth_client_id
GOOGLE_OAUTH_CLIENT_SECRET=your_google_oauth_client_secret

# Email (Optional)
RESEND_API_KEY=your_resend_api_key

# LLM Provider API Keys (Fallback keys for free tier)
OPENAI_API_KEY=your_openai_api_key
ANTHROPIC_API_KEY=your_anthropic_api_key
GOOGLE_AI_API_KEY=your_google_ai_api_key

# Encryption (Required for API key storage)
ENCRYPTION_KEY=your_32_character_encryption_key
```

---

## 2. AIQ Documentation Deployment

**Vercel Project Name:** `aiq-docs` (separate project)

### Project Settings (Vercel Dashboard)

⚠️ **CRITICAL:** The documentation must be deployed from the `documentation/` subdirectory.

**Settings to configure in Vercel Dashboard → Settings → General:**

1. **Root Directory:** `apps/clear-cite/documentation`
   - ⚠️ **This is the most important setting!**
   - This tells Vercel to treat `documentation/` as the project root
   - Without this, Vercel tries to build the Next.js app instead

2. **Framework Preset:** Other (or leave as detected)
   - Docusaurus is built with standard Node.js commands

3. **Build Command:** `npm run build`
   - Defined in `documentation/package.json`
   - Runs `docusaurus build`

4. **Output Directory:** `build`
   - Docusaurus outputs to `build/` directory
   - Already specified in `documentation/vercel.json`

5. **Install Command:** `npm install`
   - Standard npm install

### Configuration Files

✅ **Already configured in `documentation/` folder:**

- `documentation/vercel.json`:
  ```json
  {
    "buildCommand": "npm run build",
    "outputDirectory": "build",
    "installCommand": "npm install",
    "framework": null
  }
  ```

- `documentation/package.json`:
  ```json
  {
    "scripts": {
      "build": "docusaurus build",
      "start": "docusaurus start"
    }
  }
  ```

### Environment Variables

The documentation site doesn't require environment variables unless you add features that need them (analytics, search, etc.).

---

## How to Fix Current Deployment Error

The error you're seeing:

```
Error: The file "/vercel/path0/build/routes-manifest.json" couldn't be found.
```

This happens because the `aiq-docs` Vercel project is building from the wrong directory (root instead of `documentation/`).

### Steps to Fix:

1. **Go to Vercel Dashboard**
2. **Select the `aiq-docs` project**
3. **Go to Settings → General**
4. **Scroll to "Root Directory"**
5. **Click "Edit"**
6. **Enter:** `apps/clear-cite/documentation` (or just `documentation` if repo root is `apps/clear-cite`)
7. **Click "Save"**
8. **Redeploy** (Settings → Deployments → ... → Redeploy)

---

## Deployment Workflow

### Main AIQ App
- Deploys automatically on push to `main` branch
- Production URL: `https://aiq.signalx.studio`
- Vercel URL: `https://aiq-<project-id>.vercel.app`
- Uses root `vercel.json` configuration
- Excludes `documentation/` folder via `.vercelignore`

### Documentation Site
- Deploys automatically on push to `main` branch
- Accessible at: `https://aiq.signalx.studio/docs` (proxied via Next.js rewrites)
- Separate deployment: `https://aiq-docs.vercel.app`
- Uses `documentation/vercel.json` configuration
- **Must have Root Directory set to `documentation/` in Vercel dashboard**

---

## Next.js Rewrites for /docs Routes

The main AIQ app has rewrites configured to proxy `/docs` routes to the separate documentation deployment:

**In `next.config.js`:**
```javascript
async rewrites() {
  return [
    {
      source: '/docs',
      destination: 'https://aiq-docs.vercel.app/docs',
    },
    {
      source: '/docs/:path*',
      destination: 'https://aiq-docs.vercel.app/docs/:path*',
    },
  ];
}
```

This allows users to access documentation at `https://aiq.signalx.studio/docs` while the docs are actually deployed separately at `https://aiq-docs.vercel.app`.

---

## Verification Checklist

### AIQ App (Next.js)
- [ ] Root Directory: `.` or `apps/clear-cite`
- [ ] Framework: Next.js (auto-detected)
- [ ] All environment variables configured
- [ ] Deployment succeeds
- [ ] App loads at production URL
- [ ] Google OAuth works in production
- [ ] Speed Insights data appears in dashboard

### AIQ Documentation (Docusaurus)
- [ ] Root Directory: `apps/clear-cite/documentation` or `documentation`
- [ ] Build Command: `npm run build`
- [ ] Output Directory: `build`
- [ ] Deployment succeeds
- [ ] Docs site loads at production URL
- [ ] All documentation pages accessible
- [ ] Search functionality works (if enabled)

---

## Troubleshooting

### Issue: "No Output Directory named 'build' found"
**Cause:** Main AIQ app is trying to use Docusaurus config
**Fix:** Add `"framework": "nextjs"` to root `vercel.json` ✅ Already done

### Issue: "routes-manifest.json couldn't be found"
**Cause:** Documentation project is building from wrong directory
**Fix:** Set Root Directory to `documentation/` in Vercel dashboard settings

### Issue: Both projects deploying on every commit
**Solution:** This is expected. Both deploy independently:
- AIQ app uses root config, ignores `documentation/`
- Docs project uses `documentation/` as root

### Issue: /docs routes not working on main app
**Fix:** Update rewrite destination URLs in `next.config.js` to match actual docs deployment URL

---

## Questions?

If you encounter issues:
1. Check Vercel deployment logs for specific errors
2. Verify Root Directory setting for docs project
3. Ensure all environment variables are set for main app
4. Check that both `vercel.json` files are correct
