'use client';

// Adapted from Evil Charts Hover Trace Bar Chart (MIT License) by Legion Dev:
// https://evilcharts.com/r/hover-trace-bar-chart.json

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion, useSpring } from 'motion/react';
import NumberFlow from '@number-flow/react';
import type { WeeklySpendDay } from '@/lib/finances/derived';

export interface Last7DaysChartProps {
  days: WeeklySpendDay[];
  safeDailyPace: number;
  currencySymbol: string;
  /** Optional initial active bar index (for testing/controlled previews). */
  initialActiveIndex?: number | null;
}

const PLOT_HEIGHT_PX = 116;
const MAX_BAR_HEIGHT_PX = 86;
const MIN_TRACE_BOTTOM_PX = 8;
const MAX_TRACE_BOTTOM_PX = 100;

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

const INR_WHOLE_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/**
 * Formats an amount as Indian Rupees with no decimal places (e.g. ₹483, ₹1,23,456).
 */
export function formatInrWhole(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return INR_WHOLE_FORMATTER.format(safe);
}

/**
 * Computes bar height in px and clamps the trace line vertical offset inside the plot area.
 */
export function computeBarHeightPx(spent: number, chartScaleMax: number): number {
  if (spent <= 0 || chartScaleMax <= 0) return 3;
  return Math.max(8, Math.round((spent / chartScaleMax) * MAX_BAR_HEIGHT_PX));
}

export function computeClampedTraceBottomPx(
  spent: number,
  chartScaleMax: number
): number {
  const barHeight = computeBarHeightPx(spent, chartScaleMax);
  return Math.min(
    MAX_TRACE_BOTTOM_PX,
    Math.max(MIN_TRACE_BOTTOM_PX, barHeight)
  );
}

export function Last7DaysChart({
  days,
  safeDailyPace,
  currencySymbol,
  initialActiveIndex = null,
}: Last7DaysChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(initialActiveIndex);
  const containerRef = useRef<HTMLDivElement>(null);
  const barButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const reduceMotion = useReducedMotion();

  const normalizedDays = useMemo(() => days.slice(-7), [days]);

  const chartScaleMax = useMemo(() => {
    const maxDaySpend = Math.max(
      0,
      ...normalizedDays.map((d) => Number(d.spent) || 0)
    );
    return Math.max(10, Math.ceil(Math.max(maxDaySpend, safeDailyPace) * 1.15));
  }, [normalizedDays, safeDailyPace]);

  const activeDay =
    activeIndex !== null && normalizedDays[activeIndex]
      ? normalizedDays[activeIndex]
      : null;
  const activeSpent = activeDay ? Number(activeDay.spent) || 0 : 0;

  const targetBottomPx = activeDay
    ? computeClampedTraceBottomPx(activeSpent, chartScaleMax)
    : MIN_TRACE_BOTTOM_PX;

  const traceBottomSpring = useSpring(targetBottomPx, {
    stiffness: 180,
    damping: 24,
  });

  useEffect(() => {
    if (reduceMotion) {
      traceBottomSpring.jump(targetBottomPx);
    } else {
      traceBottomSpring.set(targetBottomPx);
    }
  }, [reduceMotion, targetBottomPx, traceBottomSpring]);

  // Clear active bar when tapping/clicking outside the chart container.
  useEffect(() => {
    if (activeIndex === null) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        setActiveIndex(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [activeIndex]);

  const handleBarKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setActiveIndex(null);
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        const nextIdx = (index + 1) % normalizedDays.length;
        barButtonRefs.current[nextIdx]?.focus();
        setActiveIndex(nextIdx);
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        const prevIdx = (index - 1 + normalizedDays.length) % normalizedDays.length;
        barButtonRefs.current[prevIdx]?.focus();
        setActiveIndex(prevIdx);
      }
    },
    [normalizedDays.length]
  );

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Daily spending"
      className="flex-1 flex flex-col justify-end pt-2"
    >
      {/* Screen-reader text summary of all 7 days */}
      <ul className="sr-only">
        {normalizedDays.map((day, idx) => (
          <li key={`sr-${day.date ?? day.dayLabel}-${idx}`}>
            {day.isToday ? 'Today' : day.dayLabel}:{' '}
            {formatInrWhole(Number(day.spent) || 0)}
          </li>
        ))}
      </ul>

      {/* Daily limit threshold line (kept visually distinct: dashed red) */}
      {safeDailyPace > 0 && (
        <div
          className="relative border-t border-dashed fin-chart-limit-line mb-1"
          role="separator"
          aria-label={`${currencySymbol}${safeDailyPace} daily limit`}
          data-purpose="finances-limit-line"
        />
      )}

      {/* Plot area: 7 bars + spring-animated hover trace line & readout pill */}
      <div
        className="relative border-b fin-hairline pt-2"
        style={{ height: `${PLOT_HEIGHT_PX}px` }}
        onMouseLeave={() => setActiveIndex(null)}
      >
        {/* Solid Hover Trace Line + Readout Pill */}
        <motion.div
          aria-hidden="true"
          data-purpose="finances-hover-trace-line"
          className={`pointer-events-none absolute inset-x-0 z-10 flex items-center transition-opacity ${
            reduceMotion ? 'duration-0' : 'duration-150'
          } ${activeDay ? 'opacity-100' : 'opacity-0'}`}
          style={{ bottom: reduceMotion ? targetBottomPx : traceBottomSpring }}
        >
          <div className="h-px flex-1 bg-on-surface-variant/75" />
          <span
            data-purpose="finances-hover-trace-readout"
            className="ml-1.5 shrink-0 rounded-full border border-outline-variant bg-surface-container-lowest px-2 py-0.5 font-mono text-[11px] leading-4 font-semibold text-on-surface shadow-xs tabular-nums"
            style={LINING_NUMS_STYLE}
          >
            {reduceMotion ? (
              formatInrWhole(activeSpent)
            ) : (
              <NumberFlow
                value={activeSpent}
                locales="en-IN"
                format={{
                  style: 'currency',
                  currency: 'INR',
                  maximumFractionDigits: 0,
                }}
              />
            )}
          </span>
        </motion.div>

        {/* 7 Bars grounded on x-axis baseline */}
        <div className="grid grid-cols-7 gap-2 items-end h-full">
          {normalizedDays.map((day, index) => {
            const spent = Number(day.spent) || 0;
            const heightPx = computeBarHeightPx(spent, chartScaleMax);
            const isActive = activeIndex === index;
            const hasSelection = activeIndex !== null;
            const dayName = day.isToday ? 'Today' : day.dayLabel;

            return (
              <div
                key={`${day.date ?? day.dayLabel}-${index}`}
                className="flex flex-col items-center justify-end gap-1 h-full"
              >
                <span
                  className={`font-mono text-[11px] leading-4 text-on-surface-variant tabular-nums transition-opacity ${
                    reduceMotion ? 'duration-0' : 'duration-150'
                  } ${isActive ? 'opacity-0' : 'opacity-100'}`}
                  style={LINING_NUMS_STYLE}
                >
                  {spent > 0 ? formatInrWhole(spent) : '-'}
                </span>

                <button
                  ref={(el) => {
                    barButtonRefs.current[index] = el;
                  }}
                  type="button"
                  data-purpose="finances-chart-bar"
                  data-today={day.isToday ? 'true' : 'false'}
                  data-active={isActive ? 'true' : 'false'}
                  aria-label={`${dayName}: ${formatInrWhole(spent)}`}
                  aria-pressed={isActive}
                  onMouseEnter={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
                  onBlur={() => setActiveIndex((prev) => (prev === index ? null : prev))}
                  onClick={() =>
                    setActiveIndex((prev) => (prev === index ? null : index))
                  }
                  onKeyDown={(e) => handleBarKeyDown(e, index)}
                  className={`w-6 sm:w-7 rounded-t-[8px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/60 ${
                    reduceMotion ? '' : 'transition-opacity duration-150'
                  } ${
                    isActive || day.isToday
                      ? 'fin-chart-bar-today'
                      : 'fin-chart-bar-past border border-b-0'
                  } ${hasSelection && !isActive ? 'opacity-45' : 'opacity-100'}`}
                  style={{ height: `${heightPx}px` }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* X-Axis Day Labels */}
      <div className="grid grid-cols-7 gap-2 pt-1.5 items-center text-center">
        {normalizedDays.map((day, index) => (
          <span
            key={`label-${day.date ?? day.dayLabel}-${index}`}
            className={`font-mono text-[11px] leading-4 ${
              day.isToday
                ? 'inline-flex items-center justify-center gap-1 fin-text-primary font-medium'
                : 'text-on-surface-variant'
            }`}
          >
            {day.isToday && (
              <span
                className="w-1.5 h-1.5 rounded-full fin-dot-brand shrink-0"
                aria-hidden="true"
              />
            )}
            <span>{day.isToday ? 'Today' : day.dayLabel}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
