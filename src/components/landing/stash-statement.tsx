'use client';

import React, { useEffect, useRef, useState } from 'react';
import { BRAND } from '@/lib/brand';
import { clamp } from '@/lib/landing/stash-helpers';
import { getLandingScrollY, subscribeLandingScroll } from './marketing-lenis-provider';

const STATEMENT_WORDS = 'Stop carrying everything in your head.'.split(' ');

export function StashStatement() {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const [litRatio, setLitRatio] = useState(0);
  const [subIn, setSubIn] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setLitRatio(1);
      setSubIn(true);
      return;
    }

    const update = () => {
      const el = headingRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const p = clamp(
        (window.innerHeight * 0.85 - rect.top) / (window.innerHeight * 0.7 + rect.height * 0.4),
        0,
        1
      );
      setLitRatio(p);
    };

    void getLandingScrollY();
    update();
    const unsub = subscribeLandingScroll(update);

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setSubIn(true);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.3 }
    );
    if (subRef.current) io.observe(subRef.current);

    return () => {
      unsub();
      io.disconnect();
    };
  }, []);

  return (
    <section className="sl-big">
      <div className="sl-wrap">
        <h2 ref={headingRef}>
          {STATEMENT_WORDS.map((word, idx) => (
            <span
              key={`${word}-${idx}`}
              className={`sl-w${idx / STATEMENT_WORDS.length < litRatio ? ' on' : ''}`}
            >
              {word}{' '}
            </span>
          ))}
        </h2>
        <p
          ref={subRef}
          className={`sl-mute sl-rv${subIn ? ' in' : ''}`}
          style={{
            marginTop: '32px',
            maxWidth: '600px',
            fontSize: 'clamp(18px, 2vw, 24px)',
            lineHeight: 1.5,
          }}
        >
          Type a deadline, an expense or an idea, in English, Hindi or Hinglish. {BRAND} files it and tells you what’s next.
        </p>
      </div>
    </section>
  );
}
