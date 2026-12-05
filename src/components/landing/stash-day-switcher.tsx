'use client';

import React, { useEffect, useRef, useState } from 'react';
import { BRAND } from '@/lib/brand';
import { DAY_MODES, computeDayIndex } from '@/lib/landing/stash-helpers';
import { subscribeLandingScroll } from './marketing-lenis-provider';

export function StashDaySwitcher() {
  const sectionRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [displayedIndex, setDisplayedIndex] = useState(0);
  const [fading, setFading] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (activeIndex === displayedIndex) return;
    if (reducedMotion) {
      setDisplayedIndex(activeIndex);
      setFading(false);
      return;
    }

    setFading(true);
    const timer = setTimeout(() => {
      setDisplayedIndex(activeIndex);
      setFading(false);
    }, 120);
    return () => clearTimeout(timer);
  }, [activeIndex, displayedIndex, reducedMotion]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateFromScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const idx = computeDayIndex(rect.top, el.offsetHeight, window.innerHeight);
      setActiveIndex((prev) => (prev !== idx ? idx : prev));
    };

    updateFromScroll();
    return subscribeLandingScroll(updateFromScroll);
  }, []);

  const handleTabClick = (idx: number) => {
    setActiveIndex(idx);
    const el = sectionRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const targetY =
      window.scrollY + rect.top + ((rect.height - window.innerHeight) * (idx + 0.5)) / 3;
    window.scrollTo({
      top: targetY,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % DAY_MODES.length;
      setActiveIndex(next);
      tabRefs.current[next]?.focus();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx + DAY_MODES.length - 1) % DAY_MODES.length;
      setActiveIndex(prev);
      tabRefs.current[prev]?.focus();
    }
  };

  const currentMode = DAY_MODES[displayedIndex] ?? DAY_MODES[0];

  return (
    <section className="sl-day" id="day" ref={sectionRef}>
      <div className="sl-pin">
        <div className="sl-wrap" style={{ width: '100%' }}>
          <h2>
            A day in <mark>{BRAND}</mark>.
          </h2>
          <div className="sl-dp" data-m={activeIndex}>
            <div className="sl-tabs" role="tablist" aria-label="Time of day">
              {DAY_MODES.map((mode, idx) => (
                <button
                  key={mode.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={activeIndex === idx}
                  tabIndex={activeIndex === idx ? 0 : -1}
                  onClick={() => handleTabClick(idx)}
                  onKeyDown={(e) => handleKeyDown(e, idx)}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <div className={`sl-dl${fading ? ' fade' : ''}`} role="tabpanel" aria-live="polite">
              {currentMode.rows.map(([label, detail]) => (
                <div key={label} className="r">
                  <b>{label}</b>
                  <span>{detail}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
