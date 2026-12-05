'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { HERO_EXAMPLES, getTypedSlice } from '@/lib/landing/stash-helpers';

export function StashHeroDemo() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [autoCycle, setAutoCycle] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const visRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const current = HERO_EXAMPLES[activeIndex] ?? HERO_EXAMPLES[0];

  useEffect(() => {
    if (reducedMotion) {
      setCharCount(current.text.length);
      setShowResult(true);
      return;
    }

    setCharCount(0);
    setShowResult(false);

    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | undefined;
    let n = 0;

    const tick = () => {
      if (cancelled) return;
      n += 1;
      setCharCount(n);
      if (n < current.text.length) {
        timerId = setTimeout(tick, 34 + Math.random() * 30);
      } else {
        timerId = setTimeout(() => {
          if (cancelled) return;
          setShowResult(true);
          if (autoCycle) {
            timerId = setTimeout(() => {
              if (!cancelled) {
                setActiveIndex((prev) => (prev + 1) % HERO_EXAMPLES.length);
              }
            }, 3400);
          }
        }, 360);
      }
    };

    timerId = setTimeout(tick, 180);
    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [activeIndex, autoCycle, current.text.length, reducedMotion]);

  // Pointer parallax on floating cards (desktop fine pointer only, disabled on reduced-motion)
  useEffect(() => {
    if (typeof window === 'undefined' || reducedMotion) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const onPointerMove = (ev: PointerEvent) => {
      const container = visRef.current;
      if (!container) return;
      const x = ev.clientX / window.innerWidth - 0.5;
      const y = ev.clientY / window.innerHeight - 0.5;
      Array.from(container.children).forEach((child) => {
        const el = child as HTMLElement;
        const depth = Number(el.dataset.d || '10');
        el.style.translate = `${(-x * depth * 2).toFixed(1)}px ${(-y * depth * 2).toFixed(1)}px`;
      });
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onPointerMove);
    };
  }, [reducedMotion]);

  const handleSelectExample = (index: number) => {
    setAutoCycle(false);
    setActiveIndex(index);
  };

  const typedText = getTypedSlice(current.text, charCount, reducedMotion);
  const displaySpent = showResult ? current.spent : 3160;
  const displayRow = showResult ? current.row : null;

  return (
    <div className="sl-hg">
      <div>
        <div className="sl-bar" aria-live="polite">
          <div className="sl-typed">
            <span>{typedText}</span>
            {!reducedMotion && <span className="sl-caret" aria-hidden="true" />}
          </div>
          <div className="sl-chips">
            {showResult &&
              current.chips.map((chip, idx) => (
                <span
                  key={`${current.id}-${chip}`}
                  className="sl-pill"
                  style={{ animationDelay: `${idx * 0.16}s` }}
                >
                  {chip}
                </span>
              ))}
          </div>
        </div>

        <div className="sl-example-btns" role="group" aria-label="Sample prompts">
          {HERO_EXAMPLES.map((ex, idx) => (
            <button
              key={ex.id}
              type="button"
              className="sl-example-btn"
              aria-pressed={!autoCycle && activeIndex === idx}
              onClick={() => handleSelectExample(idx)}
            >
              {ex.label}
            </button>
          ))}
        </div>

        <p className="sl-sub">
          Expenses, tasks, deadlines and habits. In English, Hindi or Hinglish. Sample shown, not live AI.
        </p>
        <div className="sl-cta">
          <Link className="sl-btn" href="/login">
            Continue with Google
          </Link>
        </div>
      </div>

      <div className="sl-vis" ref={visRef} aria-hidden="true">
        <div className="sl-fl sl-risk" data-d="26">
          At risk: Physics
        </div>

        <div className="sl-fl sl-card sl-dash" data-d="12">
          <h4>Today</h4>
          <div>
            {displayRow && (
              <div className="sl-tk new">
                <i />
                <span>{displayRow[0]}</span>
                <em>{displayRow[1]}</em>
              </div>
            )}
            <div className="sl-tk">
              <i />
              <span>Lab report outline</span>
              <em>45m</em>
            </div>
            <div className="sl-tk">
              <i />
              <span>Read chapter 4</span>
              <em>1h</em>
            </div>
            <div className="sl-tk">
              <i className="ok" />
              <span>Email professor</span>
              <em>Done</em>
            </div>
          </div>
        </div>

        <div className="sl-fl sl-card sl-fin" data-d="22">
          <h4>Spent this month</h4>
          <b>₹{displaySpent.toLocaleString('en-IN')}</b>
          <p style={{ fontSize: '14px' }}>of ₹5,000 allowance</p>
        </div>

        <div className="sl-fl sl-focus" data-d="34">
          <b>2h 10m</b>
          focus today
        </div>
      </div>
    </div>
  );
}
