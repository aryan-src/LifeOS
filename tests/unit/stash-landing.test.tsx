import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  HERO_EXAMPLES,
  computeDayIndex,
  computeGalleryGeometry,
  computeGalleryPosition,
  getTypedSlice,
  snapToDevicePixel,
} from '@/lib/landing/stash-helpers';
import { StashLandingPage } from '@/components/landing/stash-landing-page';
import { FinalCta } from '@/components/landing/final-cta';
import {
  CTA_PILLS,
  getCtaPillCount,
  getCtaPillsForWidth,
  shouldFlipPillLabel,
} from '@/components/landing/cta-pills';

const mockRedirect = vi.fn((url: string) => {
  const err = new Error(`NEXT_REDIRECT:${url}`) as Error & { digest?: string };
  err.digest = `NEXT_REDIRECT;replace;${url};307`;
  throw err;
});

const mockGetUser = vi.fn();

vi.mock('next/navigation', () => ({
  redirect: (url: string) => mockRedirect(url),
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: () => mockGetUser(),
    },
  })),
}));

vi.mock('@/components/dashboard/dashboard-command-center', () => ({
  DashboardCommandCenter: () => <div data-testid="dashboard-center">Dashboard</div>,
}));

import RootPage from '@/app/(marketing)/page';
import DashboardPage from '@/app/(app)/dashboard/page';

describe('Stash Landing Helpers & SSR', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getTypedSlice handles progressive typing and reducedMotion', () => {
    const sample = HERO_EXAMPLES[0].text;
    expect(getTypedSlice(sample, 0, false)).toBe('');
    expect(getTypedSlice(sample, 4, false)).toBe('chai');
    expect(getTypedSlice(sample, 4, true)).toBe(sample);
  });

  it('computeGalleryPosition holds 20%, eases across middle 60%, and snaps on reducedMotion', () => {
    expect(computeGalleryPosition(0, 0, 1000, 6, false)).toBe(0);
    // p = 0.04 -> t = 0.2 -> f = 0.2 -> inside initial 20% hold
    expect(computeGalleryPosition(40, 0, 1000, 6, false)).toBe(0);
    // p = 0.1 -> t = 0.5 -> f = 0.5 -> midpoint of smoothstep = 0.5
    expect(computeGalleryPosition(100, 0, 1000, 6, false)).toBeCloseTo(0.5, 5);
    expect(computeGalleryPosition(1000, 0, 1000, 6, false)).toBe(5);
    // reducedMotion snaps at 0.5
    expect(computeGalleryPosition(80, 0, 1000, 6, true)).toBe(0);
    expect(computeGalleryPosition(120, 0, 1000, 6, true)).toBe(1);
  });

  it('computeDayIndex maps scroll offset to Morning (0), Daytime (1), Evening (2)', () => {
    expect(computeDayIndex(100, 2000, 1000)).toBe(0);
    expect(computeDayIndex(-500, 2000, 1000)).toBe(1);
    expect(computeDayIndex(-950, 2000, 1000)).toBe(2);
  });

  it('computeGalleryGeometry returns integer width, height, and step for various viewports', () => {
    const viewports: Array<[number, number]> = [
      [1366, 768],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
      [375, 812],
    ];
    for (const [vw, vh] of viewports) {
      const contentWidth = Math.min(1240, vw) - 48 - 12;
      const availableHeight = vh - 120;
      const geo = computeGalleryGeometry(contentWidth, availableHeight, 48);
      expect(Number.isInteger(geo.width)).toBe(true);
      expect(Number.isInteger(geo.height)).toBe(true);
      expect(Number.isInteger(geo.step)).toBe(true);
      expect(geo.scale).toBeCloseTo((geo.width - 4) / 1280, 10);
    }
  });

  it('snapToDevicePixel aligns offsets to exact device pixels for DPR 1, 1.25, 1.5, 2, 3', () => {
    const dprs = [1, 1.25, 1.5, 2, 3];
    const offsets = [-123.456, -0.33, 0, 17.89, 512.125];
    for (const dpr of dprs) {
      for (const offset of offsets) {
        const snapped = snapToDevicePixel(offset, dpr);
        expect(Math.abs(snapped * dpr - Math.round(snapped * dpr))).toBeLessThan(1e-9);
      }
    }
  });

  it('StashLandingPage renders isolated Stash landing without dashboard shell', () => {
    const html = renderToString(<StashLandingPage />);
    expect(html).toContain('Type it.');
    expect(html).toContain('Stash');
    expect(html).toContain('Sample shown, not live AI');
    expect(html).toContain('Inside the app.');
    expect(html).toContain('A day in ');
    expect(html).toContain('Continue with Google');
    expect(html).toContain('href="/login"');
    expect(html).not.toContain('global-workspace-header');
  });

  it('FinalCta renders h2 heading, sign-in link, and aria-hidden ShapeHero pills', () => {
    const html = renderToString(<FinalCta />);
    expect(html).toContain('<h2');
    expect(html).toContain('Your day, already figured out.');
    expect(html).toContain('Continue with Google');
    expect(html).toContain('href="/login"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('touch-pan-y');
    expect(html).toContain('<footer>Stash</footer>');
    const shapeMatches = html.match(/data-shape=""/g) ?? [];
    expect(shapeMatches).toHaveLength(18);
    expect(html).not.toContain('tabIndex="0"');
  });

  it('CTA pill data has 18 items, non-adjacent tones, ~40% white outline, and 18/14/10 breakpoint counts', () => {
    expect(CTA_PILLS).toHaveLength(18);
    for (let i = 1; i < CTA_PILLS.length; i++) {
      expect(CTA_PILLS[i].tone).not.toBe(CTA_PILLS[i - 1].tone);
    }
    const cardCount = CTA_PILLS.filter((p) => p.tone === 'card').length;
    expect(cardCount / CTA_PILLS.length).toBeGreaterThanOrEqual(0.35);
    expect(cardCount / CTA_PILLS.length).toBeLessThanOrEqual(0.45);

    expect(getCtaPillCount(1440)).toBe(18);
    expect(getCtaPillCount(1024)).toBe(18);
    expect(getCtaPillCount(1023)).toBe(14);
    expect(getCtaPillCount(640)).toBe(14);
    expect(getCtaPillCount(639)).toBe(10);
    expect(getCtaPillCount(375)).toBe(10);

    const phoneLabels = getCtaPillsForWidth(375).map((p) => p.content);
    for (const required of ['chai ₹40', 'gym', 'hackathon idea', 'DBMS notes', 'lab report']) {
      expect(phoneLabels).toContain(required);
    }
  });

  it('shouldFlipPillLabel flips only angles beyond +/-90 degrees', () => {
    expect(shouldFlipPillLabel(0)).toBe(false);
    expect(shouldFlipPillLabel(Math.PI / 4)).toBe(false);
    expect(shouldFlipPillLabel(Math.PI / 2)).toBe(false);
    expect(shouldFlipPillLabel(-Math.PI / 2)).toBe(false);
    expect(shouldFlipPillLabel(Math.PI * 2)).toBe(false);

    expect(shouldFlipPillLabel(Math.PI / 2 + 0.05)).toBe(true);
    expect(shouldFlipPillLabel(-Math.PI / 2 - 0.05)).toBe(true);
    expect(shouldFlipPillLabel(Math.PI)).toBe(true);
    expect(shouldFlipPillLabel(-Math.PI)).toBe(true);
    expect(shouldFlipPillLabel(Math.PI * 3)).toBe(true);
  });

  it('RootPage redirects authenticated users to /dashboard and renders landing when logged out', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    const loggedOut = await RootPage();
    expect(renderToString(loggedOut)).toContain('Type it.');

    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    await expect(RootPage()).rejects.toThrow('NEXT_REDIRECT:/dashboard');
  });

  it('DashboardPage redirects unauthenticated users to /', async () => {
    const origBypass = process.env.DEV_BYPASS_AUTH;
    delete process.env.DEV_BYPASS_AUTH;
    mockGetUser.mockResolvedValue({ data: { user: null } });

    await expect(DashboardPage()).rejects.toThrow('NEXT_REDIRECT:/');
    if (origBypass !== undefined) process.env.DEV_BYPASS_AUTH = origBypass;
  });
});
