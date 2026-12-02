'use client';

import React, { useState } from 'react';
import type { DailyLoopDashboardData } from '@/lib/actions/daily-loop';
import type { TodayMode } from '@/lib/daily-loop/types';
import { LifeScoreCard } from './life-score-card';
import { DailyStreakCard } from './daily-streak-card';
import { TimeFocusedCard } from './time-focused-card';
import { PocketLedgerCard } from './pocket-ledger-card';

export function buildDevMockDailyLoopData(
  data: DailyLoopDashboardData
): DailyLoopDashboardData {
  return {
    lifeScore: {
      total: 72,
      habitsScore: 28,
      focusScore: 20,
      tasksScore: 12,
      financeScore: 12,
      deltaVsYesterday: 12,
    },
    streakState: {
      currentStreak: 12,
      bestStreak: 14,
      freezesEarnedTotal: 2,
      freezesUsedTotal: 0,
      freezesLeft: 2,
      isTodayQualified: true,
      nextMilestone: 14,
      streakPreview: { current: 12, next: 13, isPreviewActive: true },
      checklist: {
        hasFocusSession: true,
        hasHabitCompleted: true,
        hasExpenseLogged: false,
        completedCount: 2,
        totalRequired: 2,
        isQualified: true,
      },
      history: [],
    },
    timeFocused: {
      minutes: 130,
      goalMinutes: 240,
      formattedTime: '2h 10m',
      formattedGoal: '4h goal',
      percent: 54,
    },
    pocketLedger: {
      spentAmount: 840,
      monthlyAllowance: 2500,
      remainingAllowance: 1660,
      allowancePercent: 33.6,
      currentMonth: data.pocketLedger.currentMonth,
    },
    weekStrip: data.weekStrip.map((day, idx) => ({
      ...day,
      isQualified: idx < 5,
      isToday: idx === 5,
      isPast: idx < 5,
      isFuture: idx > 5,
    })),
    userTimezone: data.userTimezone,
    isTimezoneNull: false,
    todayDateStr: data.todayDateStr,
    todayMode: data.todayMode,
    todayCheckIn: null,
    focusInsight: {
      peakHour: 20,
      formattedPeakTime: '8 PM',
      totalSessions: 28,
      totalMinutes: 1420,
      daysTracked: 18,
      hasEnoughData: true,
      insightText: 'You focus best around 8 PM.',
    },
    todayExpenseAmount: 840,
  };
}

interface StatsRowProps {
  data: DailyLoopDashboardData;
  onOpenQuickCapture?: (prefix: string) => void;
  onOpenMilestones?: () => void;
  isDevMockActive?: boolean;
  onToggleDevMock?: () => void;
  devForcedTodayMode?: TodayMode | null;
  onChangeDevTodayMode?: (mode: TodayMode | null) => void;
  hideDevControls?: boolean;
}

export const DEV_MODE_OPTIONS: Array<{ value: TodayMode | null; label: string }> = [
  { value: null, label: 'Auto' },
  { value: 'morning', label: 'Morning' },
  { value: 'daytime', label: 'Daytime' },
  { value: 'evening', label: 'Evening' },
];

export function StatsRow({
  data,
  onOpenQuickCapture,
  onOpenMilestones,
  isDevMockActive: controlledDevMock,
  onToggleDevMock,
  devForcedTodayMode = null,
  onChangeDevTodayMode,
  hideDevControls = false,
}: StatsRowProps) {
  const isDev = process.env.NODE_ENV !== 'production';
  const [internalDevMock, setInternalDevMock] = useState(false);

  const isDevMockActive =
    controlledDevMock !== undefined ? controlledDevMock : internalDevMock;

  const handleToggleDevMock = () => {
    if (onToggleDevMock) {
      onToggleDevMock();
    } else {
      setInternalDevMock((prev) => !prev);
    }
  };

  // If dev mock data is toggled on (strictly disabled in production)
  const activeData: DailyLoopDashboardData =
    isDev && isDevMockActive ? buildDevMockDailyLoopData(data) : data;

  return (
    <section className="relative flex flex-col gap-4 shrink-0 min-w-0" data-purpose="left-telemetry-stack">
      {/* Dev-only Visual Check Controls (strictly disabled in production) */}
      {isDev && !hideDevControls && (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {onChangeDevTodayMode && (
            <div className="inline-flex items-center rounded-lg border border-dashed border-outline-variant p-0.5 text-[10px] font-mono">
              <span className="px-1.5 text-outline">Today:</span>
              {DEV_MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => onChangeDevTodayMode(opt.value)}
                  className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                    devForcedTodayMode === opt.value
                      ? 'bg-primary text-on-primary font-semibold'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleToggleDevMock}
            className="text-[10px] font-mono px-2 py-0.5 rounded-lg border border-dashed border-outline-variant text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            title="Development-only visual check: toggle mock data numbers vs real database values"
          >
            Dev Mock: {isDevMockActive ? 'ON (72 Life / 12D / 2h10m)' : 'OFF (Real DB)'}
          </button>
        </div>
      )}

      {/* Row 1: Life Score & Time Focused side by side */}
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-4 items-stretch">
        <LifeScoreCard lifeScore={activeData.lifeScore} />
        <TimeFocusedCard timeFocused={activeData.timeFocused} />
      </div>

      {/* Row 2: Daily Streak spanning same width as row above */}
      <DailyStreakCard
        streakState={activeData.streakState}
        weekStrip={activeData.weekStrip}
        onOpenQuickCapture={onOpenQuickCapture}
        onOpenMilestones={onOpenMilestones}
      />

      {/* Temporarily retained in Step 2 until moved inside Expenses card in Step 4 */}
      <PocketLedgerCard
        pocketLedger={activeData.pocketLedger}
        todayDateStr={activeData.todayDateStr}
      />
    </section>
  );
}
