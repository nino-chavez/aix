#!/usr/bin/env node

/**
 * Script to generate favicon.ico from SVG
 * Uses sharp to convert SVG to PNG, then to-ico to create ICO file
 */

const fs = require('fs');
const path = require('path');

// Check if required packages are available
let sharp, toIco;
try {
  sharp = require('sharp');
  toIco = require('to-ico');
} catch (e) {
  console.error('Error: Required packages are missing');
  console.error('Install them with: npm install --save-dev sharp to-ico');
  process.exit(1);
}

const svgPath = path.join(__dirname, '..', 'public', 'favicon.svg');
const outputPath = path.join(__dirname, '..', 'public', 'favicon.ico');
const docsOutputPath = path.join(__dirname, '..', 'documentation', 'static', 'img', 'favicon.ico');

if (!fs.existsSync(svgPath)) {
  console.error(`Error: SVG file not found at ${svgPath}`);
  process.exit(1);
}

async function generateFavicon() {
  try {
    console.log('Generating favicon.ico from SVG...');
    
    const svgBuffer = fs.readFileSync(svgPath);
    
    // Generate PNG buffers for multiple sizes (16x16, 32x32, 48x48)
    const sizes = [16, 32, 48];
    const pngBuffers = [];
    
    for (const size of sizes) {
      const buffer = await sharp(svgBuffer)
        .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer();
      pngBuffers.push(buffer);
    }
    
    // Convert PNG buffers to ICO format
    const icoBuffer = await toIco(pngBuffers);
    
    // Write main favicon
    fs.writeFileSync(outputPath, icoBuffer);
    console.log(`✓ Generated ${outputPath}`);
    
    // Write docs favicon
    const docsDir = path.dirname(docsOutputPath);
    if (!fs.existsSync(docsDir)) {
      fs.mkdirSync(docsDir, { recursive: true });
    }
    fs.writeFileSync(docsOutputPath, icoBuffer);
    console.log(`✓ Generated ${docsOutputPath}`);
    
    console.log('✓ Favicon generation complete!');
  } catch (error) {
    console.error('Error generating favicon:', error);
    process.exit(1);
  }
}

generateFavicon();

