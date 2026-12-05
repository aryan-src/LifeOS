import type { HeroShape } from '@/components/kokonutui/shape-hero';

export type CtaPillTone = 'card' | 'lime' | 'forest' | 'warn';

export interface CtaPill extends HeroShape {
  kind: 'text' | 'dot';
  tone: CtaPillTone;
}

const PILL_BASE =
  'h-12 sm:h-14 px-5 sm:px-7 font-medium text-base sm:text-lg tracking-tight border-2 border-[var(--ink)]';

const TONE_CLASS: Record<CtaPillTone, string> = {
  card: 'bg-[var(--card)] text-[var(--ink)]',
  lime: 'bg-[var(--lime)] text-[var(--ink)]',
  forest: 'bg-[var(--forest)] text-white',
  warn: 'bg-[var(--warn)] text-[var(--ink)]',
};

function textPill(id: string, content: string, tone: CtaPillTone): CtaPill {
  return {
    id,
    kind: 'text',
    tone,
    content,
    className: `${PILL_BASE} ${TONE_CLASS[tone]}`,
  };
}

function dotPill(id: string, sizeClass: string, tone: CtaPillTone): CtaPill {
  return {
    id,
    kind: 'dot',
    tone,
    className: `${sizeClass} ${TONE_CLASS[tone]} border-2 border-[var(--ink)]`,
  };
}

/**
 * 18 CTA pills (14 text pills + 4 dots) in spawn/breakpoint priority order:
 * - First 10 (phone < 640px) always include all 5 original text pills.
 * - First 14 (tablet 640-1023px) and all 18 (desktop >= 1024px) expand the heap.
 * - Adjacent items never share a tone; white-outline (`card`) pills are ~40% (7/18).
 */
export const CTA_PILLS: readonly CtaPill[] = [
  textPill('lab-report', 'lab report', 'card'),
  textPill('chai-40', 'chai ₹40', 'lime'),
  dotPill('dot-warn-1', 'size-10 sm:size-12', 'warn'),
  textPill('gym', 'gym', 'forest'),
  textPill('dbms-notes', 'DBMS notes', 'card'),
  dotPill('dot-lime-1', 'size-12 sm:size-14', 'lime'),
  textPill('hackathon-idea', 'hackathon idea', 'card'),
  textPill('kal-submit', 'kal submit karna hai', 'forest'),
  textPill('lunch-120', '₹120 lunch', 'card'),
  dotPill('dot-warn-2', 'size-10 sm:size-12', 'warn'),
  textPill('pani-peena', 'पानी पीना', 'lime'),
  textPill('calculus-quiz', 'calculus quiz Mon', 'card'),
  textPill('auto-200', '₹200 auto', 'forest'),
  dotPill('dot-lime-2', 'size-14 sm:size-16', 'lime'),
  textPill('project-report', 'प्रोजेक्ट रिपोर्ट', 'card'),
  textPill('read-20', 'read 20 pages', 'lime'),
  textPill('notes-bhejne', 'notes bhejne hain', 'card'),
  textPill('chai-80', '₹80 चाय', 'forest'),
];

export const CTA_PILL_COUNTS = {
  desktop: 18,
  tablet: 14,
  phone: 10,
} as const;

export function getCtaPillCount(viewportWidth: number): number {
  if (viewportWidth >= 1024) return CTA_PILL_COUNTS.desktop;
  if (viewportWidth >= 640) return CTA_PILL_COUNTS.tablet;
  return CTA_PILL_COUNTS.phone;
}

export function getCtaPillsForWidth(viewportWidth: number): CtaPill[] {
  return CTA_PILLS.slice(0, getCtaPillCount(viewportWidth));
}

/**
 * Returns true when a resting pill's angle is beyond +/-90 degrees from upright,
 * meaning its inner text label should be rotated 180 degrees to stay readable.
 */
export function shouldFlipPillLabel(angleRad: number): boolean {
  const twoPi = Math.PI * 2;
  let norm = (((angleRad + Math.PI) % twoPi) + twoPi) % twoPi - Math.PI;
  if (norm === -Math.PI) {
    norm = Math.PI;
  }
  return Math.abs(norm) > Math.PI / 2;
}
