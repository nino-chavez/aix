import { test, expect } from '@playwright/test';

test.describe('Debug Onboarding Flow', () => {
  test('login and create organization', async ({ page }) => {
    // Enable verbose logging
    page.on('console', (msg) => {
      const type = msg.type();
      const text = msg.text();
      if (type === 'error' || type === 'warning' || text.includes('error') || text.includes('Error')) {
        console.log(`[BROWSER ${type.toUpperCase()}]:`, text);
      }
    });

    // Log all API requests
    page.on('request', (request) => {
      if (request.url().includes('/api/') || request.url().includes('/auth/')) {
        console.log(`\n[REQUEST]: ${request.method()} ${request.url()}`);
        const headers = request.headers();
        if (headers['authorization']) {
          console.log('[AUTH HEADER]:', headers['authorization'].substring(0, 30) + '...');
        }
        if (request.postData()) {
          console.log('[REQUEST BODY]:', request.postData());
        }
      }
    });

    // Log all API responses
    page.on('response', async (response) => {
      if (response.url().includes('/api/') || response.url().includes('/auth/')) {
        console.log(`\n[RESPONSE]: ${response.status()} ${response.url()}`);
        try {
          const body = await response.text();
          if (body) {
            console.log('[RESPONSE BODY]:', body.substring(0, 500));
          }
        } catch (e) {
          // Ignore parse errors
        }
      }
    });

    // Step 1: Login with existing user
    console.log('\n=== STEP 1: LOGIN ===');
    await page.goto('/login');

    await page.waitForSelector('#email', { timeout: 10000 });
    await page.fill('#email', 'admin@geoapp.com');
    await page.fill('#password', 'password123');
    await page.click('button[type="submit"]');

    // Wait for redirect (either to dashboard or onboarding)
    await page.waitForURL(/\/(dashboard|onboarding)/, { timeout: 10000 });
    const currentUrl = page.url();
    console.log('✓ Logged in, redirected to:', currentUrl);

    // If already on dashboard, go to onboarding manually
    if (currentUrl.includes('/dashboard')) {
      console.log('Already has organization, navigating to onboarding page...');
      await page.goto('/onboarding');
    }

    // Step 2: Fill out onboarding form
    console.log('\n=== STEP 2: ONBOARDING FORM ===');

    const timestamp = Date.now();
    await page.fill('input[name="name"]', `Test Org ${timestamp}`);
    await page.fill('input[name="slug"]', `test-org-${timestamp}`);
    await page.fill('input[name="your_domain"]', 'test.com');

    console.log('Form filled, submitting...');
    await page.click('button[type="submit"]');

    // Wait for either success or error
    console.log('\n=== STEP 3: WAITING FOR RESULT ===');

    try {
      // Wait for redirect to dashboard (success) or error message
      await Promise.race([
        page.waitForURL('**/dashboard', { timeout: 10000 }),
        page.waitForSelector('text=/failed/i', { timeout: 10000 }),
      ]);

      const finalUrl = page.url();
      if (finalUrl.includes('/dashboard')) {
        console.log('\n✅ SUCCESS - Organization created and redirected to dashboard');
      } else {
        const errorMessage = await page.locator('text=/failed/i').first().textContent();
        console.log('\n❌ FAILED - Error message:', errorMessage);

        // Take a screenshot
        await page.screenshot({ path: '__tests__/e2e/screenshots/onboarding-error.png', fullPage: true });
        console.log('Screenshot saved to __tests__/e2e/screenshots/onboarding-error.png');

        throw new Error(`Onboarding failed: ${errorMessage}`);
      }
    } catch (e) {
      // Take a screenshot
      await page.screenshot({ path: '__tests__/e2e/screenshots/onboarding-timeout.png', fullPage: true });
      console.log('Screenshot saved to __tests__/e2e/screenshots/onboarding-timeout.png');
      throw e;
    }
  });
});
