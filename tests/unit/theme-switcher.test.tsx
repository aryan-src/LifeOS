import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import SwitchButton from '@/components/ui/switch-button';
import { WorkspaceHeader } from '@/components/navigation/workspace-header';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('@/lib/store/use-ui-store', () => ({
  useUIStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({
      isDockVisible: true,
      toggleDock: vi.fn(),
      isLandingPage: false,
    }),
}));

describe('KokonutUI SwitchButton & WorkspaceHeader Integration', () => {
  it('renders SwitchButton with sun/moon WAAPI SVG parts and Light/Dark labels without SSR aria-pressed mismatch', () => {
    const html = renderToString(<SwitchButton size="sm" />).replace(/<!--.*?-->/g, '');

    expect(html).toContain('aria-label="Dark theme"');
    expect(html).not.toContain('aria-pressed=');
    expect(html).toContain('data-part="bite"');
    expect(html).toContain('data-part="disc"');
    expect(html).toContain('data-part="ray"');
    expect(html).toContain('data-index="7"');
    expect(html).toContain('data-part="label"');
    expect(html).toContain('Light');
    expect(html).toContain('Dark');
    expect(html).toContain('h-8');
  });

  it('omits visible text labels and uses square dimensions when showLabel is false', () => {
    const html = renderToString(<SwitchButton size="sm" showLabel={false} />).replace(/<!--.*?-->/g, '');

    expect(html).toContain('w-8');
    expect(html).toContain('px-0');
    expect(html).not.toContain('data-part="label"');
  });

  it('renders SwitchButton inside WorkspaceHeader in place of legacy toggle controls', () => {
    const html = renderToString(<WorkspaceHeader displayName="Aryan" />).replace(/<!--.*?-->/g, '');

    expect(html).toContain('data-purpose="global-workspace-header"');
    expect(html).toContain('aria-label="Dark theme"');
    expect(html).toContain('data-part="bite"');
    expect(html).toContain('data-part="disc"');
  });
});
