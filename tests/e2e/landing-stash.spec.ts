import { test, expect } from '@playwright/test';

test.describe('Stash Landing Page & Route Isolation', () => {
  test('logged-out "/" renders Stash landing without dashboard shell', async ({ page }) => {
    const res = await page.goto('/');
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1').first()).toContainText('Type it.');
    await expect(page.locator('header')).toContainText('Stash');
    await expect(page.locator('[data-purpose="global-workspace-header"]')).toHaveCount(0);

    const googleCta = page.locator('a:has-text("Continue with Google")').first();
    await expect(googleCta).toHaveAttribute('href', '/login');
  });

  test('logged-out "/dashboard" redirects away from dashboard', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');
    expect(page.url()).not.toContain('/dashboard');
  });
});

  test.describe('Gallery Retina & Pixel-Snapping Visual Checks', () => {
    const configs = [
      { width: 1440, height: 900, dpr: 2 },
      { width: 1440, height: 900, dpr: 1 },
      { width: 1920, height: 1080, dpr: 2 },
      { width: 1920, height: 1080, dpr: 1 },
    ];

    for (const cfg of configs) {
      test(`gallery rests crisply on Expenses & Projects at ${cfg.width}x${cfg.height} (dpr=${cfg.dpr})`, async ({
        browser,
      }) => {
        const context = await browser.newContext({
          viewport: { width: cfg.width, height: cfg.height },
          deviceScaleFactor: cfg.dpr,
        });
        const page = await context.newPage();
        await page.goto('/');

        // Scroll to Expenses (index 2 of 5 intervals -> p = 2/5 = 0.4)
        await page.evaluate(async () => {
          const ins = document.getElementById('ins');
          if (!ins) return;
          const top = ins.getBoundingClientRect().top + window.scrollY;
          const range = ins.offsetHeight - window.innerHeight;
          window.scrollTo(0, top + range * 0.4);
          await new Promise((r) => setTimeout(r, 450));
        });

        const expensesImg = page.locator('img[src*="expenses.jpg"]');
        await expensesImg.scrollIntoViewIfNeeded();
        const expLoaded = await expensesImg.evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0
        );
        expect(expLoaded).toBe(true);

        // Verify whole-pixel frame dimensions & DPR-snapped track transform
        const metrics = await page.evaluate(() => {
          const fr = document.querySelector('.sl-fr') as HTMLElement | null;
          const trk = document.querySelector('.sl-trk') as HTMLElement | null;
          const txMatch = trk?.style.transform.match(/translate3d\(([-\d.]+)px/);
          const tx = txMatch ? parseFloat(txMatch[1]) : 0;
          return {
            w: fr ? parseFloat(fr.style.width) : 0,
            h: fr ? parseFloat(fr.style.height) : 0,
            tx,
            dpr: window.devicePixelRatio || 1,
          };
        });

        expect(Number.isInteger(metrics.w)).toBe(true);
        expect(Number.isInteger(metrics.h)).toBe(true);
        expect(Math.abs(metrics.tx * metrics.dpr - Math.round(metrics.tx * metrics.dpr))).toBeLessThan(
          1e-6
        );

        await page.screenshot({
          path: `test-results/gallery-expenses-${cfg.width}x${cfg.height}-dpr${cfg.dpr}.png`,
        });

        // Scroll to Projects (index 4 of 5 intervals -> p = 4/5 = 0.8)
        await page.evaluate(async () => {
          const ins = document.getElementById('ins');
          if (!ins) return;
          const top = ins.getBoundingClientRect().top + window.scrollY;
          const range = ins.offsetHeight - window.innerHeight;
          window.scrollTo(0, top + range * 0.8);
          await new Promise((r) => setTimeout(r, 450));
        });

        const projectsImg = page.locator('img[src*="projects.jpg"]');
        const projLoaded = await projectsImg.evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0
        );
        expect(projLoaded).toBe(true);

        await page.screenshot({
          path: `test-results/gallery-projects-${cfg.width}x${cfg.height}-dpr${cfg.dpr}.png`,
        });

        await context.close();
      });
    }
  });

  test('landing "/" renders cleanly with no console errors and supports 375px scroll', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes('va.vercel-scripts.com')) {
        errors.push(msg.text());
      }
    });

    await page.setViewportSize({ width: 375, height: 812 });
    const res = await page.goto('/');
    expect(res?.status()).toBe(200);
    await expect(page.locator('h2:has-text("Your day, already figured out.")')).toBeAttached();

    const scrolled = await page.evaluate(() => {
      window.scrollTo(0, 400);
      return window.scrollY;
    });
    expect(scrolled).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });
