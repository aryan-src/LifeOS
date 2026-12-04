import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { DailyLoopDashboardData } from '@/lib/actions/daily-loop';
import type { FocusSessionRow } from '@/lib/actions/focus-session';
import { deriveFocusHistorySummary } from '@/lib/daily-loop/focus-history-derived';
import { FocusHistoryStats } from './focus-history-stats';
import { AttentionalDistributionCard } from './attentional-distribution-card';
import { RecentSessionsCard } from './recent-sessions-card';
import { CalibrationHorizonCard } from './calibration-horizon-card';
import { PageTitle, PageHeader } from '@/components/ui/page-title';

interface FocusHistoryViewProps {
  data: DailyLoopDashboardData;
  recentSessions?: FocusSessionRow[];
}

export function FocusHistoryView({ data, recentSessions = [] }: FocusHistoryViewProps) {
  const summary = deriveFocusHistorySummary(data);

  return (
    <div
      className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 p-2.5 md:p-3.5 lg:p-4 min-w-0 pb-6"
      data-purpose="focus-history-page"
    >
      {/* Page Header */}
      <PageHeader
        title={
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-outline-variant/50 bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
              aria-label="Back to dashboard"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <PageTitle>Focus History</PageTitle>
          </div>
        }
        actions={
          <span className="inline-flex items-center px-3 py-1 rounded-lg bg-surface-container text-on-surface-variant font-mono text-label-sm tabular-nums">
            {summary.weekLabel}
          </span>
        }
      />

      {/* Stat Row: 3 Cards */}
      <FocusHistoryStats summary={summary} />

      {/* Attentional Distribution (Weekly Bar Chart Card) */}
      <AttentionalDistributionCard summary={summary} />

      {/* Two-Column Split (65% / 35%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left (8 cols): Recent Sessions Table */}
        <RecentSessionsCard sessions={recentSessions} />

        {/* Right (4 cols): Calibration Horizon Card */}
        <CalibrationHorizonCard
          calibration={summary.calibration}
          peakWindowText={summary.peakWindowText}
        />
      </div>
    </div>
  );
}
