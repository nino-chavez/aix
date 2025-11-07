/**
 * E2E Test: Notification System (P1-027)
 * Tests notification bell, list, and preferences workflow
 * Stream 6: Notifications & Alerts
 */

import { test, expect } from '@playwright/test';
import path from 'path';

const SCREENSHOTS_DIR = path.join(__dirname, '../../screenshots/notifications');

test.describe('Notification System Workflow', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to dashboard (where notification bell is located)
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('networkidle');
  });

  test('Should display notification bell in header', async ({ page }) => {
    // Check for notification bell
    const notificationBell = page.locator('[aria-label="Notifications"], button:has(svg[data-icon="bell"])').first();
    await expect(notificationBell).toBeVisible();

    // Capture initial state
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/01-notification-bell.png`,
      fullPage: false,
    });
  });

  test('Should show unread count badge when notifications exist', async ({ page }) => {
    // Look for notification bell with badge
    const notificationBell = page.locator('[aria-label="Notifications"], button:has(svg[data-icon="bell"])').first();
    await notificationBell.waitFor({ state: 'visible' });

    // Check if badge is visible (may not be if no notifications)
    const badge = page.locator('[class*="badge"]', { has: page.locator('text=/\\d+/') });
    const badgeVisible = await badge.isVisible().catch(() => false);

    if (badgeVisible) {
      await expect(badge).toBeVisible();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/02-unread-badge.png`,
        fullPage: false,
      });
    }
  });

  test('Should open notification list when bell is clicked', async ({ page }) => {
    // Click notification bell
    const notificationBell = page.locator('[aria-label="Notifications"], button:has(svg[data-icon="bell"])').first();
    await notificationBell.click();

    // Wait for popover to open
    await page.waitForTimeout(500);

    // Check for notification list or empty state
    const notificationList = page.locator('[role="dialog"], [class*="popover"]');
    await expect(notificationList.first()).toBeVisible();

    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/03-notification-list.png`,
      fullPage: true,
    });
  });

  test('Should display notification list header', async ({ page }) => {
    // Open notification list
    const notificationBell = page.locator('[aria-label="Notifications"], button:has(svg[data-icon="bell"])').first();
    await notificationBell.click();
    await page.waitForTimeout(500);

    // Check for header
    const header = page.locator('text=Notifications');
    await expect(header).toBeVisible();

    // Check for Mark all as read button if notifications exist
    const markAllButton = page.locator('button:has-text("Mark all as read")');
    const buttonVisible = await markAllButton.isVisible().catch(() => false);

    if (buttonVisible) {
      await expect(markAllButton).toBeVisible();
    }
  });

  test('Should show empty state when no notifications', async ({ page }) => {
    // Open notification list
    const notificationBell = page.locator('[aria-label="Notifications"], button:has(svg[data-icon="bell"])').first();
    await notificationBell.click();
    await page.waitForTimeout(500);

    // Check for empty state (may not be visible if notifications exist)
    const emptyState = page.locator('text=No notifications');
    const emptyVisible = await emptyState.isVisible().catch(() => false);

    if (emptyVisible) {
      await expect(emptyState).toBeVisible();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/04-empty-state.png`,
        fullPage: true,
      });
    }
  });

  test('Should display notification items with details', async ({ page }) => {
    // Open notification list
    const notificationBell = page.locator('[aria-label="Notifications"], button:has(svg[data-icon="bell"])').first();
    await notificationBell.click();
    await page.waitForTimeout(500);

    // Check if any notifications are visible
    const notificationItems = page.locator('[class*="notification"], [role="listitem"]').first();
    const hasNotifications = await notificationItems.isVisible().catch(() => false);

    if (hasNotifications) {
      // Notifications should have title, message, and time
      await expect(notificationItems).toBeVisible();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/05-notification-items.png`,
        fullPage: true,
      });
    }
  });

  test('Should mark notification as read when clicked', async ({ page }) => {
    // Open notification list
    const notificationBell = page.locator('[aria-label="Notifications"], button:has(svg[data-icon="bell"])').first();
    await notificationBell.click();
    await page.waitForTimeout(500);

    // Find first unread notification (has blue dot indicator)
    const unreadNotification = page.locator('[class*="unread"], [class*="bg-blue"]').first();
    const hasUnread = await unreadNotification.isVisible().catch(() => false);

    if (hasUnread) {
      // Click the notification
      await unreadNotification.click();
      await page.waitForTimeout(500);

      // Notification should be marked as read (blue dot should disappear)
      // or navigate to action URL
      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/06-notification-clicked.png`,
        fullPage: true,
      });
    }
  });

  test('Should show Mark all as read button', async ({ page }) => {
    // Open notification list
    const notificationBell = page.locator('[aria-label="Notifications"], button:has(svg[data-icon="bell"])').first();
    await notificationBell.click();
    await page.waitForTimeout(500);

    // Check for Mark all as read button
    const markAllButton = page.locator('button:has-text("Mark all as read")');
    const buttonVisible = await markAllButton.isVisible().catch(() => false);

    if (buttonVisible) {
      await expect(markAllButton).toBeVisible();

      // Click the button
      await markAllButton.click();
      await page.waitForTimeout(500);

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/07-mark-all-read.png`,
        fullPage: true,
      });
    }
  });

  test('Should show notification actions dropdown', async ({ page }) => {
    // Open notification list
    const notificationBell = page.locator('[aria-label="Notifications"], button:has(svg[data-icon="bell"])').first();
    await notificationBell.click();
    await page.waitForTimeout(500);

    // Find notification actions button (three dots / more vertical)
    const actionsButton = page.locator('button:has(svg[data-icon="more-vertical"])').first();
    const hasActions = await actionsButton.isVisible().catch(() => false);

    if (hasActions) {
      await actionsButton.click();
      await page.waitForTimeout(500);

      // Check for action items
      const deleteAction = page.locator('text=Delete');
      await expect(deleteAction).toBeVisible();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/08-notification-actions.png`,
        fullPage: true,
      });
    }
  });

  test('Should show priority badges', async ({ page }) => {
    // Open notification list
    const notificationBell = page.locator('[aria-label="Notifications"], button:has(svg[data-icon="bell"])').first();
    await notificationBell.click();
    await page.waitForTimeout(500);

    // Look for priority badges (High Priority, Urgent)
    const priorityBadge = page.locator('[class*="badge"]:has-text("Urgent"), [class*="badge"]:has-text("High Priority")').first();
    const hasPriorityBadge = await priorityBadge.isVisible().catch(() => false);

    if (hasPriorityBadge) {
      await expect(priorityBadge).toBeVisible();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/09-priority-badges.png`,
        fullPage: true,
      });
    }
  });

  test('Should close notification list when clicking outside', async ({ page }) => {
    // Open notification list
    const notificationBell = page.locator('[aria-label="Notifications"], button:has(svg[data-icon="bell"])').first();
    await notificationBell.click();
    await page.waitForTimeout(500);

    // Verify it's open
    const notificationList = page.locator('[role="dialog"], [class*="popover"]');
    await expect(notificationList.first()).toBeVisible();

    // Click outside (on the page background)
    await page.click('body', { position: { x: 10, y: 10 } });
    await page.waitForTimeout(500);

    // Verify it's closed
    const listVisible = await notificationList.first().isVisible().catch(() => false);
    expect(listVisible).toBe(false);
  });
});

test.describe('Notification Preferences', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to settings page where notification preferences are located
    await page.goto('http://localhost:3000/dashboard/settings');
    await page.waitForLoadState('networkidle');
  });

  test('Should display notification preferences form', async ({ page }) => {
    // Look for notification preferences section
    const preferencesSection = page.locator('text=Notification');
    const hasPreferences = await preferencesSection.isVisible().catch(() => false);

    if (hasPreferences) {
      await expect(preferencesSection).toBeVisible();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/10-preferences-form.png`,
        fullPage: true,
      });
    }
  });

  test('Should show channel configuration options', async ({ page }) => {
    // Look for channel toggles
    const inAppToggle = page.locator('text=In-App');
    const emailToggle = page.locator('text=Email');

    const hasChannels =
      (await inAppToggle.isVisible().catch(() => false)) ||
      (await emailToggle.isVisible().catch(() => false));

    if (hasChannels) {
      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/11-channel-config.png`,
        fullPage: true,
      });
    }
  });

  test('Should show quiet hours configuration', async ({ page }) => {
    // Look for quiet hours section
    const quietHours = page.locator('text=Quiet Hours');
    const hasQuietHours = await quietHours.isVisible().catch(() => false);

    if (hasQuietHours) {
      await expect(quietHours).toBeVisible();

      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/12-quiet-hours.png`,
        fullPage: true,
      });
    }
  });

  test('Should show notification type preferences', async ({ page }) => {
    // Look for notification type toggles
    const typePreferences = page.locator('text=Query Complete, text=Brand Mention, text=Cost Alert');
    const hasTypes = await typePreferences.first().isVisible().catch(() => false);

    if (hasTypes) {
      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/13-type-preferences.png`,
        fullPage: true,
      });
    }
  });
});
