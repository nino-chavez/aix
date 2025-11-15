#!/usr/bin/env node

/**
 * Conditional Documentation Copy Script
 * 
 * Only copies documentation if it was rebuilt (indicated by .docs-built flag).
 * This saves 1-2 seconds when docs weren't rebuilt.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const flagPath = path.join(process.cwd(), '.docs-built');
const docsBuildPath = path.join(process.cwd(), 'documentation', 'build');
const docsPublicPath = path.join(process.cwd(), 'public', 'docs');

// Check if docs were built
const docsWereBuilt = fs.existsSync(flagPath);

if (!docsWereBuilt) {
  console.log('⏭️  Skipping docs copy (docs were not rebuilt)');
  process.exit(0);
}

// Check if docs build output exists
if (!fs.existsSync(docsBuildPath)) {
  console.warn('⚠️  Documentation build output not found, skipping copy');
  process.exit(0);
}

console.log('📋 Copying documentation to public/docs...');

try {
  // Ensure public directory exists
  execSync('mkdir -p public', { stdio: 'ignore' });
  
  // Remove old docs
  if (fs.existsSync(docsPublicPath)) {
    execSync(`rm -rf "${docsPublicPath}"`, { stdio: 'ignore' });
  }
  
  // Copy new docs
  execSync(`cp -r "${docsBuildPath}" "${docsPublicPath}"`, { stdio: 'inherit' });
  
  // Remove flag file after successful copy
  if (fs.existsSync(flagPath)) {
    fs.unlinkSync(flagPath);
  }
  
  console.log('✅ Documentation copied successfully');
} catch (error) {
  console.error('❌ Failed to copy documentation:', error.message);
  process.exit(1);
}

