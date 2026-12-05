'use client';

import React, { useEffect } from 'react';
import Lenis from 'lenis';

type ScrollListener = (scrollY: number) => void;

const listeners = new Set<ScrollListener>();
let currentFloatScrollY = 0;

/**
 * Returns Lenis' animated float scroll position when active,
 * falling back to native window.scrollY on touch or reduced-motion devices.
 */
export function getLandingScrollY(): number {
  if (typeof window === 'undefined') return 0;
  return currentFloatScrollY || window.scrollY;
}

export function subscribeLandingScroll(cb: ScrollListener): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function MarketingLenisProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    currentFloatScrollY = window.scrollY;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;

    const notify = (y: number) => {
      currentFloatScrollY = y;
      listeners.forEach((cb) => cb(y));
    };

    if (reduce || !finePointer) {
      const onNativeScroll = () => notify(window.scrollY);
      window.addEventListener('scroll', onNativeScroll, { passive: true });
      return () => {
        window.removeEventListener('scroll', onNativeScroll);
      };
    }

    const lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: true,
    });

    lenis.on('scroll', (e: { scroll: number }) => {
      notify(e.scroll);
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
