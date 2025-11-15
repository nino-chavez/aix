# Build Performance Analysis & Optimization Plan

**Date**: 2025-12-15  
**Current Build Time**: ~2.5 minutes  
**Target Build Time**: <1 minute

---

## Current Build Process Analysis

### Build Script Breakdown

```json
"build": "npm run build:docs && npm run copy:docs && next build"
```

**Current Steps:**
1. `build:docs` → `cd documentation && npm install && npm run build`
   - **Time**: ~30-60 seconds
   - **Issue**: Runs `npm install` every time, even if dependencies unchanged
   - **Issue**: Builds Docusaurus docs on every app deployment
2. `copy:docs` → Copy built docs to `public/docs`
   - **Time**: ~2-5 seconds
3. `next build` → Next.js production build
   - **Time**: ~60-90 seconds
   - **Issue**: Includes TypeScript compilation, bundling, optimization

**Total**: ~2.5 minutes

---

## Bottlenecks Identified

### 1. Documentation Build on Every Deployment ⚠️ **MAJOR**

**Problem**: Building Docusaurus documentation on every app deployment, even when docs haven't changed.

**Impact**: 
- Adds 30-60 seconds to every build
- Unnecessary if documentation hasn't changed
- Documentation is already deployed separately to `aiq-docs` Vercel project

**Evidence**:
- Documentation build takes ~5 seconds locally (with cached node_modules)
- On Vercel, `npm install` in documentation/ adds significant time
- Docs are static and don't need to be rebuilt with every app change

### 2. No Build Caching for Documentation Dependencies ⚠️ **MAJOR**

**Problem**: `npm install` runs in `documentation/` directory on every build.

**Impact**:
- Vercel may cache root `node_modules` but not subdirectory `node_modules`
- Reinstalling Docusaurus dependencies every build
- Adds 20-40 seconds per build

### 3. Next.js Build Optimizations ⚠️ **MINOR**

**Current Optimizations**:
- ✅ `output: 'standalone'` - Reduces output size
- ✅ `modularizeImports` for Recharts - Better tree-shaking
- ✅ TypeScript/ESLint errors ignored during builds

**Potential Improvements**:
- Could enable SWC minification optimizations
- Could optimize image handling
- Could enable experimental features for faster builds

---

## Optimization Strategies

### Strategy 1: Conditional Documentation Build ⭐ **RECOMMENDED**

**Approach**: Only build docs if documentation files have changed.

**Implementation**:
```json
{
  "scripts": {
    "build": "npm run build:docs:conditional && npm run copy:docs && next build",
    "build:docs:conditional": "node scripts/build-docs-if-changed.js",
    "build:docs": "cd documentation && npm install && npm run build",
    "build:docs:force": "npm run build:docs"
  }
}
```

**Script**: `scripts/build-docs-if-changed.js`
```javascript
const { execSync } = require('child_process');
const fs = require('fs');

// Check if any files in documentation/ changed in last commit
const changedFiles = execSync('git diff --name-only HEAD~1 HEAD', { encoding: 'utf-8' });
const docsChanged = changedFiles.split('\n').some(file => 
  file.startsWith('documentation/') && 
  !file.startsWith('documentation/node_modules/') &&
  !file.startsWith('documentation/build/')
);

if (docsChanged || !fs.existsSync('public/docs/index.html')) {
  console.log('📚 Documentation changed or missing, building docs...');
  execSync('npm run build:docs', { stdio: 'inherit' });
} else {
  console.log('⏭️  Skipping documentation build (no changes detected)');
}
```

**Benefits**:
- Saves 30-60 seconds on most builds
- Only rebuilds when docs actually change
- Maintains functionality

**Drawback**:
- Requires git history (works on Vercel)
- First build after clearing cache will rebuild

---

### Strategy 2: Use Vercel Build Cache for Documentation ⭐ **RECOMMENDED**

**Approach**: Configure Vercel to cache `documentation/node_modules`.

**Implementation**: Add to `vercel.json`:
```json
{
  "buildCommand": "npm run build",
  "framework": "nextjs",
  "crons": [...],
  "build": {
    "env": {
      "SKIP_DOCS_BUILD": "false"
    }
  }
}
```

**Better**: Use Vercel's automatic caching + conditional build script.

**Benefits**:
- Vercel caches `node_modules` automatically
- Faster installs when dependencies unchanged
- Works with Strategy 1

---

### Strategy 3: Pre-build Documentation in CI/CD ⚠️ **ALTERNATIVE**

**Approach**: Build docs in GitHub Actions and commit to repo.

**Implementation**:
1. GitHub Action builds docs on push to `main`
2. Commits built docs to `public/docs/`
3. Vercel build skips docs build, just copies existing files

**Benefits**:
- Zero docs build time in Vercel
- Docs always up-to-date

**Drawbacks**:
- Adds complexity
- Bloats git repo with build artifacts
- Requires GitHub Actions setup

---

### Strategy 4: Separate Documentation Build Command ⚠️ **NOT RECOMMENDED**

**Approach**: Remove docs from main build, build separately.

**Current State**: Documentation is already deployed separately to `aiq-docs` Vercel project.

**Why Not Recommended**:
- Docs in `public/docs/` may be used by the main app
- Need to verify if docs are actually served from main app
- Could break existing functionality

---

### Strategy 5: Next.js Build Optimizations ⭐ **MINOR IMPROVEMENTS**

**Optimizations**:

1. **Enable SWC Minification** (already enabled by default in Next.js 15)

2. **Optimize Image Handling**:
```js
// next.config.js
images: {
  formats: ['image/avif', 'image/webp'],
  deviceSizes: [640, 750, 828, 1080, 1200],
  imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
}
```

3. **Enable Experimental Features** (if stable):
```js
experimental: {
  optimizePackageImports: ['recharts', 'lucide-react'],
}
```

**Expected Savings**: 5-10 seconds

---

## Recommended Implementation Plan

### Phase 1: Quick Wins (Immediate) ⚡

1. **Implement Conditional Documentation Build**
   - Create `scripts/build-docs-if-changed.js`
   - Update `package.json` build script
   - **Expected Savings**: 30-60 seconds

2. **Verify Vercel Caching**
   - Ensure `documentation/node_modules` is cached
   - Check build logs for cache hits
   - **Expected Savings**: 20-40 seconds (when cache hits)

**Total Expected Savings**: 50-100 seconds → **Build time: ~1-1.5 minutes**

### Phase 2: Further Optimizations (If Needed)

1. **Next.js Build Optimizations**
   - Add `optimizePackageImports`
   - Optimize image config
   - **Expected Savings**: 5-10 seconds

2. **Monitor and Measure**
   - Track build times after Phase 1
   - Identify remaining bottlenecks
   - **Target**: <1 minute

---

## Implementation Steps

### Step 1: Create Conditional Build Script

```bash
# Create scripts directory if it doesn't exist
mkdir -p scripts

# Create the conditional build script
# (See Strategy 1 for full script)
```

### Step 2: Update package.json

```json
{
  "scripts": {
    "build": "npm run build:docs:conditional && npm run copy:docs && next build",
    "build:docs:conditional": "node scripts/build-docs-if-changed.js",
    "build:docs": "cd documentation && npm install && npm run build",
    "build:docs:force": "npm run build:docs",
    "copy:docs": "mkdir -p public && rm -rf public/docs && cp -r documentation/build public/docs"
  }
}
```

### Step 3: Test Locally

```bash
# Test conditional build (should skip)
npm run build

# Force docs build
npm run build:docs:force && npm run copy:docs && npm run build
```

### Step 4: Deploy and Monitor

1. Commit changes
2. Push to trigger Vercel build
3. Check build logs for time savings
4. Verify docs still work

---

## Expected Results

### Before Optimization
- **Build Time**: ~2.5 minutes
- **Breakdown**:
  - Docs build: 30-60s
  - Copy docs: 2-5s
  - Next.js build: 60-90s
  - Other: 10-20s

### After Phase 1 Optimization
- **Build Time**: ~1-1.5 minutes
- **Breakdown**:
  - Docs build: 0-30s (conditional)
  - Copy docs: 2-5s
  - Next.js build: 60-90s
  - Other: 10-20s

### Target (After All Optimizations)
- **Build Time**: <1 minute
- **Breakdown**:
  - Docs build: 0s (cached/conditional)
  - Copy docs: 2-5s
  - Next.js build: 50-70s (optimized)
  - Other: 5-10s

---

## Monitoring & Validation

### Metrics to Track

1. **Build Duration** (from Vercel dashboard)
2. **Cache Hit Rate** (check build logs)
3. **Docs Build Frequency** (should be <10% of builds)

### Success Criteria

- ✅ Build time reduced by 40-60%
- ✅ Docs build skipped on 90%+ of deployments
- ✅ No functionality regressions
- ✅ Documentation still accessible

---

## Notes

- Documentation is already deployed separately to `aiq-docs` Vercel project
- Need to verify if `public/docs/` is actually used by main app
- If not used, could remove docs build entirely
- Conditional build script requires git history (available on Vercel)

---

## References

- [Vercel Build Cache Documentation](https://vercel.com/docs/concepts/builds/build-cache)
- [Next.js Build Optimization](https://nextjs.org/docs/app/building-your-application/optimizing)
- [Docusaurus Build Performance](https://docusaurus.io/docs/deployment#build-performance)

