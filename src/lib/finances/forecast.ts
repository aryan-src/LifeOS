export interface AllowanceForecastInput {
  monthlyAllowance: number;
  monthlySpent: number;
  remainingAllowance: number;
  daysLeftInMonth: number;
  currentDate: string;
  currencySymbol?: string;
  weeklyDays?: Array<{ date: string; spent: number }>;
}

export type AllowanceForecastStatus =
  | 'no_allowance'
  | 'depleted'
  | 'critical'
  | 'warning'
  | 'on_track';

export interface AllowanceForecast {
  status: AllowanceForecastStatus;
  currencySymbol: string;
  dailyPace: number;
  safeDailyBudget: number;
  daysUntilRunOut: number | null;
  projectedRunOutDate: string | null;
  projectedEndBalance: number;
  willRunOutBeforeMonthEnd: boolean;
  summary: string;
}

function addDaysToCalendarDate(dateStr: string, days: number): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  const yy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(utc.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Computes allowance run-out forecast from existing monthly pace metrics.
 * Pure function with zero UI or DB imports.
 */
export function computeAllowanceForecast(
  input: AllowanceForecastInput
): AllowanceForecast {
  const currencySymbol = input.currencySymbol || '₹';
  const safeDaysLeft = Math.max(1, Math.round(input.daysLeftInMonth || 1));
  const remainingAllowance = Math.max(0, Number(input.remainingAllowance || 0));
  const monthlyAllowance = Math.max(0, Number(input.monthlyAllowance || 0));
  const monthlySpent = Math.max(0, Number(input.monthlySpent || 0));

  const dayPart = Number(input.currentDate.split('-')[2]);
  const dayOfMonth = Number.isFinite(dayPart) && dayPart >= 1 ? dayPart : 1;

  const mtdPace = monthlySpent / dayOfMonth;
  const weeklyDays = input.weeklyDays ?? [];
  const weeklyTotal = weeklyDays.reduce((sum, d) => sum + Math.max(0, d.spent || 0), 0);
  const weeklyPace = weeklyDays.length > 0 ? weeklyTotal / weeklyDays.length : 0;

  const dailyPace = Number(
    (weeklyPace > 0 ? (mtdPace + weeklyPace) / 2 : mtdPace).toFixed(2)
  );
  const safeDailyBudget =
    monthlyAllowance > 0 && remainingAllowance > 0
      ? Number((remainingAllowance / safeDaysLeft).toFixed(2))
      : 0;

  if (monthlyAllowance <= 0) {
    return {
      status: 'no_allowance',
      currencySymbol,
      dailyPace,
      safeDailyBudget: 0,
      daysUntilRunOut: null,
      projectedRunOutDate: null,
      projectedEndBalance: 0,
      willRunOutBeforeMonthEnd: false,
      summary: 'Set a monthly allowance to enable run-out forecasting.',
    };
  }

  if (remainingAllowance <= 0) {
    return {
      status: 'depleted',
      currencySymbol,
      dailyPace,
      safeDailyBudget: 0,
      daysUntilRunOut: 0,
      projectedRunOutDate: input.currentDate,
      projectedEndBalance: Number((monthlyAllowance - monthlySpent).toFixed(2)),
      willRunOutBeforeMonthEnd: true,
      summary: `Allowance depleted (${currencySymbol}${Math.round(monthlySpent)} spent of ${currencySymbol}${Math.round(monthlyAllowance)}).`,
    };
  }

  if (dailyPace <= 0) {
    return {
      status: 'on_track',
      currencySymbol,
      dailyPace: 0,
      safeDailyBudget,
      daysUntilRunOut: null,
      projectedRunOutDate: null,
      projectedEndBalance: Number(remainingAllowance.toFixed(2)),
      willRunOutBeforeMonthEnd: false,
      summary: `No spend pace recorded yet; safe budget is ${currencySymbol}${Math.round(safeDailyBudget)}/day.`,
    };
  }

  const daysUntilRunOut = Math.floor(remainingAllowance / dailyPace);
  const projectedRunOutDate = addDaysToCalendarDate(input.currentDate, daysUntilRunOut);
  const projectedEndBalance = Number(
    (remainingAllowance - dailyPace * safeDaysLeft).toFixed(2)
  );
  const willRunOutBeforeMonthEnd = daysUntilRunOut < safeDaysLeft;

  const status: AllowanceForecastStatus = willRunOutBeforeMonthEnd
    ? daysUntilRunOut <= 3
      ? 'critical'
      : 'warning'
    : 'on_track';

  const summary = willRunOutBeforeMonthEnd
    ? `At ${currencySymbol}${Math.round(dailyPace)}/day, allowance runs out in ${daysUntilRunOut}d (${projectedRunOutDate ?? 'this month'}).`
    : `On track at ${currencySymbol}${Math.round(dailyPace)}/day · projected +${currencySymbol}${Math.round(projectedEndBalance)} left at month end.`;

  return {
    status,
    currencySymbol,
    dailyPace,
    safeDailyBudget,
    daysUntilRunOut,
    projectedRunOutDate,
    projectedEndBalance,
    willRunOutBeforeMonthEnd,
    summary,
  };
}
