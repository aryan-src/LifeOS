'use client';

import React, { useMemo } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { isPlannerEnabled } from '@/lib/feature-flags';
import { computeAllowanceForecast } from '@/lib/finances/forecast';
import type { FinancialAnalytics } from '@/lib/actions/finances';
import { PlannerErrorBoundary } from '@/components/planner/planner-error-boundary';

interface AllowanceForecastLineProps {
  analytics: FinancialAnalytics;
}

function AllowanceForecastLineInner({ analytics }: AllowanceForecastLineProps) {
  const forecast = useMemo(
    () =>
      computeAllowanceForecast({
        monthlyAllowance: analytics.monthlyAllowance,
        monthlySpent: analytics.monthlySpent,
        remainingAllowance: analytics.remainingAllowance,
        daysLeftInMonth: analytics.daysLeftInMonth,
        currentDate: analytics.currentDate,
        currencySymbol: analytics.currencySymbol,
        weeklyDays: analytics.weeklyDays,
      }),
    [analytics]
  );

  if (forecast.status === 'no_allowance') {
    return null;
  }

  const toneClass =
    forecast.status === 'critical' || forecast.status === 'depleted'
      ? 'text-error'
      : forecast.status === 'warning'
        ? 'text-tertiary'
        : 'text-secondary';

  const Icon = forecast.willRunOutBeforeMonthEnd ? TrendingDown : TrendingUp;

  return (
    <div
      data-purpose="allowance-forecast-line"
      className="flex items-center gap-1.5 pt-1 text-label-sm font-mono tabular-nums"
    >
      <Icon className={`h-3.5 w-3.5 shrink-0 ${toneClass}`} aria-hidden="true" />
      <span className={`${toneClass} truncate`}>{forecast.summary}</span>
    </div>
  );
}

export function AllowanceForecastLine({ analytics }: AllowanceForecastLineProps) {
  if (!isPlannerEnabled()) return null;
  return (
    <PlannerErrorBoundary>
      <AllowanceForecastLineInner analytics={analytics} />
    </PlannerErrorBoundary>
  );
}
