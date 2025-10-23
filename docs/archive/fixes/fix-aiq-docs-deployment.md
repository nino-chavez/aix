# Fix AIQ Documentation Deployment

## Current Problem

The `aiq-docs` Vercel project is building the Next.js app instead of the Docusaurus documentation, causing this error:

```
Error: The file "/vercel/path0/build/routes-manifest.json" couldn't be found.
```

## Why This Happens

Even though Root Directory is set to `documentation` in the Vercel dashboard, the build is still using the repository root. This can happen if:

1. The setting wasn't saved properly
2. The cached build configuration is stale
3. The deployment was triggered before the setting took effect

## Step-by-Step Fix

### 1. Verify Root Directory Setting

Go to: Vercel Dashboard → `aiq-docs` project → Settings → General → Root Directory

**Current setting should be:** `documentation`

If it's not `documentation`, enter it and click **Save**.

### 2. Clear Build Cache

After saving the Root Directory:

1. Go to: Settings → General
2. Scroll to bottom
3. Click **"Clear Build Cache & Redeploy"**

This ensures Vercel doesn't use cached configuration from previous builds.

### 3. Trigger Fresh Deployment

Option A - Redeploy from Dashboard:
1. Go to: Deployments tab
2. Find the latest deployment
3. Click the **"..."** menu
4. Select **"Redeploy"**
5. Check **"Use existing Build Cache"** = **OFF**
6. Click **"Redeploy"**

Option B - Push a commit:
1. Make a small change (add a comment to any docs file)
2. Commit and push to `main` branch
3. Let Vercel auto-deploy

### 4. Verify Build Logs

After redeployment, check the build logs. You should see:

**✅ CORRECT (Docusaurus):**
```bash
Running "install" command: `npm install`...
# Should install Docusaurus packages

Running "build" command: `npm run build`...
# Should run: docusaurus build

# Should output to: /vercel/path0/build/
```

**❌ WRONG (Next.js):**
```bash
Detected Next.js version: 15.5.4
Running "next build"
```

If you still see "Next.js" in the logs, the Root Directory setting didn't take effect.

### 5. Alternative: Explicit Build Configuration

If the Root Directory setting still doesn't work, you can override it in `documentation/vercel.json`:

**Current `documentation/vercel.json`:**
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "build",
  "installCommand": "npm install",
  "framework": null,
  "rewrites": [
    {
      "source": "/:path*",
      "destination": "/:path*"
    }
  ]
}
```

**No changes needed** - this is already correct.

## How to Confirm Success

### ✅ Successful Deployment Checklist:

1. **Build logs show Docusaurus build** (not Next.js)
2. **No error about routes-manifest.json**
3. **Deployment succeeds** with green checkmark
4. **Visit the docs URL:** `https://aiq-docs.vercel.app`
5. **Docs site loads** with Docusaurus UI
6. **Test proxy:** Visit `https://aiq.signalx.studio/docs`
   - Should redirect to `https://aiq-docs.vercel.app/docs`
   - Should show documentation

### 🔍 What You Should See:

**Production Deployment Success:**
```
✓ Generating static pages
✓ Build completed successfully
✓ Deployment ready

Domain: aiq-docs.vercel.app
Status: Ready
```

**Documentation accessible at:**
- Direct: `https://aiq-docs.vercel.app`
- Proxied: `https://aiq.signalx.studio/docs`

## Troubleshooting

### Issue: Root Directory setting not saving

**Solution:** Try setting it via Vercel CLI:

```bash
cd /Users/nino/Workspace/02-local-dev/apps/aiq/documentation
vercel --prod
# When prompted, select the aiq-docs project
```

### Issue: Still building Next.js after setting Root Directory

**Possible causes:**

1. **Wrong project selected:** Make sure you're in the `aiq-docs` project, NOT the `aiq` project
2. **Cached configuration:** Clear build cache (see Step 2 above)
3. **GitHub integration issue:** Disconnect and reconnect GitHub integration

**Nuclear option - Delete and recreate project:**

1. Go to: Settings → General → Delete Project
2. Create new project: Import from GitHub → `signal-x-studio/aiq`
3. **IMPORTANT:** Set Root Directory to `documentation` BEFORE first deployment
4. Deploy

### Issue: Domain shows 404 or blank page

1. Check that `documentation/build/` folder contains files after build
2. Verify `outputDirectory: "build"` in `documentation/vercel.json`
3. Check Docusaurus `baseUrl` in `docusaurus.config.ts`:
   ```typescript
   baseUrl: '/docs/', // Should match the path structure
   ```

## Expected File Structure

After successful build, Vercel should have:

```
/vercel/path0/              (Repository root - aiq)
├── documentation/          (Root Directory for aiq-docs project)
│   ├── build/             (Docusaurus output - ✅ THIS is what Vercel serves)
│   │   ├── index.html
│   │   ├── docs/
│   │   └── ...
│   ├── docs/              (Source files)
│   ├── package.json
│   ├── docusaurus.config.ts
│   └── vercel.json
├── app/                   (Next.js - should be ignored)
├── package.json           (Next.js - should be ignored)
└── ...
```

## Success Criteria

✅ Build logs show Docusaurus build (not Next.js)
✅ No routes-manifest.json error
✅ Deployment succeeds
✅ `aiq-docs.vercel.app` loads documentation
✅ `aiq.signalx.studio/docs` proxies to docs site

---

## Quick Checklist

- [ ] Root Directory set to `documentation` in Vercel dashboard
- [ ] Setting **saved** (clicked Save button)
- [ ] Build cache cleared
- [ ] Fresh deployment triggered
- [ ] Build logs show **Docusaurus** (not Next.js)
- [ ] Deployment **succeeds** (no errors)
- [ ] Documentation site **accessible**
- [ ] Proxy from main app **works**

---

If you're still having issues after following all these steps, the problem may be with how the Vercel project is linked to the GitHub repository. In that case, I recommend deleting and recreating the `aiq-docs` Vercel project with the Root Directory set from the start.
