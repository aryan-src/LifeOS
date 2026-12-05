'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { PRIMARY_NAV_ITEMS, isNavRouteActive } from '@/lib/navigation/nav-items';
import { useFocusTimerStore } from '@/lib/store/use-focus-timer-store';
import GradientMenu, { type GradientMenuItem } from '@/components/ui/gradient-menu';

const NAV_GRADIENTS: Record<string, { from: string; to: string }> = {
  '/dashboard': { from: '#1C5440', to: '#2A7B62' },
  '/projects': { from: '#56CCF2', to: '#2F80ED' },
  '/assignments': { from: '#FF9966', to: '#FF5E62' },
  '/habits': { from: '#10B981', to: '#059669' },
  '/finances': { from: '#a955ff', to: '#ea51ff' },
  '/notes': { from: '#F59E0B', to: '#D97706' },
};

export interface BottomNavProps {
  isHidden?: boolean;
  className?: string;
}

function isTextInputElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  if (el.tagName === 'INPUT') {
    const type = (el as HTMLInputElement).type?.toLowerCase();
    return type !== 'checkbox' && type !== 'radio' && type !== 'button' && type !== 'submit' && type !== 'reset';
  }
  return false;
}

export function BottomNav({ isHidden = false, className }: BottomNavProps) {
  const pathname = usePathname();
  const storeFullscreenFocus = useFocusTimerStore((s) => s.timer.isFullscreenOpen);
  const isFullscreenFocus =
    typeof window === 'undefined'
      ? useFocusTimerStore.getState().timer.isFullscreenOpen
      : storeFullscreenFocus;
  const [isMobileKeyboardOpen, setIsMobileKeyboardOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mobileQuery = window.matchMedia('(max-width: 767px)');

    const onFocusIn = (e: FocusEvent) => {
      if (mobileQuery.matches && isTextInputElement(e.target)) {
        setIsMobileKeyboardOpen(true);
      }
    };

    const onFocusOut = () => {
      // Defer check slightly so focus moving between two inputs doesn't flicker
      requestAnimationFrame(() => {
        if (!mobileQuery.matches || !isTextInputElement(document.activeElement)) {
          setIsMobileKeyboardOpen(false);
        }
      });
    };

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  const hidden = isHidden || isFullscreenFocus || isMobileKeyboardOpen;

  if (hidden) {
    return null;
  }

  const gradientItems: GradientMenuItem[] = PRIMARY_NAV_ITEMS.map((item) => {
    const grad = NAV_GRADIENTS[item.href] ?? { from: '#1C5440', to: '#2A7B62' };
    return {
      title: item.title,
      icon: item.icon,
      href: item.href,
      gradientFrom: grad.from,
      gradientTo: grad.to,
    };
  });

  return (
    <div
      data-purpose="bottom-nav-shell"
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 pointer-events-none flex justify-center md:bottom-3.5',
        className
      )}
    >
      {/* Desktop (>= 768px): floating GradientMenu pill centered at bottom */}
      <nav
        aria-label="Primary"
        data-purpose="bottom-nav-desktop"
        className="pointer-events-auto hidden md:flex h-[60px] items-center rounded-full border border-outline-variant/60 bg-surface-container-lowest/90 px-2.5 shadow-ambient backdrop-blur-md"
      >
        <GradientMenu items={gradientItems} activeHref={pathname ?? undefined} compact={true} />
      </nav>

      {/* Mobile (< 768px): full-width fixed bottom bar with safe-area inset */}
      <nav
        aria-label="Primary"
        data-purpose="bottom-nav-mobile"
        className="pointer-events-auto grid w-full grid-cols-6 border-t border-outline-variant/50 bg-surface/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-md md:hidden"
      >
        {PRIMARY_NAV_ITEMS.map((item) => {
          const isActive = isNavRouteActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              aria-label={item.title}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-secondary/50',
                isActive ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
              )}
            >
              <span
                className={cn(
                  'flex h-7 w-10 items-center justify-center rounded-full transition-colors duration-150 motion-reduce:transition-none',
                  isActive ? 'bg-primary text-on-primary shadow-xs' : 'bg-transparent'
                )}
              >
                {item.icon}
              </span>
              <span className="max-w-full truncate font-sans text-[10px] font-medium leading-tight">
                {item.title}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
