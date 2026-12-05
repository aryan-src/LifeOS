'use client';

import React, { useEffect, useRef, useState } from 'react';

export function StashFeatures() {
  const containerRef = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [hoursCount, setHoursCount] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setRevealed([true, true, true]);
      setHoursCount(6);
      return;
    }

    const el = containerRef.current;
    if (!el) return;

    const cards = Array.from(el.querySelectorAll<HTMLElement>('[data-feat-idx]'));
    let rafId = 0;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const idx = Number((entry.target as HTMLElement).dataset.featIdx);
          setRevealed((prev) => {
            const next: [boolean, boolean, boolean] = [...prev] as [boolean, boolean, boolean];
            next[idx] = true;
            return next;
          });
          io.unobserve(entry.target);

          if (idx === 1) {
            const start = performance.now();
            const step = (now: number) => {
              const k = Math.min(1, (now - start) / 1400);
              setHoursCount(Math.round(6 * k));
              if (k < 1) {
                rafId = requestAnimationFrame(step);
              }
            };
            rafId = requestAnimationFrame(step);
          }
        });
      },
      { threshold: 0.3 }
    );

    cards.forEach((c) => io.observe(c));

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
    };
  }, []);

  return (
    <section className="sl-wrap" ref={containerRef}>
      <div className={`sl-feat sl-rv${revealed[0] ? ' in' : ''}`} data-feat-idx="0">
        <div className="sl-txt">
          <h3>Say it. It’s filed.</h3>
          <p>
            Type a sentence. You get a clear entry to confirm, in whichever language you think in.
          </p>
        </div>
        <div className="sl-panel">
          <div className="sl-ph">
            <q>spent 40 on tea</q>
            <span className="sl-pill">Expense ₹40</span>
          </div>
          <div className="sl-ph">
            <q>चाय पर 40 रुपये खर्च हुए</q>
            <span className="sl-pill">Expense ₹40</span>
          </div>
          <div className="sl-ph">
            <q>chai pe 40 gaye</q>
            <span className="sl-pill">Expense ₹40</span>
          </div>
        </div>
      </div>

      <div className={`sl-feat sl-rv${revealed[1] ? ' in' : ''}`} data-feat-idx="1">
        <div className="sl-txt">
          <h3>See trouble before it’s trouble.</h3>
          <p>Estimated work against the evenings you actually have free.</p>
        </div>
        <div className="sl-panel">
          <b>Physics assignment</b>
          <div className="sl-num">
            <span>{hoursCount}</span>h{' '}
            <span className="sl-mute" style={{ fontSize: '0.35em' }}>
              left
            </span>
          </div>
          <div className="sl-meter">
            <i />
          </div>
          <p className="sl-mute" style={{ fontSize: '16px', marginTop: '12px' }}>
            2 free evenings before Friday
          </p>
        </div>
      </div>

      <div className={`sl-feat sl-rv${revealed[2] ? ' in' : ''}`} data-feat-idx="2">
        <div className="sl-txt">
          <h3>Know when the money runs out.</h3>
          <p>Your allowance, at your real pace. Not a guess.</p>
        </div>
        <div className="sl-panel sl-chart">
          <svg
            viewBox="0 0 400 200"
            role="img"
            aria-label="Spending trend reaching the limit on the 21st"
          >
            <line
              x1="10"
              y1="40"
              x2="390"
              y2="40"
              stroke="#D9E0D2"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
            <path
              pathLength={1}
              d="M10 180 C80 170 120 150 180 120 S300 60 360 40"
              fill="none"
              stroke="#0E4D2C"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <circle
              cx="360"
              cy="40"
              r="11"
              fill="#E4572E"
              stroke="#0C1F15"
              strokeWidth="3"
            />
          </svg>
          <p
            style={{
              font: '800 28px var(--font-display)',
              letterSpacing: '-0.03em',
              marginTop: '6px',
            }}
          >
            Runs out on the 21st
          </p>
        </div>
      </div>
    </section>
  );
}
