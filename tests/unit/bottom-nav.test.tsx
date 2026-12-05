import { describe, it, expect, beforeEach, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';

let mockPathname = '/dashboard';

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

import { BottomNav } from '@/components/layout/bottom-nav';
import { AppShell } from '@/components/layout/app-shell';
import { PRIMARY_NAV_ITEMS } from '@/lib/navigation/nav-items';
import { useFocusTimerStore } from '@/lib/store/use-focus-timer-store';
import { useUIStore } from '@/lib/store/use-ui-store';

describe('BottomNav Dock', () => {
  beforeEach(() => {
    mockPathname = '/dashboard';
    useUIStore.setState({
      isDockVisible: true,
      isModalOpen: false,
      isCreateProjectOpen: false,
      isLandingPage: false,
    });
    useFocusTimerStore.setState((state) => ({
      timer: { ...state.timer, isFullscreenOpen: false },
    }));
  });

  it('renders all 6 primary destinations with exact hrefs and >= 44px mobile tap targets', () => {
    const html = renderToString(<BottomNav />);

    expect(PRIMARY_NAV_ITEMS.map((i) => i.href)).toEqual([
      '/dashboard',
      '/projects',
      '/assignments',
      '/habits',
      '/finances',
      '/notes',
    ]);

    for (const item of PRIMARY_NAV_ITEMS) {
      expect(html).toContain(`href="${item.href}"`);
      expect(html).toContain(`aria-label="${item.title}"`);
    }

    expect(html).toContain('aria-label="Primary"');
    expect(html).toContain('grid-cols-6');
    expect(html).toContain('min-h-[44px] min-w-[44px]');
  });

  it('marks active route and nested routes with aria-current="page"', () => {
    mockPathname = '/projects/abc-123';
    const html = renderToString(<BottomNav />);
    expect(html).toContain('aria-label="Projects" aria-current="page"');
    expect(html).not.toContain('aria-label="Dashboard" aria-current="page"');

    mockPathname = '/finances';
    const financesHtml = renderToString(<BottomNav />);
    expect(financesHtml).toContain('aria-label="Expenses" aria-current="page"');
  });

  it('hides during full-screen focus view and on landing/login routes', () => {
    useFocusTimerStore.setState((state) => ({
      timer: { ...state.timer, isFullscreenOpen: true },
    }));
    expect(renderToString(<BottomNav />)).toBe('');

    useFocusTimerStore.setState((state) => ({
      timer: { ...state.timer, isFullscreenOpen: false },
    }));

    mockPathname = '/';
    expect(
      renderToString(
        <AppShell>
          <div>Landing</div>
        </AppShell>
      )
    ).not.toContain('data-purpose="bottom-nav-shell"');

    mockPathname = '/login';
    expect(
      renderToString(
        <AppShell>
          <div>Login</div>
        </AppShell>
      )
    ).not.toContain('data-purpose="bottom-nav-shell"');
  });
});
