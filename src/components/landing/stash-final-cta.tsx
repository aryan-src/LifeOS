'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';

export function StashFinalCta() {
  const btnRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const el = btnRef.current;
    if (!el) return;

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - r.left - r.width / 2) * 0.2;
      const dy = (e.clientY - r.top - r.height / 2) * 0.3;
      el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    };

    const onLeave = () => {
      el.style.transform = '';
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <>
      <section className="sl-end">
        <div className="sl-wrap">
          <h2>Your day, already figured out.</h2>
          <Link ref={btnRef} className="sl-btn" href="/login">
            Continue with Google
          </Link>
        </div>
      </section>
      <footer>{BRAND}</footer>
    </>
  );
}
