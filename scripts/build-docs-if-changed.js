#!/usr/bin/env node

/**
 * Conditional Documentation Build Script
 * 
 * Only builds documentation if:
 * 1. Files in documentation/ directory have changed, OR
 * 2. Built docs don't exist in public/docs/
 * 
 * This saves 30-60 seconds on most builds where docs haven't changed.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function checkDocsChanged() {
  try {
    // Check if we're in a git repository
    execSync('git rev-parse --git-dir', { stdio: 'ignore' });
    
    // Try multiple git diff strategies for Vercel compatibility
    let changedFiles = '';
    
    // Strategy 1: Compare with previous commit (if available)
    try {
      changedFiles = execSync('git diff --name-only HEAD~1 HEAD 2>/dev/null', { 
        encoding: 'utf-8',
        maxBuffer: 10 * 1024 * 1024 // 10MB buffer
      });
    } catch (e) {
      // Strategy 2: Check if this is the first commit or shallow clone
      // In Vercel, we can check against the base commit from CI
      try {
        // Vercel provides VERCEL_GIT_COMMIT_REF and VERCEL_GIT_PREVIOUS_SHA
        const baseSha = process.env.VERCEL_GIT_PREVIOUS_SHA || 'HEAD~1';
        changedFiles = execSync(`git diff --name-only ${baseSha} HEAD 2>/dev/null || echo ""`, {
          encoding: 'utf-8',
          maxBuffer: 10 * 1024 * 1024
        });
      } catch (e2) {
        // Strategy 3: If no git history available, check if docs build exists
        // This is safer than always building
        console.log('ℹ️  No git history available, checking if docs need rebuild');
        return false; // Will fall through to checkDocsExist check
      }
    }
    
    const files = changedFiles.split('\n').filter(Boolean);
    
    if (files.length === 0) {
      // No changed files detected, docs likely unchanged
      return false;
    }
    
    // Check if any documentation files changed (excluding node_modules and build)
    const docsChanged = files.some(file => {
      const normalized = file.replace(/\\/g, '/');
      return (
        normalized.startsWith('documentation/') &&
        !normalized.startsWith('documentation/node_modules/') &&
        !normalized.startsWith('documentation/build/') &&
        !normalized.startsWith('documentation/.next/') &&
        !normalized.includes('package-lock.json') &&
        !normalized.includes('.git')
      );
    });
    
    return docsChanged;
  } catch (error) {
    // If git check fails completely, don't assume docs changed
    // Instead, rely on checkDocsExist to determine if build is needed
    console.log('ℹ️  Git check unavailable, will check if docs exist');
    return false;
  }
}

function checkDocsExist() {
  // Check both public/docs (deployed) and documentation/build (source)
  // Vercel might cache documentation/build between builds
  const docsPublicPath = path.join(process.cwd(), 'public', 'docs', 'index.html');
  const docsBuildPath = path.join(process.cwd(), 'documentation', 'build', 'index.html');
  
  // If either exists, we can skip the build (docs are available)
  return fs.existsSync(docsPublicPath) || fs.existsSync(docsBuildPath);
}

function buildDocs() {
  console.log('📚 Building documentation...');
  try {
    execSync('npm run build:docs', { 
      stdio: 'inherit',
      cwd: process.cwd()
    });
    
    // Write flag file to indicate docs were built
    const flagPath = path.join(process.cwd(), '.docs-built');
    fs.writeFileSync(flagPath, 'true');
    
    console.log('✅ Documentation build complete');
  } catch (error) {
    console.error('❌ Documentation build failed:', error.message);
    process.exit(1);
  }
}

// Main logic
const docsChanged = checkDocsChanged();
const docsExist = checkDocsExist();
const flagPath = path.join(process.cwd(), '.docs-built');

if (docsChanged) {
  console.log('📝 Documentation files changed, building...');
  buildDocs();
} else if (!docsExist) {
  console.log('📦 Documentation not found, building...');
  buildDocs();
} else {
  console.log('⏭️  Skipping documentation build (no changes detected, docs exist)');
  console.log('   To force rebuild, run: npm run build:docs:force');
  
  // Remove flag file if it exists (docs weren't rebuilt)
  if (fs.existsSync(flagPath)) {
    fs.unlinkSync(flagPath);
  }
}

