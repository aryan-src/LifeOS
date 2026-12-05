import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { WorkspaceHeader } from '@/components/navigation/workspace-header';
import { useUIStore } from '@/lib/store/use-ui-store';

describe('Header & Dock Visibility State Tests', () => {
  beforeEach(() => {
    useUIStore.setState({ isDockVisible: true });
  });

  it('renders WorkspaceHeader without the legacy sidebar burger button', () => {
    const html = renderToString(<WorkspaceHeader />);

    expect(html).not.toContain('aria-label="Hide dock navigation"');
    expect(html).not.toContain('aria-label="Show dock navigation"');
    expect(html).toContain('href="/dashboard"');
  });

  it('toggles isDockVisible state in useUIStore correctly', () => {
    expect(useUIStore.getState().isDockVisible).toBe(true);

    useUIStore.getState().toggleDock();
    expect(useUIStore.getState().isDockVisible).toBe(false);

    useUIStore.getState().toggleDock();
    expect(useUIStore.getState().isDockVisible).toBe(true);
  });
});
