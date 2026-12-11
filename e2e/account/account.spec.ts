import { test, expect, ndeUrl, waitForNdeApp } from '../support/nde';
import { hasPatronCredentials } from '../support/patron';

/**
 * My Account tests. These run logged in as the sandbox test patron, using the
 * session saved by e2e/auth.setup.ts. They skip until that login is set up.
 *
 * PLACEHOLDER: add assertions for our My Account customizations here.
 */

test.skip(!hasPatronCredentials(), 'No test patron in .env: see e2e/auth.setup.ts');

test.describe('My Account', () => {
  test('overview loads for the logged-in patron', async ({ page }) => {
    // Check this URL in the sandbox: it's the NDE My Account route as of 2026-11.
    await page.goto(ndeUrl('account', { section: 'overview' }));
    await waitForNdeApp(page);
    await expect(page.locator('nde-account-overview')).toBeVisible();
  });

  test.describe('Settings page', () => {
    test.beforeEach(async ({ page }) => {
      // Settings is its own route, /nde/settings, outside <nde-account>.
      await page.goto(ndeUrl('settings'));
      await waitForNdeApp(page);
      await expect(page.locator('nde-personal-info')).toBeVisible();
    });

    test('has no "Update login credentials" button', async ({ page }) => {
      await expect(page.locator('nde-personal-settings')).toBeVisible();
      await expect(page.locator('[data-qa="settings-update-login-btn"]')).toBeHidden();
    });

    test('shows no patron group', async ({ page }) => {
      await expect(page.locator('[data-qa="nde.details.patron.expirydate"]')).toBeVisible();
      await expect(page.locator('[data-qa="nde.details.patron.group"]')).toBeHidden();
    });

    test('"My email" can\'t be edited, other fields can', async ({ page }) => {
      // The pencil button in the Personal details card switches to edit mode.
      await page.locator('nde-personal-details-view .header-container button').click();
      const email = page.locator('nde-personal-details-edit [data-qa="nui.details.mailing"] input');
      await expect(email).not.toBeEditable();
      await expect(page.locator('nde-personal-details-edit [data-qa="nui.details.phoneNumberSection"] input')).toBeEditable();
    });
  });

  // TODO: tests for the My Account customizations on this branch, e.g.
  // test('shows our component in the loans section', async ({ page }) => { ... });
});
