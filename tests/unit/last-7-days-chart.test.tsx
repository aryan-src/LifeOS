import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  Last7DaysChart,
  formatInrWhole,
  computeClampedTraceBottomPx,
} from '@/components/expenses/last-7-days-chart';
import type { WeeklySpendDay } from '@/lib/finances/derived';

const MOCK_DAYS: WeeklySpendDay[] = [
  { dayLabel: 'Sun', date: '2026-11-29', spent: 203, isToday: false },
  { dayLabel: 'Mon', date: '2026-11-30', spent: 365, isToday: false },
  { dayLabel: 'Tue', date: '2026-12-01', spent: 0, isToday: false },
  { dayLabel: 'Wed', date: '2026-12-02', spent: 180, isToday: false },
  { dayLabel: 'Thu', date: '2026-12-03', spent: 483, isToday: false },
  { dayLabel: 'Fri', date: '2026-12-04', spent: 120, isToday: false },
  { dayLabel: 'Sat', date: '2026-12-05', spent: 268, isToday: true },
];

describe('Last7DaysChart & Hover-Trace Helpers', () => {
  it('formatInrWhole formats Indian rupees with no decimals for 0 and large values', () => {
    expect(formatInrWhole(0)).toBe('₹0');
    expect(formatInrWhole(483.4)).toBe('₹483');
    expect(formatInrWhole(123456)).toBe('₹1,23,456');
  });

  it('computeClampedTraceBottomPx clamps values safely within plot bounds', () => {
    expect(computeClampedTraceBottomPx(0, 500)).toBe(8);
    expect(computeClampedTraceBottomPx(99999, 500)).toBe(100);
  });

  it('renders 7 bars with labels, Today highlight, daily-limit line, and sr-only summary', () => {
    const html = renderToString(
      <Last7DaysChart
        days={MOCK_DAYS}
        safeDailyPace={300}
        currencySymbol="₹"
      />
    );

    const bars = html.match(/data-purpose="finances-chart-bar"/g) ?? [];
    expect(bars).toHaveLength(7);
    expect(html).toContain('data-purpose="finances-limit-line"');
    expect(html).toContain('data-today="true"');
    expect(html).toContain('fin-chart-bar-today');
    expect(html).toContain('aria-label="Thu: ₹483"');
    expect(html).toContain('aria-label="Today: ₹268"');
    expect(html).toContain('class="sr-only"');
    expect(html).toContain('opacity-0');
    expect(html).not.toContain('opacity-45');
  });

  it('shows active readout and dims non-hovered bars when a bar is active, and clears when null', () => {
    const activeHtml = renderToString(
      <Last7DaysChart
        days={MOCK_DAYS}
        safeDailyPace={300}
        currencySymbol="₹"
        initialActiveIndex={4}
      />
    );

    expect(activeHtml).toContain('data-active="true"');
    expect(activeHtml).toContain('data-purpose="finances-hover-trace-readout"');
    expect(activeHtml).toContain('483');
    expect(activeHtml).toContain('opacity-100');
    expect(activeHtml).toContain('opacity-45');

    const clearedHtml = renderToString(
      <Last7DaysChart
        days={MOCK_DAYS}
        safeDailyPace={300}
        currencySymbol="₹"
        initialActiveIndex={null}
      />
    );
    expect(clearedHtml).not.toContain('data-active="true"');
    expect(clearedHtml).not.toContain('opacity-45');
  });
});
