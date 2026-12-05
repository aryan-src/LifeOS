'use client';

import React, { useEffect, useRef } from 'react';
import Image from 'next/image';
import { BRAND } from '@/lib/brand';
import {
  computeGalleryGeometry,
  computeGalleryPosition,
  snapToDevicePixel,
} from '@/lib/landing/stash-helpers';
import { getLandingScrollY, subscribeLandingScroll } from './marketing-lenis-provider';

const SIDEBAR_ICONS = ['▦', '▢', '✓', '₹', '≡', '◧'];
const HEATMAP_PALETTE = ['#E6E8DD', '#C9DCCB', '#9CC3A6', '#5E9A75', '#2F5C4A'];
const TOTAL_SCREENS = 6;

function MockAppShell({
  activeIdx,
  title,
  children,
}: {
  activeIdx: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="sl-a">
      <div className="top">
        <b className="lg">{BRAND}</b>
        <div className="srch">
          ✦ Try: 500 ki sabji li · DBMS assignment kal tak · gym kiya aaj
        </div>
        <span>Light</span>
        <span className="av">R</span>
        Riya
      </div>
      <div className="sd" aria-hidden="true">
        {SIDEBAR_ICONS.map((icon, idx) => (
          <i key={`${icon}-${idx}`} className={idx === activeIdx ? 'on' : undefined}>
            {icon}
          </i>
        ))}
      </div>
      <div className="pg">
        <h1>{title}</h1>
        {children}
      </div>
    </div>
  );
}

function MockCard({
  heading,
  right,
  children,
}: {
  heading: string;
  right?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="cd">
      <div className="ch">
        <span>{heading}</span>
        <span className="m">{right ?? ''}</span>
      </div>
      <div className="cb">{children}</div>
    </div>
  );
}

function MockRow({
  label,
  meta,
  done,
}: {
  label: React.ReactNode;
  meta: string;
  done?: boolean;
}) {
  return (
    <div className="r">
      <span style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        <i className={`ck${done ? ' ok' : ''}`} />
        {label}
      </span>
      <span className="mu">{meta}</span>
    </div>
  );
}

export function StashGallery() {
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const frameRefs = useRef<Array<HTMLDivElement | null>>([]);
  const scaleRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let insTop = 0;
    let insRange = 1;
    let step = 1280;
    let currentPos = 0;
    let targetPos = 0;
    let rafId = 0;

    const fit = () => {
      const ihd = headerRef.current;
      const vw = viewportRef.current;
      const trk = trackRef.current;
      if (!ihd || !vw || !trk) return;

      const bx = ihd.getBoundingClientRect();
      const aw = ihd.clientWidth - 12;
      const ah = vw.clientHeight - 14;
      const geo = computeGalleryGeometry(aw, ah, 48);

      frameRefs.current.forEach((f, idx) => {
        const sc = scaleRefs.current[idx];
        if (!f || !sc) return;
        f.style.width = `${geo.width}px`;
        f.style.height = `${geo.height}px`;
        sc.style.transform = `scale(${geo.scale})`;
      });

      const padLeft = parseFloat(getComputedStyle(ihd).paddingLeft || '0');
      trk.style.left = `${Math.round(bx.left + padLeft)}px`;
      step = geo.step;
    };

    const measure = () => {
      const el = sectionRef.current;
      if (!el) return;
      insTop = el.getBoundingClientRect().top + window.scrollY;
      insRange = Math.max(1, el.offsetHeight - window.innerHeight);
    };

    const tick = () => {
      const sy = getLandingScrollY();
      targetPos = computeGalleryPosition(sy, insTop, insRange, TOTAL_SCREENS, reduce);
      currentPos = reduce ? targetPos : currentPos + (targetPos - currentPos) * 0.14;

      if (Math.abs(targetPos - currentPos) < 0.0004) {
        currentPos = targetPos;
        rafId = 0;
      } else {
        rafId = requestAnimationFrame(tick);
      }

      if (trackRef.current) {
        const dpr = window.devicePixelRatio || 1;
        const snappedX = snapToDevicePixel(-currentPos * step, dpr);
        trackRef.current.style.transform = `translate3d(${snappedX}px, 0, 0)`;
      }
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const onResize = () => {
      fit();
      measure();
      schedule();
    };

    fit();
    measure();
    currentPos = computeGalleryPosition(
      getLandingScrollY(),
      insTop,
      insRange,
      TOTAL_SCREENS,
      reduce
    );
    schedule();

    const timer = setTimeout(() => {
      fit();
      measure();
      schedule();
    }, 500);

    const unsubScroll = subscribeLandingScroll(schedule);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(rafId);
      unsubScroll();
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const screens: Array<{ key: string; node: React.ReactNode }> = [
    {
      key: 'dashboard',
      node: (
        <MockAppShell activeIdx={0} title="Good morning, Riya">
          <div className="gr" style={{ gridTemplateColumns: '372px 1fr', alignItems: 'start' }}>
            <div className="gr">
              <div className="gr" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <MockCard heading="LIFE SCORE">
                  <span className="big">72</span> <span className="mu">/ 100</span>
                  <div className="bar">
                    <i style={{ width: '72%' }} />
                  </div>
                </MockCard>
                <MockCard heading="TIME FOCUSED">
                  <span className="big">2h 10m</span> <span className="mu">/ 4h</span>
                  <div className="bar">
                    <i style={{ width: '54%' }} />
                  </div>
                </MockCard>
              </div>
              <MockCard heading="Daily Streak" right="6 days">
                <div style={{ display: 'flex', justifyContent: 'space-between', textAlign: 'center' }}>
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, idx) => (
                    <span key={`${d}-${idx}`}>
                      <span className="mu">{d}</span>
                      <br />
                      <b style={{ color: idx < 6 ? '#2F5C4A' : '#C9CCBF' }}>●</b>
                    </span>
                  ))}
                </div>
              </MockCard>
              <MockCard heading="Expenses" right="₹3,160">
                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                  <div
                    style={{
                      width: '120px',
                      height: '120px',
                      borderRadius: '50%',
                      background:
                        'conic-gradient(#4D7A64 0 40%,#C98B6B 40% 60%,#B6C6B8 60% 75%,#DDB9AA 75% 90%,#E6E3D8 90%)',
                      display: 'grid',
                      placeItems: 'center',
                      flex: 'none',
                    }}
                  >
                    <div
                      style={{
                        width: '78px',
                        height: '78px',
                        borderRadius: '50%',
                        background: '#FBFAF4',
                        display: 'grid',
                        placeItems: 'center',
                        font: '500 14px var(--font-mono)',
                      }}
                    >
                      63%
                    </div>
                  </div>
                  <div style={{ flex: 1, fontSize: '14px' }}>
                    <div
                      className="r"
                      style={{
                        borderRadius: '99px',
                        background: '#F1EFE6',
                        padding: '9px 16px',
                        marginBottom: '8px',
                        border: 0,
                      }}
                    >
                      <span>
                        <b style={{ color: '#4D7A64' }}>●</b> Grocery
                      </span>
                      <span className="m">₹1,260</span>
                    </div>
                    <div
                      className="r"
                      style={{
                        borderRadius: '99px',
                        background: '#F1EFE6',
                        padding: '9px 16px',
                        marginBottom: '8px',
                        border: 0,
                      }}
                    >
                      <span>
                        <b style={{ color: '#C98B6B' }}>●</b> Canteen
                      </span>
                      <span className="m">₹640</span>
                    </div>
                  </div>
                </div>
              </MockCard>
            </div>

            <MockCard heading="Today" right="Morning">
              <div
                style={{
                  background: '#E6EADB',
                  borderRadius: '14px',
                  padding: '16px 18px',
                  marginBottom: '12px',
                }}
              >
                Submit physics assignment
                <br />
                <span
                  style={{
                    display: 'inline-block',
                    marginTop: '12px',
                    background: '#2F5C4A',
                    color: '#fff',
                    borderRadius: '99px',
                    padding: '9px 20px',
                    fontWeight: 600,
                  }}
                >
                  ▶ Start my day
                </span>
              </div>
              <MockRow label="Lab report outline" meta="45m" />
              <MockRow label="Read chapter 4" meta="1h" />
              <MockRow label="Plan next week" meta="30m" />
              <MockRow label="Email professor" meta="Done" done />
              <MockRow label="Gym" meta="Habit" />
            </MockCard>
          </div>
        </MockAppShell>
      ),
    },
    {
      key: 'assignments',
      node: (
        <MockAppShell activeIdx={2} title="Assignments">
          <MockCard heading="This week">
            <span style={{ display: 'flex', gap: '28px' }}>
              <span>
                <b className="m">1</b> overdue
              </span>
              <span>
                <b className="m">3</b> due this week
              </span>
              <span className="mu">Next: Physics, Friday</span>
            </span>
          </MockCard>
          <div
            className="gr"
            style={{ gridTemplateColumns: '1.6fr 1fr', marginTop: '16px', alignItems: 'start' }}
          >
            <MockCard heading="Today's" right="1 item">
              <MockRow label="English reading response" meta="Due 6 pm" />
            </MockCard>
            <div className="gr">
              <MockCard heading="Upcoming" right="3">
                <MockRow
                  label={
                    <>
                      Physics lab report <span className="pill rk">At risk</span>
                    </>
                  }
                  meta="Fri"
                />
                <MockRow label="Maths worksheet 5" meta="Mon" />
                <MockRow label="DBMS mini project" meta="Wed" />
              </MockCard>
              <MockCard heading="Overdue" right="1">
                <MockRow label="Chemistry quiz notes" meta="2 days ago" />
              </MockCard>
            </div>
          </div>
        </MockAppShell>
      ),
    },
    {
      key: 'expenses',
      node: (
        <Image
          src="/landing/screens/expenses.jpg"
          alt="Expenses screen showing monthly summary, 7-day pace, and category breakdown"
          width={2560}
          height={1440}
          sizes="(max-width: 860px) 95vw, 1180px"
          unoptimized
          priority={false}
          style={{
            width: '1280px',
            height: '720px',
            display: 'block',
            objectFit: 'cover',
            imageRendering: 'auto',
          }}
        />
      ),
    },
    {
      key: 'habits',
      node: (
        <MockAppShell activeIdx={2} title="Habits">
          <div
            className="gr"
            style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '16px' }}
          >
            <MockCard heading="ACTIVE HABITS">
              <span className="big">4</span> habits
            </MockCard>
            <MockCard heading="TODAY">
              <span className="big">3/4</span>
              <div className="bar">
                <i style={{ width: '75%' }} />
              </div>
            </MockCard>
            <MockCard heading="BEST STREAK">
              <span className="big">12D</span>
            </MockCard>
            <MockCard heading="WEEKLY PACE">
              <span className="big">78%</span>
            </MockCard>
          </div>
          <div className="gr" style={{ gridTemplateColumns: '1.5fr 1fr', alignItems: 'start' }}>
            <MockCard heading="Today">
              <MockRow label="Gym" meta="Streak 12" done />
              <MockRow label="Meditation 10 min" meta="Streak 6" done />
              <MockRow label="Read 20 pages" meta="Streak 4" done />
              <MockRow label="Drink 8 glasses of water" meta="Streak 2" />
            </MockCard>
            <MockCard heading="Activity" right="35 days">
              <div className="hm">
                {Array.from({ length: 35 }).map((_, idx) => {
                  const level = idx > 33 ? 0 : (idx * 7 + 3) % 5;
                  return <i key={idx} style={{ background: HEATMAP_PALETTE[level] }} />;
                })}
              </div>
            </MockCard>
          </div>
        </MockAppShell>
      ),
    },
    {
      key: 'projects',
      node: (
        <Image
          src="/landing/screens/projects.jpg"
          alt="Projects Kanban board showing backlog, active, paused, and completed projects"
          width={2560}
          height={1440}
          sizes="(max-width: 860px) 95vw, 1180px"
          unoptimized
          priority={false}
          style={{
            width: '1280px',
            height: '720px',
            display: 'block',
            objectFit: 'cover',
            imageRendering: 'auto',
          }}
        />
      ),
    },
    {
      key: 'notes',
      node: (
        <MockAppShell activeIdx={4} title="Notes">
          <div className="gr" style={{ gridTemplateColumns: '360px 1fr', alignItems: 'start' }}>
            <div>
              {[
                {
                  t: 'Physics revision plan',
                  x: 'Chapters 3 to 6, two past papers',
                  selected: true,
                },
                {
                  t: 'DBMS viva questions',
                  x: 'Normalisation, joins, ER diagrams',
                  selected: false,
                },
                {
                  t: 'Hackathon ideas',
                  x: 'Campus safety app, study planner',
                  selected: false,
                },
              ].map((note) => (
                <div
                  key={note.t}
                  className="cd"
                  style={{
                    border: note.selected ? '2px solid #2F5C4A' : undefined,
                    padding: '14px 18px',
                    marginBottom: '12px',
                  }}
                >
                  <b>{note.t}</b>
                  <p className="mu" style={{ fontSize: '15px', margin: '4px 0' }}>
                    {note.x}
                  </p>
                  <span className="pill rk m">#study</span>
                </div>
              ))}
            </div>
            <MockCard heading="● Saved">
              <h2
                style={{
                  font: '600 34px var(--font-serif)',
                  margin: '6px 0 14px',
                  letterSpacing: 0,
                }}
              >
                Physics revision plan
              </h2>
              <p>Chapters 3 to 6 before Friday.</p>
              <p style={{ marginTop: '12px' }}>
                1. Redo the optics numericals
                <br />
                2. Solve two past papers, timed
                <br />
                3. Ask sir about the lab report format
              </p>
            </MockCard>
          </div>
        </MockAppShell>
      ),
    },
  ];

  return (
    <section className="sl-ins" id="ins" ref={sectionRef} aria-label="Inside the app">
      <div className="sl-pin2">
        <div className="sl-wrap sl-ih" ref={headerRef}>
          <h2>Inside the app.</h2>
        </div>
        <div className="sl-vw" ref={viewportRef}>
          <div className="sl-trk" ref={trackRef}>
            {screens.map((screen, idx) => (
              <div
                key={screen.key}
                className="sl-fr"
                ref={(el) => {
                  frameRefs.current[idx] = el;
                }}
              >
                <div
                  className="sl-sc"
                  ref={(el) => {
                    scaleRefs.current[idx] = el;
                  }}
                >
                  {screen.node}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
