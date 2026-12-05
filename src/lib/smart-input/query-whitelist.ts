import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getAuthenticatedUser } from '@/lib/supabase/dev-auth';
import { getFinancialAnalytics } from '@/lib/actions/finances';
import { getTasks } from '@/lib/actions/tasks';
import { getAssignments } from '@/lib/actions/assignments';
import { getRecentFocusSessions } from '@/lib/actions/focus-session';
import { getDailyLoopDashboardData } from '@/lib/actions/daily-loop';
import { getTodayDate } from '@/lib/utils/date';
import { diffCalendarDays } from '@/lib/planner/plan-day';
import type { SmartQueryFunctionName } from './types';

export const SMART_QUERY_WHITELIST = [
  'spendByCategory',
  'dueThisWeek',
  'habitStreak',
  'focusTimeThisWeek',
  'allowanceRemaining',
] as const satisfies readonly SmartQueryFunctionName[];

export const smartQueryCallSchema = z.discriminatedUnion('fn', [
  z.object({
    fn: z.literal('spendByCategory'),
    category: z.string().trim().max(80).nullable().optional(),
    period: z.enum(['today', 'week', 'month']).nullable().optional(),
  }),
  z.object({
    fn: z.literal('dueThisWeek'),
  }),
  z.object({
    fn: z.literal('habitStreak'),
    habit: z.string().trim().max(120).nullable().optional(),
  }),
  z.object({
    fn: z.literal('focusTimeThisWeek'),
  }),
  z.object({
    fn: z.literal('allowanceRemaining'),
  }),
]);

export type SmartQueryCall = z.infer<typeof smartQueryCallSchema>;

export interface SmartQueryResult {
  success: boolean;
  fn?: SmartQueryFunctionName;
  answer: string;
  error?: string;
}

/**
 * Validates and executes a read-only, user-scoped query from the strict whitelist.
 * Never generates or runs raw SQL.
 */
export async function executeWhitelistedQuery(
  rawCall: unknown
): Promise<SmartQueryResult> {
  const parsed = smartQueryCallSchema.safeParse(rawCall);
  if (!parsed.success) {
    return {
      success: false,
      answer: 'Unsupported query.',
      error: 'Query function or parameters are not in the allowed whitelist.',
    };
  }

  const supabase = await createClient();
  const { user, isBypass } = await getAuthenticatedUser(supabase);
  if (isBypass || !user) {
    return {
      success: false,
      fn: parsed.data.fn,
      answer: 'Sign in to query your personal data.',
      error: 'Unauthorized',
    };
  }

  const call = parsed.data;
  const todayDate = getTodayDate();

  switch (call.fn) {
    case 'allowanceRemaining': {
      const analytics = await getFinancialAnalytics();
      const sym = analytics.currencySymbol || '₹';
      if (analytics.monthlyAllowance <= 0) {
        return {
          success: true,
          fn: call.fn,
          answer: `No monthly allowance set yet. Spent ${sym}${Math.round(analytics.monthlySpent)} this month.`,
        };
      }
      return {
        success: true,
        fn: call.fn,
        answer: `${sym}${Math.round(analytics.remainingAllowance)} remaining of ${sym}${Math.round(analytics.monthlyAllowance)} (${analytics.daysLeftInMonth}d left · safe ${sym}${Math.round(analytics.safeDailyBudget)}/day).`,
      };
    }

    case 'spendByCategory': {
      const analytics = await getFinancialAnalytics();
      const sym = analytics.currencySymbol || '₹';
      const monthly = analytics.monthlyCategoryBreakdown ?? [];
      const fallback = analytics.categoryBreakdown ?? [];
      const breakdown = monthly.length ? monthly : fallback;

      if (breakdown.length === 0) {
        return {
          success: true,
          fn: call.fn,
          answer: 'No expenses recorded for this month yet.',
        };
      }

      if (call.category) {
        const needle = call.category.trim().toLowerCase();
        const match = breakdown.find((c) => c.name.toLowerCase().includes(needle));
        if (!match) {
          return {
            success: true,
            fn: call.fn,
            answer: `No spend recorded in "${call.category}" this month.`,
          };
        }
        return {
          success: true,
          fn: call.fn,
          answer: `${match.name}: ${sym}${Math.round(match.value)} (${match.percentage}% of monthly spend, ${match.count} tx).`,
        };
      }

      const top = breakdown
        .slice(0, 3)
        .map((c) => `${c.name} ${sym}${Math.round(c.value)}`)
        .join(' · ');
      return {
        success: true,
        fn: call.fn,
        answer: `Top spend this month: ${top}.`,
      };
    }

    case 'dueThisWeek': {
      const [tasks, assignments] = await Promise.all([getTasks(), getAssignments()]);
      const dueTasks = tasks.filter((t) => {
        if (t.is_completed || !t.due_date) return false;
        const diff = diffCalendarDays(todayDate, t.due_date.slice(0, 10));
        return diff !== null && diff >= 0 && diff <= 7;
      });
      const dueAssignments = assignments.filter((a) => {
        if (a.status === 'submitted' || a.status === 'graded' || !a.due_date) return false;
        const diff = diffCalendarDays(todayDate, a.due_date.slice(0, 10));
        return diff !== null && diff >= 0 && diff <= 7;
      });

      const total = dueTasks.length + dueAssignments.length;
      if (total === 0) {
        return {
          success: true,
          fn: call.fn,
          answer: 'Nothing due in the next 7 days.',
        };
      }
      const preview = [
        ...dueAssignments.slice(0, 2).map((a) => `${a.title} (${a.due_date?.slice(0, 10)})`),
        ...dueTasks.slice(0, 2).map((t) => `${t.title} (${t.due_date?.slice(0, 10)})`),
      ].join(', ');
      return {
        success: true,
        fn: call.fn,
        answer: `${dueTasks.length} tasks and ${dueAssignments.length} assignments due this week: ${preview}.`,
      };
    }

    case 'habitStreak': {
      const loop = await getDailyLoopDashboardData();
      const streak = loop.streakState.currentStreak;
      const best = loop.streakState.bestStreak;
      return {
        success: true,
        fn: call.fn,
        answer: `Current daily streak: ${streak} day${streak === 1 ? '' : 's'} (best: ${best}).`,
      };
    }

    case 'focusTimeThisWeek': {
      const sessions = await getRecentFocusSessions(7);
      const workMinutes = Math.round(
        sessions
          .filter((s) => s.mode !== 'short-break' && s.mode !== 'long-break')
          .reduce((sum, s) => sum + Math.max(0, s.duration_seconds || 0), 0) / 60
      );
      const hours = Math.floor(workMinutes / 60);
      const mins = workMinutes % 60;
      const formatted = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
      return {
        success: true,
        fn: call.fn,
        answer: `Focus time in the last 7 days: ${formatted} across ${sessions.length} session${sessions.length === 1 ? '' : 's'}.`,
      };
    }
  }
}
