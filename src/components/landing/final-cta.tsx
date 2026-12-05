'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import ShapeHero from '@/components/kokonutui/shape-hero';
import { CTA_PILL_COUNTS, getCtaPillsForWidth } from '@/components/landing/cta-pills';

function useCtaPills() {
  const [count, setCount] = useState<number>(CTA_PILL_COUNTS.desktop);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => {
      const nextCount = getCtaPillsForWidth(window.innerWidth).length;
      setCount((prev) => (prev === nextCount ? prev : nextCount));
    };
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  return getCtaPillsForWidth(
    count === CTA_PILL_COUNTS.desktop
      ? 1024
      : count === CTA_PILL_COUNTS.tablet
        ? 640
        : 375
  );
}

export function FinalCta() {
  const shapes = useCtaPills();

  return (
    <>
      <ShapeHero
        as="h2"
        fill={1}
        shapes={shapes}
        title="Your day, already figured out."
        description={`Expenses, tasks, deadlines and habits — all in ${BRAND}.`}
        className="min-h-[600px] sm:min-h-[680px] border-t-2 border-[var(--ink)] bg-[var(--bg)] text-[var(--ink)] [&_h2]:font-[var(--font-display)] [&_h2]:font-extrabold [&_h2]:tracking-[-0.035em] [&_h2]:text-[clamp(38px,6.4vw,88px)] [&_h2]:leading-[0.98] [&_p]:text-[var(--mute)]"
        actions={
          <Link className="sl-btn" href="/login">
            Continue with Google
          </Link>
        }
      />
      <footer>{BRAND}</footer>
    </>
  );
}

export const FinalCTA = FinalCta;
