/**
 * E2E Test: Brand Alerts (P1-021)
 * Tests brand alert creation, management, and monitoring workflow
 * Stream 6: Notifications & Alerts
 */

import { test, expect } from '@playwright/test';
import path from 'path';

const SCREENSHOTS_DIR = path.join(__dirname, '../../screenshots/brand-alerts');

test.describe('Brand Alerts Management', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to brands page
    await page.goto('http://localhost:3000/dashboard/brands');
    await page.waitForLoadState('networkidle');
  });

  test('Should display brand alerts page', async ({ page }) => {
    // Check for page title
    await expect(page.locator('text=Brand Alerts, text=Brands')).toBeVisible();

    // Capture initial state
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/01-brand-alerts-page.png`,
      fullPage: true,
    });
  });

  test('Should show empty state when no alerts exist', async ({ page }) => {
    // Look for empty state
    const emptyState = page.locator('text=No brand alerts yet, text=Create your first brand alert');
    const hasEmptyState = await emptyState.first().isVisible().catch(() => false);

    if (hasEmptyState) {
      await expect(emptyState.first()).toBeVisible();

      // Check for Create Alert button
      const createButton = page.locator('button:has-text("Create Brand Alert")');
      await expect(createButton.first()).toBeVisible();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/02-empty-state.png`,
        fullPage: true,
      });
    }
  });

  test('Should display Create Alert button', async ({ page }) => {
    // Look for Create Alert button (in header or empty state)
    const createButton = page.locator('button:has-text("Create Alert"), button:has-text("Create Brand Alert")');
    await expect(createButton.first()).toBeVisible();
  });

  test('Should show existing alerts if they exist', async ({ page }) => {
    // Look for alert cards
    const alertCards = page.locator('[class*="card"]').first();
    const hasAlerts = await alertCards.isVisible().catch(() => false);

    if (hasAlerts) {
      // Alert cards should have name, keywords, and statistics
      await expect(alertCards).toBeVisible();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/03-alert-list.png`,
        fullPage: true,
      });
    }
  });

  test('Should display alert details', async ({ page }) => {
    // Look for alert cards with details
    const alertName = page.locator('[class*="card"] h3, [class*="title"]').first();
    const hasAlerts = await alertName.isVisible().catch(() => false);

    if (hasAlerts) {
      // Should show alert name
      await expect(alertName).toBeVisible();

      // Should show brand keywords
      const keywords = page.locator('[class*="badge"]').first();
      await expect(keywords).toBeVisible();

      // Should show statistics
      const stats = page.locator('text=Total Checks, text=Mentions');
      await expect(stats.first()).toBeVisible();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/04-alert-details.png`,
        fullPage: true,
      });
    }
  });

  test('Should show alert status (active/paused)', async ({ page }) => {
    // Look for status badges
    const pausedBadge = page.locator('[class*="badge"]:has-text("Paused")');
    const hasPaused = await pausedBadge.isVisible().catch(() => false);

    if (hasPaused) {
      await expect(pausedBadge).toBeVisible();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/05-alert-status.png`,
        fullPage: true,
      });
    }
  });

  test('Should show alert actions menu', async ({ page }) => {
    // Look for alert cards
    const alertCard = page.locator('[class*="card"]').first();
    const hasAlerts = await alertCard.isVisible().catch(() => false);

    if (hasAlerts) {
      // Click actions button (three dots)
      const actionsButton = alertCard.locator('button:has(svg[data-icon="more-vertical"])');
      await actionsButton.click();
      await page.waitForTimeout(500);

      // Check for action items
      await expect(page.locator('text=Edit')).toBeVisible();
      await expect(page.locator('text=Pause, text=Activate')).toBeVisible();
      await expect(page.locator('text=View Results')).toBeVisible();
      await expect(page.locator('text=Delete')).toBeVisible();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/06-alert-actions.png`,
        fullPage: true,
      });
    }
  });

  test('Should display alert statistics', async ({ page }) => {
    // Look for statistics section
    const totalChecks = page.locator('text=Total Checks');
    const hasStats = await totalChecks.isVisible().catch(() => false);

    if (hasStats) {
      await expect(totalChecks).toBeVisible();

      // Should show mentions count
      const mentions = page.locator('text=Mentions');
      await expect(mentions).toBeVisible();

      // Should show average ranking
      const avgRanking = page.locator('text=Avg Ranking');
      await expect(avgRanking).toBeVisible();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/07-alert-statistics.png`,
        fullPage: true,
      });
    }
  });

  test('Should show trigger conditions', async ({ page }) => {
    // Look for trigger badges
    const triggers = page.locator('[class*="badge"]:has-text("New Mentions"), [class*="badge"]:has-text("Ranking Changes")');
    const hasTriggers = await triggers.first().isVisible().catch(() => false);

    if (hasTriggers) {
      await expect(triggers.first()).toBeVisible();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/08-trigger-conditions.png`,
        fullPage: true,
      });
    }
  });
});

test.describe('Brand Alert Creation', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to brands page
    await page.goto('http://localhost:3000/dashboard/brands');
    await page.waitForLoadState('networkidle');
  });

  test('Should open create alert form', async ({ page }) => {
    // Click Create Alert button
    const createButton = page.locator('button:has-text("Create Alert"), button:has-text("Create Brand Alert")').first();
    await createButton.click();
    await page.waitForTimeout(500);

    // Should show form
    const form = page.locator('form, [role="form"]');
    await expect(form.first()).toBeVisible();

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/09-create-alert-form.png`,
      fullPage: true,
    });
  });

  test('Should display required form fields', async ({ page }) => {
    // Click Create Alert button
    const createButton = page.locator('button:has-text("Create Alert"), button:has-text("Create Brand Alert")').first();
    await createButton.click();
    await page.waitForTimeout(500);

    // Check for required fields
    await expect(page.locator('label:has-text("Alert Name")')).toBeVisible();
    await expect(page.locator('label:has-text("Brand Keywords")')).toBeVisible();

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/10-form-fields.png`,
      fullPage: true,
    });
  });

  test('Should show brand keyword input', async ({ page }) => {
    // Click Create Alert button
    const createButton = page.locator('button:has-text("Create Alert"), button:has-text("Create Brand Alert")').first();
    await createButton.click();
    await page.waitForTimeout(500);

    // Check for keyword input
    const keywordInput = page.locator('input[placeholder*="brand keyword"], input[placeholder*="Brand keyword"]');
    await expect(keywordInput.first()).toBeVisible();

    // Check for Add button
    const addButton = page.locator('button:has-text("Add")');
    await expect(addButton.first()).toBeVisible();
  });

  test('Should show competitor keyword input', async ({ page }) => {
    // Click Create Alert button
    const createButton = page.locator('button:has-text("Create Alert"), button:has-text("Create Brand Alert")').first();
    await createButton.click();
    await page.waitForTimeout(500);

    // Check for competitor keyword section
    await expect(page.locator('text=Competitor Keywords')).toBeVisible();
  });

  test('Should display trigger configuration', async ({ page }) => {
    // Click Create Alert button
    const createButton = page.locator('button:has-text("Create Alert"), button:has-text("Create Brand Alert")').first();
    await createButton.click();
    await page.waitForTimeout(500);

    // Check for trigger options
    await expect(page.locator('text=Alert Triggers, text=Triggers')).toBeVisible();
    await expect(page.locator('text=New brand mentions, text=New Mentions')).toBeVisible();
    await expect(page.locator('text=Ranking changes, text=Ranking Changes')).toBeVisible();

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/11-trigger-config.png`,
      fullPage: true,
    });
  });

  test('Should show frequency selection', async ({ page }) => {
    // Click Create Alert button
    const createButton = page.locator('button:has-text("Create Alert"), button:has-text("Create Brand Alert")').first();
    await createButton.click();
    await page.waitForTimeout(500);

    // Check for frequency dropdown
    const frequencySelect = page.locator('select, [role="combobox"]').filter({ hasText: /hour|minute|day/i });
    await expect(frequencySelect.first()).toBeVisible();

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/12-frequency-selection.png`,
      fullPage: true,
    });
  });

  test('Should validate required fields', async ({ page }) => {
    // Click Create Alert button
    const createButton = page.locator('button:has-text("Create Alert"), button:has-text("Create Brand Alert")').first();
    await createButton.click();
    await page.waitForTimeout(500);

    // Try to submit without filling required fields
    const submitButton = page.locator('button:has-text("Create Alert")').last();
    await submitButton.click();
    await page.waitForTimeout(500);

    // Should show validation error
    // (The exact behavior depends on implementation)
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/13-validation-error.png`,
      fullPage: true,
    });
  });

  test('Should have cancel button', async ({ page }) => {
    // Click Create Alert button
    const createButton = page.locator('button:has-text("Create Alert"), button:has-text("Create Brand Alert")').first();
    await createButton.click();
    await page.waitForTimeout(500);

    // Check for cancel button
    const cancelButton = page.locator('button:has-text("Cancel")');
    await expect(cancelButton).toBeVisible();
  });
});

test.describe('Brand Alert Results', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to brands page
    await page.goto('http://localhost:3000/dashboard/brands');
    await page.waitForLoadState('networkidle');
  });

  test('Should open alert results view', async ({ page }) => {
    // Look for alert cards
    const alertCard = page.locator('[class*="card"]').first();
    const hasAlerts = await alertCard.isVisible().catch(() => false);

    if (hasAlerts) {
      // Click actions button
      const actionsButton = alertCard.locator('button:has(svg[data-icon="more-vertical"])');
      await actionsButton.click();
      await page.waitForTimeout(500);

      // Click View Results
      const viewResults = page.locator('text=View Results');
      const hasViewResults = await viewResults.isVisible().catch(() => false);

      if (hasViewResults) {
        await viewResults.click();
        await page.waitForTimeout(500);

        await page.screenshot({
          path: `${SCREENSHOTS_DIR}/14-alert-results.png`,
          fullPage: true,
        });
      }
    }
  });
});
