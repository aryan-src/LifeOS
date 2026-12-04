'use client';

import React from 'react';
import type { HabitWithLog } from '@/lib/actions/habits';
import { Award, Flame } from 'lucide-react';

interface StreakRecordsCardProps {
  habits: HabitWithLog[];
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

/**
 * Full-width bottom Streaks card with forest-green header bar and active streak rankings.
 */
export function StreakRecordsCard({ habits }: StreakRecordsCardProps) {
  const ranked = [...habits]
    .filter((h) => h.streak > 0)
    .sort((a, b) => b.streak - a.streak)
    .slice(0, 6);

  const maxStreak = ranked.length > 0 ? Math.max(...ranked.map((h) => h.streak), 30) : 30;

  return (
    <article
      className="w-full border rounded-2xl shadow-sm flex flex-col overflow-hidden"
      data-purpose="streak-records-card"
    >
      <div
        data-purpose="habits-forest-header"
        className="px-4 py-3 flex items-center justify-between gap-2 shrink-0"
      >
        <div className="flex items-center gap-1.5">
          <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
          <h2 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold">
            Streaks
          </h2>
        </div>

        {ranked.length > 0 && (
          <span
            data-purpose="habits-header-badge"
            className="border rounded-[8px] px-2 py-0.5 font-mono text-[11px] leading-4 font-medium tabular-nums"
            style={LINING_NUMS_STYLE}
          >
            {ranked.length} active
          </span>
        )}
      </div>

      {ranked.length === 0 ? (
        <div className="px-4 py-6 flex items-center justify-center text-center">
          <p className="font-sans text-[13px] leading-[18px] text-on-surface-variant max-w-sm text-pretty">
            No active streaks yet. Complete habits daily to build streaks.
          </p>
        </div>
      ) : (
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ranked.map((habit) => {
            const percent = Math.min(100, Math.round((habit.streak / maxStreak) * 100));

            return (
              <div key={habit.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[13px] leading-[18px]">
                  <span className="truncate font-sans font-medium text-on-surface">
                    {habit.title}
                  </span>
                  <div
                    className="flex items-center gap-1 font-mono text-[11px] leading-4 font-semibold text-on-surface shrink-0"
                    style={LINING_NUMS_STYLE}
                  >
                    <Flame className="w-3 h-3 text-secondary" aria-hidden="true" />
                    <span>{habit.streak}D</span>
                  </div>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full habits-streak-track">
                  <div
                    className="h-full rounded-full habits-streak-fill habit-streak-fill transition-all duration-500 ease-out"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
