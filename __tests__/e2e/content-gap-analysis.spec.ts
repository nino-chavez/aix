/**
 * E2E Test: Content Gap Analysis (Feature 4)
 * Tests content gap identification and recommendation workflow
 */

import { test, expect } from '@playwright/test';
import path from 'path';

const SCREENSHOTS_DIR = path.join(__dirname, '../../screenshots/content-gaps');

test.describe('Content Gap Analysis Workflow', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to content gaps page
    await page.goto('http://localhost:3000/dashboard/content-gaps');
    await page.waitForLoadState('networkidle');
  });

  test('Should display content gap analysis form', async ({ page }) => {
    // Check for key form elements
    await expect(page.locator('text=Analyze Content Gaps')).toBeVisible();
    await expect(page.locator('input[name="organizationDomain"]')).toBeVisible();
    await expect(page.locator('textarea[name="competitorDomains"]')).toBeVisible();
    await expect(page.locator('textarea[name="queries"]')).toBeVisible();

    // Capture initial state
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/01-initial-form.png`,
      fullPage: true,
    });
  });

  test('Should validate required fields', async ({ page }) => {
    // Try to submit without filling required fields
    const analyzeButton = page.locator('button', { hasText: /Analyze/i });
    await analyzeButton.click();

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

  test('Should analyze content gaps', async ({ page }) => {
    // Fill form
    await page.fill('input[name="organizationDomain"]', 'example.com');
    await page.fill(
      'textarea[name="competitorDomains"]',
      'competitor1.com\ncompetitor2.com\ncompetitor3.com'
    );
    await page.fill(
      'textarea[name="queries"]',
      'how much do solar panels cost\nwhat is renewable energy\nsolar panel installation guide'
    );

    // Set date range
    const dateRangeSelect = page.locator('select[name="dateRangeDays"]');
    if (await dateRangeSelect.count() > 0) {
      await dateRangeSelect.selectOption('90');
    }

    // Capture form filled state
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/03-form-filled.png`,
      fullPage: true,
    });

    // Submit form
    const analyzeButton = page.locator('button', { hasText: /Analyze/i });
    await analyzeButton.click();

    // Wait for loading state
    await page.waitForTimeout(1000);

    // Check for loading indicator
    const loadingIndicator = page.locator('[data-testid="loading"], .loading, text=Analyzing');
    if (await loadingIndicator.count() > 0) {
      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/04-analyzing-loading.png`,
        fullPage: true,
      });
    }

    // Wait for results (with longer timeout for API call)
    await page.waitForSelector('[data-testid="gap-analysis-results"], .gap-results', {
      timeout: 30000,
    });

    // Capture results
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/05-analysis-results.png`,
      fullPage: true,
    });
  });

  test('Should display summary metrics', async ({ page }) => {
    // Run analysis (using same test data)
    await page.fill('input[name="organizationDomain"]', 'example.com');
    await page.fill('textarea[name="competitorDomains"]', 'competitor1.com');
    await page.fill('textarea[name="queries"]', 'solar panels cost');

    const analyzeButton = page.locator('button', { hasText: /Analyze/i });
    await analyzeButton.click();

    // Wait for metrics
    await page.waitForSelector('[data-testid="summary-metrics"]', { timeout: 30000 });

    // Check for key metrics
    await expect(page.locator('text=Total Gaps')).toBeVisible();
    await expect(page.locator('text=Critical Gaps')).toBeVisible();
    await expect(page.locator('text=High Priority')).toBeVisible();
    await expect(page.locator('text=Avg Coverage')).toBeVisible();

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/06-summary-metrics.png`,
      fullPage: false,
    });
  });

  test('Should display query gaps list', async ({ page }) => {
    // Run analysis
    await page.fill('input[name="organizationDomain"]', 'example.com');
    await page.fill('textarea[name="competitorDomains"]', 'competitor1.com');
    await page.fill('textarea[name="queries"]', 'solar panels');

    const analyzeButton = page.locator('button', { hasText: /Analyze/i });
    await analyzeButton.click();

    // Wait for gaps list
    await page.waitForSelector('[data-testid="query-gaps-list"]', { timeout: 30000 });

    // Scroll to gaps list
    const gapsList = page.locator('[data-testid="query-gaps-list"]');
    await gapsList.scrollIntoViewIfNeeded();

    // Check for gap items
    const gapItems = page.locator('[data-testid="query-gap-item"], .query-gap-item');
    const count = await gapItems.count();
    expect(count).toBeGreaterThan(0);

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/07-query-gaps-list.png`,
      fullPage: false,
    });
  });

  test('Should display topic clusters', async ({ page }) => {
    // Run analysis
    await page.fill('input[name="organizationDomain"]', 'example.com');
    await page.fill('textarea[name="competitorDomains"]', 'competitor1.com');
    await page.fill('textarea[name="queries"]', 'solar panels cost\nsolar panels installation');

    const analyzeButton = page.locator('button', { hasText: /Analyze/i });
    await analyzeButton.click();

    // Wait for topic clusters
    await page.waitForSelector('[data-testid="topic-clusters"]', { timeout: 30000 });

    // Scroll to topic clusters
    const clustersSection = page.locator('[data-testid="topic-clusters"]');
    await clustersSection.scrollIntoViewIfNeeded();

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/08-topic-clusters.png`,
      fullPage: false,
    });

    // Check cluster details
    await expect(page.locator('text=Gap Count')).toBeVisible();
    await expect(page.locator('text=Avg Coverage')).toBeVisible();
    await expect(page.locator('text=Competitor Strength')).toBeVisible();
  });

  test('Should display recommendations panel', async ({ page }) => {
    // Run analysis
    await page.fill('input[name="organizationDomain"]', 'example.com');
    await page.fill('textarea[name="competitorDomains"]', 'competitor1.com');
    await page.fill('textarea[name="queries"]', 'solar panels');

    const analyzeButton = page.locator('button', { hasText: /Analyze/i });
    await analyzeButton.click();

    // Wait for recommendations
    await page.waitForSelector('[data-testid="recommendations-panel"]', { timeout: 30000 });

    // Check for recommendation tabs
    await expect(page.locator('button[role="tab"]', { hasText: /Immediate/i })).toBeVisible();
    await expect(page.locator('button[role="tab"]', { hasText: /Short-term/i })).toBeVisible();
    await expect(page.locator('button[role="tab"]', { hasText: /Long-term/i })).toBeVisible();

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/09-recommendations-panel.png`,
      fullPage: false,
    });

    // Click through tabs
    await page.locator('button[role="tab"]', { hasText: /Short-term/i }).click();
    await page.waitForTimeout(300);

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/09-recommendations-short-term.png`,
      fullPage: false,
    });

    await page.locator('button[role="tab"]', { hasText: /Long-term/i }).click();
    await page.waitForTimeout(300);

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/09-recommendations-long-term.png`,
      fullPage: false,
    });
  });

  test('Should display coverage metrics breakdown', async ({ page }) => {
    // Run analysis
    await page.fill('input[name="organizationDomain"]', 'example.com');
    await page.fill('textarea[name="competitorDomains"]', 'competitor1.com');
    await page.fill('textarea[name="queries"]', 'solar panels');

    const analyzeButton = page.locator('button', { hasText: /Analyze/i });
    await analyzeButton.click();

    // Wait for coverage metrics
    await page.waitForSelector('[data-testid="coverage-metrics"]', { timeout: 30000 });

    // Scroll to coverage metrics
    const coverageSection = page.locator('[data-testid="coverage-metrics"]');
    await coverageSection.scrollIntoViewIfNeeded();

    // Check for coverage categories
    await expect(page.locator('text=Covered')).toBeVisible();
    await expect(page.locator('text=Partial Coverage')).toBeVisible();
    await expect(page.locator('text=Missing')).toBeVisible();
    await expect(page.locator('text=Competitor Only')).toBeVisible();

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/10-coverage-metrics.png`,
      fullPage: false,
    });
  });

  test('Should filter gaps by priority', async ({ page }) => {
    // Run analysis
    await page.fill('input[name="organizationDomain"]', 'example.com');
    await page.fill('textarea[name="competitorDomains"]', 'competitor1.com');
    await page.fill('textarea[name="queries"]', 'solar panels');

    const analyzeButton = page.locator('button', { hasText: /Analyze/i });
    await analyzeButton.click();

    await page.waitForSelector('[data-testid="query-gaps-list"]', { timeout: 30000 });

    // Look for priority filter
    const priorityFilter = page.locator('[data-testid="priority-filter"], select[name="filterPriority"]');
    if (await priorityFilter.count() > 0) {
      await priorityFilter.selectOption('critical');
      await page.waitForTimeout(500);

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/11-filtered-critical.png`,
        fullPage: true,
      });
    }
  });

  test('Should work on mobile viewport', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 812 }); // iPhone X

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/12-mobile-initial.png`,
      fullPage: true,
    });

    // Fill form on mobile
    await page.fill('input[name="organizationDomain"]', 'example.com');
    await page.fill('textarea[name="competitorDomains"]', 'competitor1.com');
    await page.fill('textarea[name="queries"]', 'solar panels');

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/12-mobile-form-filled.png`,
      fullPage: true,
    });

    // Submit and check results on mobile
    const analyzeButton = page.locator('button', { hasText: /Analyze/i });
    await analyzeButton.click();

    await page.waitForSelector('[data-testid="gap-analysis-results"]', { timeout: 30000 });

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/12-mobile-results.png`,
      fullPage: true,
    });
  });

  test('Should export gap analysis report', async ({ page }) => {
    // Run analysis
    await page.fill('input[name="organizationDomain"]', 'example.com');
    await page.fill('textarea[name="competitorDomains"]', 'competitor1.com');
    await page.fill('textarea[name="queries"]', 'solar panels');

    const analyzeButton = page.locator('button', { hasText: /Analyze/i });
    await analyzeButton.click();

    await page.waitForSelector('[data-testid="gap-analysis-results"]', { timeout: 30000 });

    // Look for export button
    const exportButton = page.locator('button', { hasText: /Export|Download/i });
    if (await exportButton.count() > 0) {
      await exportButton.click();
      await page.waitForTimeout(500);

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/13-export-dialog.png`,
        fullPage: true,
      });
    }
  });
});
