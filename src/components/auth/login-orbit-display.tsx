import React from 'react';
import {
  BookOpen,
  Calendar,
  CheckSquare,
  FileText,
  Flame,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { BRAND } from '@/lib/brand';
import styles from './login-orbit-display.module.css';

interface OrbitNode {
  title: string;
  angle: string;
  fill: string;
  icon: React.ReactNode;
}

const RIPPLE_RINGS = [
  { d: 'calc(var(--s) * 0.30)', delay: '0s' },
  { d: 'calc(var(--s) * 0.50)', delay: '0.4s' },
  { d: 'calc(var(--s) * 0.70)', delay: '0.8s' },
  { d: 'calc(var(--s) * 0.90)', delay: '1.2s' },
  { d: 'calc(var(--s) * 1.10)', delay: '1.6s' },
];

const INNER_NODES: OrbitNode[] = [
  {
    title: 'Tasks',
    angle: '0deg',
    fill: '#f6e27a',
    icon: <CheckSquare strokeWidth={2} className={styles.glyphIcon} aria-hidden="true" />,
  },
  {
    title: 'Expenses',
    angle: '120deg',
    fill: '#d7f26b',
    icon: <Wallet strokeWidth={2} className={styles.glyphIcon} aria-hidden="true" />,
  },
  {
    title: 'Habits',
    angle: '240deg',
    fill: '#ddd6f7',
    icon: <Flame strokeWidth={2} className={styles.glyphIcon} aria-hidden="true" />,
  },
];

const OUTER_NODES: OrbitNode[] = [
  {
    title: 'Assignments',
    angle: '0deg',
    fill: '#ffffff',
    icon: <BookOpen strokeWidth={2} className={styles.glyphIcon} aria-hidden="true" />,
  },
  {
    title: 'Calendar',
    angle: '90deg',
    fill: '#f6e27a',
    icon: <Calendar strokeWidth={2} className={styles.glyphIcon} aria-hidden="true" />,
  },
  {
    title: 'Notes',
    angle: '180deg',
    fill: '#d7f26b',
    icon: <FileText strokeWidth={2} className={styles.glyphIcon} aria-hidden="true" />,
  },
  {
    title: 'Smart input',
    angle: '270deg',
    fill: '#ddd6f7',
    icon: <Sparkles strokeWidth={2} className={styles.glyphIcon} aria-hidden="true" />,
  },
];

export function LoginOrbitDisplay() {
  return (
    <div className={styles.stage} aria-hidden="true" data-purpose="login-orbit-display">
      {RIPPLE_RINGS.map((ring) => (
        <span
          key={ring.d}
          className={styles.ripple}
          style={
            {
              '--d': ring.d,
              '--delay': ring.delay,
            } as React.CSSProperties
          }
        />
      ))}

      <span className={styles.ring} style={{ '--d': 'calc(var(--s) * 0.50)' } as React.CSSProperties} />
      <span className={styles.ring} style={{ '--d': 'calc(var(--s) * 0.86)' } as React.CSSProperties} />

      {/* Inner Orbit: 3 items, 26s clockwise */}
      <div
        className={styles.orbit}
        style={
          {
            '--d': 'calc(var(--s) * 0.50)',
            '--dur': '26s',
            '--r': 'calc(var(--s) * 0.25)',
          } as React.CSSProperties
        }
      >
        {INNER_NODES.map((node) => (
          <div
            key={node.title}
            className={styles.item}
            style={{ '--a': node.angle } as React.CSSProperties}
          >
            <div
              className={styles.glyph}
              title={node.title}
              data-purpose="login-orbit-glyph"
              style={{ backgroundColor: node.fill }}
            >
              {node.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Outer Orbit: 4 items, 44s counter-clockwise */}
      <div
        className={`${styles.orbit} ${styles.orbitReverse}`}
        style={
          {
            '--d': 'calc(var(--s) * 0.86)',
            '--dur': '44s',
            '--r': 'calc(var(--s) * 0.43)',
          } as React.CSSProperties
        }
      >
        {OUTER_NODES.map((node) => (
          <div
            key={node.title}
            className={styles.item}
            style={{ '--a': node.angle } as React.CSSProperties}
          >
            <div
              className={`${styles.glyph} ${styles.glyphForward}`}
              title={node.title}
              data-purpose="login-orbit-glyph"
              style={{ backgroundColor: node.fill }}
            >
              {node.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Center Tile */}
      <div className={styles.centerTile} data-purpose="login-orbit-brand">
        {BRAND}
      </div>
    </div>
  );
}
