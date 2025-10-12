/**
 * Simple script to capture Generate page UI for audit
 * Run with: npx tsx scripts/capture-generate-ui.ts
 */

import { chromium } from 'playwright';
import path from 'path';

const SCREENSHOTS_DIR = path.join(__dirname, '../screenshots/generate-audit');
const BASE_URL = 'http://localhost:3000';

async function captureScreenshots() {
  console.log('🚀 Starting UI capture...');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
  });
  const page = await context.newPage();

  try {
    // Navigate to generate page
    console.log('📄 Navigating to generate page...');
    await page.goto(`${BASE_URL}/dashboard/generate`, { waitUntil: 'networkidle' });

    // 1. Initial state
    console.log('📸 Capturing initial state...');
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, '01-initial-state.png'),
      fullPage: true,
    });

    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, '01-initial-viewport.png'),
      fullPage: false,
    });

    // 2. URL mode active
    console.log('📸 Capturing URL mode...');
    const urlInput = page.locator('input[type="url"]').first();
    if (await urlInput.count() > 0) {
      await urlInput.fill('https://www.accenture.com');
      await page.waitForTimeout(500);

      await page.screenshot({
        path: path.join(SCREENSHOTS_DIR, '02-url-mode-active.png'),
        fullPage: true,
      });
    }

    // 3. Advanced crawl options
    console.log('📸 Capturing crawl options...');
    const crawlCheckbox = page.locator('#crawl-enabled');
    if (await crawlCheckbox.count() > 0) {
      await crawlCheckbox.check();
      await page.waitForTimeout(500);

      await page.screenshot({
        path: path.join(SCREENSHOTS_DIR, '03-crawl-options.png'),
        fullPage: true,
      });
    }

    // 4. Mobile view
    console.log('📸 Capturing mobile view...');
    await page.setViewportSize({ width: 375, height: 812 });
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, '04-mobile-view.png'),
      fullPage: true,
    });

    console.log('✅ Screenshots captured successfully!');
    console.log(`📁 Location: ${SCREENSHOTS_DIR}`);
  } catch (error) {
    console.error('❌ Error capturing screenshots:', error);
    throw error;
  } finally {
    await browser.close();
  }
}

captureScreenshots().catch(console.error);
