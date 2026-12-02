'use client';

import React from 'react';
import Link from 'next/link';
import { Check, CheckCircle2, Plus } from 'lucide-react';
import type { HabitWithLog } from '@/lib/actions/habits';
import type { WeekStripDay } from '@/lib/actions/daily-loop';
import { formatStreakBadge } from '@/lib/daily-loop/business-logic';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';

interface DashboardHabitsCardProps {
  habits: HabitWithLog[];
  weekStrip: WeekStripDay[];
  onToggleHabitDay: (habitId: string, dateStr: string, isFuture: boolean) => void;
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

export function DashboardHabitsCard({
  habits,
  weekStrip,
  onToggleHabitDay,
}: DashboardHabitsCardProps) {
  return (
    <Card
      as="article"
      padding="none"
      surface="lowest"
      className="flex h-full flex-col overflow-hidden min-w-0"
      data-purpose="habits-card"
    >
      {/* Zone 1: Header Strip */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-outline-variant/30 bg-surface-container-lowest px-4 py-3.5">
        <div className="flex items-center gap-2 min-w-0">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-on-surface-variant" aria-hidden="true" />
          <h2 className="font-sans text-title-md font-semibold tracking-tight text-on-surface">
            Habits
          </h2>
        </div>

        <Link
          href="/habits"
          aria-label="Add Habit"
          title="Add Habit"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant transition-colors hover:border-secondary hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Zone 2: Tinted Body Zone with 16px-padded Inset Panel */}
      <div className="flex flex-1 flex-col gap-3 bg-surface-container-low/55 p-3.5 sm:p-4 min-w-0">
        <div className="flex flex-1 flex-col justify-center rounded-2xl border border-outline-variant/40 bg-surface-container p-4 min-w-0">
          {habits.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant"
                aria-hidden="true"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
              </div>
              <div className="max-w-full space-y-1">
                <p className="font-sans text-body-sm font-semibold text-on-surface leading-snug">
                  No habits tracked yet.
                </p>
                <p className="font-sans text-body-xs text-on-surface-variant leading-relaxed break-words">
                  Create habits to build momentum.
                </p>
              </div>
              <Link
                href="/habits"
                className="mt-1 inline-flex items-center gap-1 font-sans text-body-xs font-semibold text-primary transition-colors hover:text-secondary hover:underline"
              >
                <span>Create first habit</span>
                <span aria-hidden="true">+</span>
              </Link>
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-start divide-y divide-outline-variant/30">
              {habits.slice(0, 3).map((habit) => (
                <div
                  key={habit.id}
                  className="py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-sans text-body-sm font-medium text-on-surface leading-snug break-words">
                        {habit.title}
                      </span>
                      <Pill tone="tertiary">
                        {formatStreakBadge(habit.streak || 0)}
                      </Pill>
                    </div>

                    <span
                      className={`shrink-0 font-mono text-label-sm font-medium ${
                        habit.is_completed_today ? 'text-secondary' : 'text-on-tertiary-container'
                      }`}
                    >
                      {habit.is_completed_today ? 'Done Today' : 'Pending'}
                    </span>
                  </div>

                  {/* 7-day interactive habit strip */}
                  <div className="grid grid-cols-7 gap-1">
                    {weekStrip.map((day) => {
                      const isDone = day.isFuture
                        ? false
                        : day.isToday
                        ? habit.is_completed_today
                        : !!habit.weekly_history?.[day.date];

                      let btnClasses =
                        'bg-surface-container text-outline/50 border border-outline-variant/30 cursor-default';

                      if (!day.isFuture) {
                        if (isDone) {
                          btnClasses =
                            'bg-secondary text-on-secondary font-semibold hover:opacity-90 cursor-pointer';
                        } else if (day.isToday) {
                          btnClasses =
                            'border border-on-tertiary-container/50 bg-tertiary-fixed/50 text-on-tertiary-fixed font-semibold hover:bg-tertiary-fixed/80 cursor-pointer';
                        } else {
                          btnClasses =
                            'bg-surface-container-lowest text-on-surface-variant border border-outline-variant/50 hover:bg-surface-container cursor-pointer';
                        }
                      }

                      const dayStatus = day.isFuture
                        ? 'Upcoming'
                        : isDone
                        ? 'Completed'
                        : 'Not done';

                      return (
                        <button
                          key={day.date}
                          type="button"
                          disabled={day.isFuture}
                          onClick={() => onToggleHabitDay(habit.id, day.date, day.isFuture)}
                          className={`flex h-7 items-center justify-center rounded-lg font-mono text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 ${btnClasses}`}
                          style={LINING_NUMS_STYLE}
                          aria-label={`${habit.title} ${day.dayLabel}: ${dayStatus}`}
                          title={`${day.dayLabel}${day.date && !day.date.startsWith('fallback-') ? ` (${day.date})` : ''}: ${dayStatus}`}
                        >
                          {day.dayLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
