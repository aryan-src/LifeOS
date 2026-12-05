'use client';

import React, { Suspense, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { BottomNav } from '@/components/layout/bottom-nav';
import { GlobalFocusController } from '@/components/focus/global-focus-controller';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { useUIStore } from '@/lib/store/use-ui-store';

function AppShellContent({
  children,
  header,
  initialTheme,
}: {
  children: React.ReactNode;
  header?: React.ReactNode;
  initialTheme?: string | null;
}) {
  const pathname = usePathname();
  const storeIsDockVisible = useUIStore((state) => state.isDockVisible);
  const setDockVisible = useUIStore((state) => state.setDockVisible);
  const storeIsModalOpen = useUIStore((state) => state.isModalOpen);
  const storeIsCreateProjectOpen = useUIStore((state) => state.isCreateProjectOpen);
  const storeIsLandingPage = useUIStore((state) => state.isLandingPage);

  const ssrState = typeof window === 'undefined' ? useUIStore.getState() : null;
  const isDockVisible = ssrState?.isDockVisible ?? storeIsDockVisible;
  const isModalOpen = ssrState?.isModalOpen ?? storeIsModalOpen;
  const isCreateProjectOpen = ssrState?.isCreateProjectOpen ?? storeIsCreateProjectOpen;
  const isLandingPage = ssrState?.isLandingPage ?? storeIsLandingPage;

  const isModalActive = isModalOpen || isCreateProjectOpen;
  const isDockHidden = isLandingPage || isModalActive || !isDockVisible;

  useEffect(() => {
    try {
      const saved = localStorage.getItem('lifeos_dock_visible');
      if (saved !== null) {
        setDockVisible(saved === 'true');
      }
    } catch {
      // ignore storage errors
    }
  }, [setDockVisible]);

  const isAuthPage =
    pathname?.startsWith('/login') ||
    pathname?.startsWith('/auth');

  const isPublicOrExcludedPage =
    pathname === '/' ||
    pathname?.startsWith('/login') ||
    pathname?.startsWith('/auth') ||
    pathname?.startsWith('/privacy') ||
    pathname?.startsWith('/license');

  if (isAuthPage) {
    return (
      <ThemeProvider initialTheme={initialTheme}>
        <main className="min-h-screen w-full bg-surface text-on-surface selection:bg-secondary/20 selection:text-on-surface transition-colors duration-200">
          {children}
        </main>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider initialTheme={initialTheme}>
      <GlobalFocusController />
      <div
        data-purpose="app-shell-root"
        className="min-h-screen w-full flex flex-col bg-surface text-on-surface selection:bg-secondary/20 selection:text-on-surface transition-colors duration-200"
      >
        {header}
        <div className="flex-1 flex flex-col min-w-0" data-purpose="workspace-body">
          {!isPublicOrExcludedPage && <BottomNav isHidden={isDockHidden} />}
          {children}
        </div>
      </div>
    </ThemeProvider>
  );
}

export function AppShell({
  children,
  header,
  initialTheme,
}: {
  children: React.ReactNode;
  header?: React.ReactNode;
  initialTheme?: string | null;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full flex flex-col bg-surface text-on-surface">
          {header}
          {children}
        </div>
      }
    >
      <AppShellContent header={header} initialTheme={initialTheme}>
        {children}
      </AppShellContent>
    </Suspense>
  );
}
