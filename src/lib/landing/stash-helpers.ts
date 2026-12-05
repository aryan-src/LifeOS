export interface HeroExample {
  id: string;
  label: string;
  text: string;
  chips: string[];
  row: [string, string] | null;
  spent: number;
}

export const HERO_EXAMPLES: HeroExample[] = [
  {
    id: 'hinglish-compound',
    label: 'Chai + deadline',
    text: 'chai pe 40 gaye, kal tak physics submit karna hai',
    chips: ['Expense ₹40 · Food', 'Physics · due tomorrow'],
    row: ['Submit physics', 'Tomorrow'],
    spent: 3200,
  },
  {
    id: 'habit-checkin',
    label: 'Habit check-in',
    text: 'aaj ki meditation ho gayi',
    chips: ['Habit check-in · Meditation'],
    row: null,
    spent: 3160,
  },
  {
    id: 'query-spend',
    label: 'Ask a question',
    text: 'is hafte food pe kitna gaya?',
    chips: ['Query · Food spend: ₹640 this week'],
    row: null,
    spent: 3160,
  },
  {
    id: 'task-estimate',
    label: 'Task + estimate',
    text: 'essay likhna hai, 3 ghante, parso tak',
    chips: ['Task · Essay · about 3 hours', 'Due in 2 days'],
    row: ['Write essay', '3h'],
    spent: 3160,
  },
];

export const TICKER_PHRASES: string[] = [
  'chai pe 40 gaye',
  'kal tak essay submit karna hai',
  'spent 200 on lunch',
  'आज की मीटिंग हो गई',
  'gym ho gaya',
  'is hafte food pe kitna gaya?',
  'start the lab report tomorrow',
];

export interface DayModeData {
  id: 'morning' | 'daytime' | 'evening';
  label: string;
  rows: Array<[string, string]>;
}

export const DAY_MODES: DayModeData[] = [
  {
    id: 'morning',
    label: 'Morning',
    rows: [
      ['Priorities', 'Physics, lab outline'],
      ['Upcoming assignment', 'Physics, due Friday'],
      ['Habit reminder', 'Gym, not done yet'],
    ],
  },
  {
    id: 'daytime',
    label: 'Daytime',
    rows: [
      ['Next task', 'Lab report outline, 45m'],
      ['Focus window', '50 min free until 2:30'],
      ['Expense entry', 'chai pe 40 gaye, ₹40'],
    ],
  },
  {
    id: 'evening',
    label: 'Evening',
    rows: [
      ['Progress', '3 of 4 tasks done'],
      ['Spending', '₹210 today, ₹1,800 left'],
      ['Tomorrow', 'Physics, 2 hour block'],
    ],
  },
];

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

/**
 * Computes the continuous gallery track position in [0, totalScreens - 1].
 * Holds each window still for ~20% of its slot before sliding across the middle 60%.
 */
export function computeGalleryPosition(
  scrollY: number,
  galleryTop: number,
  galleryRange: number,
  totalScreens: number,
  reducedMotion: boolean
): number {
  if (totalScreens <= 1) return 0;
  const p = clamp((scrollY - galleryTop) / Math.max(1, galleryRange), 0, 1);
  const t = p * (totalScreens - 1);
  const s = Math.floor(t);
  const f = t - s;
  const e = reducedMotion ? (f > 0.5 ? 1 : 0) : smoothstep((f - 0.2) / 0.6);
  return s + e;
}

/**
 * Computes the active day index (0 = Morning, 1 = Daytime, 2 = Evening)
 * from the sticky day section's top offset and height.
 */
export function computeDayIndex(
  dayTop: number,
  dayHeight: number,
  viewportHeight: number
): number {
  const range = Math.max(1, dayHeight - viewportHeight);
  const p = clamp(-dayTop / range, 0, 0.999);
  return Math.floor(p * 3);
}

/**
 * Advances the typing state machine by one character or completes immediately on reduced motion.
 */
export function getTypedSlice(text: string, charCount: number, reducedMotion: boolean): string {
  if (reducedMotion) return text;
  return text.slice(0, clamp(charCount, 0, text.length));
}

export interface GalleryGeometry {
  width: number;
  height: number;
  scale: number;
  step: number;
}

/**
 * Computes integer gallery window dimensions and step so scaled 1280x720 boxes
 * align to whole CSS pixels.
 */
export function computeGalleryGeometry(
  contentWidth: number,
  availableHeight: number,
  gap: number = 48
): GalleryGeometry {
  const maxByHeight = ((Math.max(180, availableHeight) - 4) * 16) / 9;
  const width = Math.max(280, Math.floor(Math.min(contentWidth, maxByHeight)));
  const scale = (width - 4) / 1280;
  const height = Math.round(720 * scale + 4);
  const step = Math.round(width + gap);
  return { width, height, scale, step };
}

/**
 * Snaps a CSS pixel offset to the nearest physical device pixel.
 */
export function snapToDevicePixel(offset: number, dpr: number = 1): number {
  const safeDpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  const snapped = Math.round(offset * safeDpr) / safeDpr;
  return Object.is(snapped, -0) ? 0 : snapped;
}
