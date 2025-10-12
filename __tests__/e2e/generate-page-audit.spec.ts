/**
 * UI/UX Audit: Generate Page
 * Captures screenshots and analyzes page flow
 */

import { test, expect } from '@playwright/test';
import path from 'path';

const SCREENSHOTS_DIR = path.join(__dirname, '../../screenshots/generate-audit');

test.describe('Generate Page UI/UX Audit', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to generate page
    await page.goto('http://localhost:3000/dashboard/generate');

    // Wait for page to be fully loaded
    await page.waitForLoadState('networkidle');
  });

  test('Capture initial page state', async ({ page }) => {
    // Capture full page screenshot
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/01-initial-state.png`,
      fullPage: true,
    });

    // Capture viewport only (above the fold)
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/01-initial-viewport.png`,
      fullPage: false,
    });
  });

  test('Capture with URL mode active', async ({ page }) => {
    // Enter a URL to activate URL mode
    await page.fill('input[type="url"]', 'https://www.accenture.com');

    // Wait for UI updates
    await page.waitForTimeout(500);

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/02-url-mode-active.png`,
      fullPage: true,
    });
  });

  test('Capture advanced crawl options', async ({ page }) => {
    // Enter URL
    await page.fill('input[type="url"]', 'https://www.accenture.com');

    // Enable crawl
    await page.check('#crawl-enabled');

    // Wait for advanced options to show
    await page.waitForTimeout(500);

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/03-crawl-options-expanded.png`,
      fullPage: true,
    });

    // Scroll to crawl options
    const crawlSection = page.locator('text=Advanced: Crawl Related Pages').locator('..');
    await crawlSection.scrollIntoViewIfNeeded();

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/03-crawl-options-detail.png`,
      fullPage: false,
    });
  });

  test('Capture generation in progress (mocked)', async ({ page }) => {
    // Fill form
    await page.selectOption('select[name="industry"]', 'saas');
    await page.fill('input[name="count"]', '10');

    // Click generate button
    const generateButton = page.locator('button', { hasText: 'Generate Queries' });

    // Take screenshot right before clicking
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/04-ready-to-generate.png`,
      fullPage: true,
    });

    // Mock the loading state by clicking and quickly screenshotting
    await generateButton.click();

    // Wait a moment for loading state
    await page.waitForTimeout(300);

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/05-generation-loading.png`,
      fullPage: true,
    });
  });

  test('Capture results state', async ({ page }) => {
    // Wait for any existing results to load or skip this test
    // This assumes you might have cached results or we'll need to actually generate

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/06-with-results.png`,
      fullPage: true,
    });

    // Scroll to results section
    const resultsSection = page.locator('[data-testid="generated-queries"], .generated-queries, text=Generated Queries').first();
    if (await resultsSection.count() > 0) {
      await resultsSection.scrollIntoViewIfNeeded();
      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/06-results-detail.png`,
        fullPage: false,
      });
    }
  });

  test('Capture save dialog', async ({ page }) => {
    // Look for save button (if results exist)
    const saveButton = page.locator('button', { hasText: /Save.*Library|Save Queries/i });

    if (await saveButton.count() > 0) {
      await saveButton.click();
      await page.waitForTimeout(500);

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/07-save-dialog.png`,
        fullPage: true,
      });
    }
  });

  test('Capture mobile view', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 812 }); // iPhone X

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/08-mobile-initial.png`,
      fullPage: true,
    });

    // Enter URL
    await page.fill('input[type="url"]', 'https://www.accenture.com');
    await page.waitForTimeout(500);

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/08-mobile-url-mode.png`,
      fullPage: true,
    });
  });

  test('Capture interaction flow', async ({ page }) => {
    // Step 1: Focus on industry
    await page.click('select[name="industry"]');
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/09-flow-01-industry-focus.png`,
      fullPage: false,
    });

    // Step 2: Select personas
    const personaCheckbox = page.locator('input[type="checkbox"]').first();
    await personaCheckbox.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/09-flow-02-personas.png`,
      fullPage: false,
    });

    // Step 3: Journey stages
    const journeySection = page.locator('text=Journey Stage').locator('..');
    await journeySection.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/09-flow-03-journey-stages.png`,
      fullPage: false,
    });

    // Step 4: Query count slider
    const countInput = page.locator('input[type="number"], input[type="range"]').last();
    await countInput.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/09-flow-04-query-count.png`,
      fullPage: false,
    });
  });

  test('Measure element positions and spacing', async ({ page }) => {
    const measurements = await page.evaluate(() => {
      const results = {
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
        },
        form: {} as Record<string, any>,
        sections: {} as Record<string, any>,
      };

      // Measure form container
      const form = document.querySelector('form');
      if (form) {
        const rect = form.getBoundingClientRect();
        results.form = {
          width: rect.width,
          height: rect.height,
          top: rect.top,
          left: rect.left,
        };
      }

      // Measure major sections
      const sections = [
        'URL Input',
        'Industry',
        'Personas',
        'Journey Stages',
        'Query Count',
        'Generate Button',
        'Results',
      ];

      sections.forEach((section) => {
        const el = document.querySelector(`[data-section="${section}"]`);
        if (el) {
          const rect = el.getBoundingClientRect();
          results.sections[section] = {
            width: rect.width,
            height: rect.height,
            top: rect.top,
            visible: rect.top < window.innerHeight,
          };
        }
      });

      return results;
    });

    // Log measurements for analysis
    console.log('Page Measurements:', JSON.stringify(measurements, null, 2));
  });
});
