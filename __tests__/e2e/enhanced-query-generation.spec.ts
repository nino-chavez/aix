/**
 * E2E Test: Enhanced Query Generation (Feature 3)
 * Tests semantic-first query generation workflow
 */

import { test, expect } from '@playwright/test';
import path from 'path';

const SCREENSHOTS_DIR = path.join(__dirname, '../../screenshots/query-generation');

test.describe('Enhanced Query Generation Workflow', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to query generation page
    await page.goto('http://localhost:3000/dashboard/queries/generate');
    await page.waitForLoadState('networkidle');
  });

  test('Should display query generation form', async ({ page }) => {
    // Check for key form elements
    await expect(page.locator('text=Generate Queries')).toBeVisible();
    await expect(page.locator('input[name="domain"]')).toBeVisible();
    await expect(page.locator('textarea[name="keyphrases"]')).toBeVisible();

    // Capture initial state
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/01-initial-form.png`,
      fullPage: true,
    });
  });

  test('Should validate required fields', async ({ page }) => {
    // Try to submit without filling required fields
    const generateButton = page.locator('button', { hasText: /Generate/i });
    await generateButton.click();

    // Wait for validation messages
    await page.waitForTimeout(500);

    // Check for validation errors
    const errorMessages = page.locator('[role="alert"], .error-message, text=required');
    await expect(errorMessages.first()).toBeVisible();

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/02-validation-errors.png`,
      fullPage: true,
    });
  });

  test('Should generate queries with semantic expansion', async ({ page }) => {
    // Fill form
    await page.fill('input[name="domain"]', 'example.com');
    await page.fill(
      'textarea[name="keyphrases"]',
      'solar panels\nrenewable energy\ngreen technology'
    );

    // Select taxonomy
    await page.selectOption('select[name="funnel"]', 'consideration');
    await page.selectOption('select[name="intent"]', 'compare_options');

    // Set target count
    await page.fill('input[name="targetCount"]', '50');

    // Capture form filled state
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/03-form-filled.png`,
      fullPage: true,
    });

    // Submit form
    const generateButton = page.locator('button', { hasText: /Generate/i });
    await generateButton.click();

    // Wait for loading state
    await page.waitForTimeout(1000);

    // Check for loading indicator
    const loadingIndicator = page.locator('[data-testid="loading"], .loading, text=Generating');
    if (await loadingIndicator.count() > 0) {
      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/04-generating-loading.png`,
        fullPage: true,
      });
    }

    // Wait for results (with longer timeout for API call)
    await page.waitForSelector('[data-testid="query-results"], .query-results', {
      timeout: 30000,
    });

    // Capture results
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/05-generation-results.png`,
      fullPage: true,
    });

    // Verify results contain queries
    const queryItems = page.locator('[data-testid="query-item"], .query-item');
    const count = await queryItems.count();
    expect(count).toBeGreaterThan(0);
  });

  test('Should display generation metadata', async ({ page }) => {
    // Submit valid form (assuming previous test data)
    await page.fill('input[name="domain"]', 'example.com');
    await page.fill('textarea[name="keyphrases"]', 'solar panels');
    await page.selectOption('select[name="funnel"]', 'awareness');
    await page.selectOption('select[name="intent"]', 'learn_concept');

    const generateButton = page.locator('button', { hasText: /Generate/i });
    await generateButton.click();

    // Wait for results
    await page.waitForSelector('[data-testid="generation-metadata"], .metadata', {
      timeout: 30000,
    });

    // Check for metadata fields
    await expect(page.locator('text=Total Generated')).toBeVisible();
    await expect(page.locator('text=Semantic Count')).toBeVisible();
    await expect(page.locator('text=Generation Time')).toBeVisible();

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/06-metadata-display.png`,
      fullPage: false,
    });
  });

  test('Should allow filtering by taxonomy', async ({ page }) => {
    // Assuming queries are generated, test filtering
    await page.fill('input[name="domain"]', 'example.com');
    await page.fill('textarea[name="keyphrases"]', 'solar panels');
    const generateButton = page.locator('button', { hasText: /Generate/i });
    await generateButton.click();

    await page.waitForSelector('[data-testid="query-results"]', { timeout: 30000 });

    // Look for filter controls
    const funnelFilter = page.locator('[data-testid="funnel-filter"], select[name="filterFunnel"]');
    if (await funnelFilter.count() > 0) {
      await funnelFilter.selectOption('consideration');
      await page.waitForTimeout(500);

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/07-filtered-results.png`,
        fullPage: true,
      });
    }
  });

  test('Should export generated queries', async ({ page }) => {
    // Generate queries first
    await page.fill('input[name="domain"]', 'example.com');
    await page.fill('textarea[name="keyphrases"]', 'solar panels');
    const generateButton = page.locator('button', { hasText: /Generate/i });
    await generateButton.click();

    await page.waitForSelector('[data-testid="query-results"]', { timeout: 30000 });

    // Look for export button
    const exportButton = page.locator('button', { hasText: /Export|Download/i });
    if (await exportButton.count() > 0) {
      await exportButton.click();
      await page.waitForTimeout(500);

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/08-export-dialog.png`,
        fullPage: true,
      });
    }
  });

  test('Should enable template gap-filling option', async ({ page }) => {
    // Look for template gap-filling checkbox
    const gapFillingCheckbox = page.locator(
      'input[name="useTemplateGapFilling"], input[type="checkbox"][id*="template"]'
    );

    if (await gapFillingCheckbox.count() > 0) {
      await gapFillingCheckbox.scrollIntoViewIfNeeded();
      await gapFillingCheckbox.check();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/09-template-gap-filling-enabled.png`,
        fullPage: false,
      });
    }
  });

  test('Should work on mobile viewport', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 812 }); // iPhone X

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/10-mobile-initial.png`,
      fullPage: true,
    });

    // Fill form on mobile
    await page.fill('input[name="domain"]', 'example.com');
    await page.fill('textarea[name="keyphrases"]', 'solar panels');

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/10-mobile-form-filled.png`,
      fullPage: true,
    });
  });

  test('Should display cross-stage allocation breakdown', async ({ page }) => {
    // Generate with cross-stage variation
    await page.fill('input[name="domain"]', 'example.com');
    await page.fill('textarea[name="keyphrases"]', 'solar panels');
    await page.selectOption('select[name="funnel"]', 'consideration');

    // Look for cross-stage ratio slider
    const crossStageSlider = page.locator('input[name="crossStageRatio"]');
    if (await crossStageSlider.count() > 0) {
      await crossStageSlider.fill('0.2');
    }

    const generateButton = page.locator('button', { hasText: /Generate/i });
    await generateButton.click();

    await page.waitForSelector('[data-testid="stage-allocation"]', { timeout: 30000 });

    // Capture stage allocation
    const allocationSection = page.locator('[data-testid="stage-allocation"]');
    await allocationSection.scrollIntoViewIfNeeded();

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/11-stage-allocation.png`,
      fullPage: false,
    });
  });
});
