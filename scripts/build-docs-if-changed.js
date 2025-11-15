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
    
    // Get changed files from last commit
    const changedFiles = execSync('git diff --name-only HEAD~1 HEAD 2>/dev/null || echo ""', { 
      encoding: 'utf-8' 
    });
    
    const files = changedFiles.split('\n').filter(Boolean);
    
    // Check if any documentation files changed (excluding node_modules and build)
    const docsChanged = files.some(file => {
      const normalized = file.replace(/\\/g, '/');
      return (
        normalized.startsWith('documentation/') &&
        !normalized.startsWith('documentation/node_modules/') &&
        !normalized.startsWith('documentation/build/') &&
        !normalized.startsWith('documentation/.next/')
      );
    });
    
    return docsChanged;
  } catch (error) {
    // If git check fails, assume docs changed to be safe
    console.warn('⚠️  Could not check git history, will build docs to be safe');
    return true;
  }
}

function checkDocsExist() {
  const docsIndexPath = path.join(process.cwd(), 'public', 'docs', 'index.html');
  return fs.existsSync(docsIndexPath);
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

