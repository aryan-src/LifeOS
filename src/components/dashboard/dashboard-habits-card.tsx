'use client';

import React from 'react';
import { Check, CheckCircle2 } from 'lucide-react';
import type { HabitWithLog } from '@/lib/actions/habits';
import type { WeekStripDay } from '@/lib/actions/daily-loop';
import { formatStreakBadge } from '@/lib/daily-loop/business-logic';
import { Pill } from '@/components/ui/pill';
import { BottomCardShell, BottomInsetEmpty } from './bottom-card-shell';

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
    <BottomCardShell
      purpose="habits-card"
      title="Habits"
      icon={<CheckCircle2 className="h-4 w-4" />}
      actionHref="/habits"
      actionLabel="Add Habit"
    >
      {habits.length === 0 ? (
        <BottomInsetEmpty
          icon={<Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
          title="No habits tracked yet."
          description="Create habits to build momentum."
          ctaHref="/habits"
          ctaLabel="Create first habit +"
        />
      ) : (
        <div className="flex flex-col justify-start divide-y divide-outline-variant/30">
          {habits.map((habit) => (
            <div key={habit.id} className="py-2 first:pt-0 last:pb-0">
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
    </BottomCardShell>
  );
}
