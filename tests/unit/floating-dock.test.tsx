import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  FloatingDock,
  DEFAULT_DOCK_ITEMS,
  isDockRouteActive,
} from '@/components/ui/floating-dock';
import { AppShell } from '@/components/layout/app-shell';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

describe('FloatingDock Sidebar Navigation System', () => {
  it('defines the 7 Stitch core modules with correct routes', () => {
    expect(DEFAULT_DOCK_ITEMS.length).toBe(7);
    const titles = DEFAULT_DOCK_ITEMS.map((item) => item.title);
    expect(titles).toEqual([
      'Dashboard',
      'Projects',
      'Assignments',
      'Habits',
      'Expenses',
      'Notes',
      'Settings',
    ]);

    const routes = DEFAULT_DOCK_ITEMS.map((item) => item.href);
    expect(routes).toEqual([
      '/dashboard',
      '/projects',
      '/assignments',
      '/habits',
      '/finances',
      '/notes',
      '/settings',
    ]);
  });

  it('derives active state accurately from current route', () => {
    expect(isDockRouteActive('/dashboard', '/dashboard')).toBe(true);
    expect(isDockRouteActive('/', '/dashboard')).toBe(true);
    expect(isDockRouteActive('/projects/abc', '/projects')).toBe(true);
    expect(isDockRouteActive('/finances', '/habits')).toBe(false);
  });

  it('renders docked full-height left sidebar rail with 6 top modules, bottom-docked Settings, and mobile toggle', () => {
    const html = renderToString(<FloatingDock />);
    expect(html).toContain('data-purpose="floating-dock-shell"');
    expect(html).toContain('w-14 border-r border-outline-variant/40');
    expect(html).toContain('data-purpose="floating-dock-pill"');
    expect(html).toContain('aria-label="Primary workspace navigation"');
    expect(html).toContain('flex-col justify-between items-center py-4');
    expect(html).toContain('data-purpose="floating-dock-mobile"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('bg-primary text-on-primary');
    expect(html).toContain('bg-surface-container text-on-surface-variant');
    expect(html).toContain('aria-label="Dashboard"');
    expect(html).toContain('aria-label="Projects"');
    expect(html).toContain('aria-label="Assignments"');
    expect(html).toContain('aria-label="Habits"');
    expect(html).toContain('aria-label="Expenses"');
    expect(html).toContain('aria-label="Notes"');
    expect(html).toContain('aria-label="Settings"');

    // Settings is placed in the bottom container separate from top 6 modules
    const navMatch = html.match(/<nav[^>]*data-purpose="floating-dock-pill"[^>]*>([\s\S]*?)<\/nav>/);
    expect(navMatch).toBeTruthy();
    const navBody = navMatch?.[1] ?? '';
    const settingsPos = navBody.indexOf('aria-label="Settings"');
    const notesPos = navBody.indexOf('aria-label="Notes"');
    expect(notesPos).toBeGreaterThan(-1);
    expect(settingsPos).toBeGreaterThan(notesPos);
  });

  it('renders AppShell with workspace-body flex layout and BottomNav dock', () => {
    const html = renderToString(
      <AppShell>
        <div>Content</div>
      </AppShell>
    );

    expect(html).toContain('data-purpose="workspace-body"');
    expect(html).toContain('flex-1 flex flex-col min-w-0');
    expect(html).toContain('data-purpose="bottom-nav-shell"');
    expect(html).not.toContain('data-purpose="floating-dock-shell"');
    expect(html).toContain('bg-surface text-on-surface');
    expect(html).not.toContain('liquid-footer-strip');
  });
});
