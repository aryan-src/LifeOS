import { describe, it, expect, beforeEach, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { WorkspaceMain } from '@/components/layout/workspace-main';
import { AppShell } from '@/components/layout/app-shell';
import { useUIStore } from '@/lib/store/use-ui-store';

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

describe('WorkspaceMain docked sidebar layout', () => {
  beforeEach(() => {
    useUIStore.setState({
      isDockVisible: true,
      isModalOpen: false,
      isCreateProjectOpen: false,
      isLandingPage: false,
    });
  });

  it('renders flex-1 main beside docked desktop sidebar and keeps mobile bottom clearance when visible', () => {
    const html = renderToString(
      <WorkspaceMain>
        <div>Dashboard Content</div>
      </WorkspaceMain>
    );

    expect(html).toContain('flex-1 flex flex-col bg-surface');
    expect(html).toContain('pb-[calc(var(--bottom-nav-h,76px)+env(safe-area-inset-bottom,0px)+16px)]');
    expect(html).not.toContain('md:pl-24');
    expect(html).not.toContain('var(--footer-content-padding');
    expect(html).not.toContain('pb-24');
    expect(html).not.toContain('pb-28');
  });

  it('uses compact pb-6 md:pb-8 when sidebar navigation is hidden', () => {
    useUIStore.setState({ isDockVisible: false });

    const html = renderToString(
      <WorkspaceMain>
        <div>Dashboard Content</div>
      </WorkspaceMain>
    );

    expect(html).toContain('pb-6 md:pb-8');
    expect(html).not.toContain('pb-20');
  });

  it('uses compact pb-6 md:pb-8 when modal is open even if sidebar is marked visible', () => {
    useUIStore.setState({ isDockVisible: true, isModalOpen: true });

    const html = renderToString(
      <WorkspaceMain>
        <div>Dashboard Content</div>
      </WorkspaceMain>
    );

    expect(html).toContain('pb-6 md:pb-8');
    expect(html).not.toContain('pb-20');
  });

  it('renders AppShell workspace-body flex container with docked sidebar and WorkspaceMain', () => {
    const html = renderToString(
      <AppShell>
        <WorkspaceMain>
          <div>Page Content</div>
        </WorkspaceMain>
      </AppShell>
    );

    expect(html).toContain('data-purpose="workspace-body"');
    expect(html).toContain('data-purpose="bottom-nav-shell"');
    expect(html).toContain('data-purpose="workspace-main"');
    expect(html).not.toContain('data-purpose="floating-dock-shell"');
    expect(html).not.toContain('liquid-footer-strip');
  });
});
