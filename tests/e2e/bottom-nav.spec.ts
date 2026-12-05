import { test, expect } from '@playwright/test';

test.describe('Bottom Navigation Dock Visibility', () => {
  test('bottom nav dock is absent on landing "/" and "/login"', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-purpose="bottom-nav-shell"]')).toHaveCount(0);

    await page.goto('/login');
    await expect(page.locator('[data-purpose="bottom-nav-shell"]')).toHaveCount(0);
  });

  test('landing "/" renders cleanly at 375px mobile width without bottom nav', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await expect(page.locator('[data-purpose="bottom-nav-shell"]')).toHaveCount(0);
  });
});
