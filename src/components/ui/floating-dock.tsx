'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  LayoutGrid,
  Folder,
  ClipboardList,
  CheckCircle2,
  Wallet,
  FileText,
  Settings,
} from 'lucide-react';

export interface DockItem {
  title: string;
  icon: React.ReactNode;
  href: string;
}

export const DEFAULT_DOCK_ITEMS: DockItem[] = [
  {
    title: 'Dashboard',
    icon: <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    href: '/dashboard',
  },
  {
    title: 'Projects',
    icon: <Folder className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    href: '/projects',
  },
  {
    title: 'Assignments',
    icon: <ClipboardList className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    href: '/assignments',
  },
  {
    title: 'Habits',
    icon: <CheckCircle2 className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    href: '/habits',
  },
  {
    title: 'Expenses',
    icon: <Wallet className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    href: '/finances',
  },
  {
    title: 'Notes',
    icon: <FileText className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    href: '/notes',
  },
  {
    title: 'Settings',
    icon: <Settings className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    href: '/settings',
  },
];

export function isDockRouteActive(pathname: string | null | undefined, href: string): boolean {
  if (!pathname) return false;
  if (href === '/' || href === '/dashboard') {
    return pathname === '/' || pathname === '/dashboard';
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export interface FloatingDockProps {
  items?: DockItem[];
  desktopClassName?: string;
  mobileClassName?: string;
  className?: string;
  isHidden?: boolean;
}

/**
 * Docked full-height left sidebar rail on desktop (6 primary modules top, Settings bottom),
 * with a compact bottom toggle drawer on mobile.
 */
export function FloatingDock({
  items = DEFAULT_DOCK_ITEMS,
  desktopClassName,
  mobileClassName,
  className,
  isHidden = false,
}: FloatingDockProps) {
  const pathname = usePathname();
  const primaryItems = items.filter(
    (item) => item.href !== '/settings' && item.title.toLowerCase() !== 'settings'
  );
  const bottomItems = items.filter(
    (item) => item.href === '/settings' || item.title.toLowerCase() === 'settings'
  );

  const renderRailItem = (item: DockItem) => {
    const isActive = isDockRouteActive(pathname, item.href);
    const targetHref = item.href === '/' ? '/dashboard' : item.href;

    return (
      <div key={item.title} className="group relative flex items-center">
        <Link
          href={targetHref}
          prefetch={true}
          aria-label={item.title}
          aria-current={isActive ? 'page' : undefined}
          className={cn(
            'flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50',
            isActive
              ? 'bg-primary text-on-primary shadow-xs hover:opacity-95'
              : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
          )}
        >
          {item.icon}
        </Link>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-full ml-2.5 top-1/2 -translate-y-1/2 z-50 whitespace-nowrap rounded-md border border-outline-variant/50 bg-surface-container-lowest/95 px-2 py-0.5 font-mono text-[11px] font-medium text-on-surface opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
        >
          {item.title}
        </span>
      </div>
    );
  };

  return (
    <>
      <aside
        aria-label="Workspace modules"
        aria-hidden={isHidden}
        data-purpose="floating-dock-shell"
        inert={isHidden || undefined}
        className={cn(
          'relative z-30 hidden md:flex flex-col shrink-0 bg-surface transition-[width,opacity] duration-200 ease-out',
          isHidden
            ? 'w-0 border-r-0 opacity-0 overflow-hidden pointer-events-none'
            : 'w-14 border-r border-outline-variant/40 opacity-100',
          desktopClassName || className
        )}
      >
        <nav
          aria-label="Primary workspace navigation"
          data-purpose="floating-dock-pill"
          className="sticky top-12 h-[calc(100dvh-3rem)] w-full flex flex-col justify-between items-center py-4"
        >
          <div className="flex flex-col items-center gap-3">
            {primaryItems.map(renderRailItem)}
          </div>

          {bottomItems.length > 0 && (
            <div className="flex flex-col items-center gap-3">
              {bottomItems.map(renderRailItem)}
            </div>
          )}
        </nav>
      </aside>

      <FloatingDockMobile
        items={items}
        isHidden={isHidden}
        className={mobileClassName}
      />
    </>
  );
}

const FloatingDockMobile = ({
  items,
  isHidden = false,
  className,
}: {
  items: DockItem[];
  isHidden?: boolean;
  className?: string;
}) => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      data-purpose="floating-dock-mobile"
      aria-hidden={isHidden}
      inert={isHidden || undefined}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false);
        }
      }}
      className={cn(
        'fixed bottom-5 left-1/2 -translate-x-1/2 z-50 block md:hidden transition-all duration-200',
        isHidden
          ? 'pointer-events-none opacity-0 translate-y-6'
          : 'pointer-events-auto opacity-100 translate-y-0',
        className
      )}
    >
      <AnimatePresence>
        {open && !isHidden && (
          <motion.nav
            aria-label="Mobile workspace navigation"
            layoutId="nav"
            className="absolute inset-x-0 bottom-full mb-3 flex flex-col gap-2 items-center"
          >
            {items.map((item, idx) => {
              const isActive = isDockRouteActive(pathname, item.href);
              const targetHref = item.href === '/' ? '/dashboard' : item.href;

              return (
                <motion.div
                  key={item.title}
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                  animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          y: 10,
                          transition: { delay: idx * 0.05 },
                        }
                  }
                  transition={
                    shouldReduceMotion
                      ? { duration: 0.1 }
                      : { delay: (items.length - 1 - idx) * 0.05 }
                  }
                >
                  <Link
                    href={targetHref}
                    prefetch={true}
                    onClick={() => setOpen(false)}
                    aria-label={item.title}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-full shadow-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50',
                      isActive
                        ? 'bg-primary text-on-primary shadow-xs'
                        : 'bg-surface-container-lowest/95 text-on-surface-variant border border-outline-variant/50 hover:bg-surface-container hover:text-on-surface'
                    )}
                  >
                    {item.icon}
                  </Link>
                </motion.div>
              );
            })}
          </motion.nav>
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md bg-surface-container-lowest/95 border border-outline-variant/50 shadow-lg text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
        aria-label="Toggle navigation dock"
        aria-expanded={open}
      >
        <LayoutGrid className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
};
