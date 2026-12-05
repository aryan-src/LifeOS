'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getAuthenticatedUser } from '@/lib/supabase/dev-auth';
import type { ActionResponse } from '@/types/action.types';
import { formatZodError } from '@/lib/validations';
import { formatErrorMessage } from '@/lib/utils/errors';
import { getTodayDate } from '@/lib/utils/date';
import { getTasks } from '@/lib/actions/tasks';
import { getAssignments } from '@/lib/actions/assignments';
import { getRecentFocusSessions } from '@/lib/actions/focus-session';
import { getFinancialAnalytics } from '@/lib/actions/finances';
import { buildDayPlan, type DayPlanResult } from '@/lib/planner/plan-day';
import { assessDeadlineRisks, type DeadlineRiskItem } from '@/lib/planner/deadline-risk';
import { computeAllowanceForecast, type AllowanceForecast } from '@/lib/finances/forecast';

const dayPlanInputSchema = z
  .object({
    dailyBudgetMinutes: z.number().int().min(30).max(720).optional(),
  })
  .optional();

const deadlineRiskInputSchema = z
  .object({
    dailyCapacityMinutes: z.number().int().min(30).max(720).optional(),
  })
  .optional();

/**
 * Read-only server action returning a deterministic suggested day plan
 * from the authenticated user's open tasks, active assignments, and recent focus sessions.
 */
export async function getDayPlanAction(
  input?: z.infer<typeof dayPlanInputSchema>
): Promise<ActionResponse<DayPlanResult>> {
  try {
    const parsed = dayPlanInputSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: formatZodError(parsed.error) };
    }

    const supabase = await createClient();
    const { user, isBypass } = await getAuthenticatedUser(supabase);
    const todayDate = getTodayDate();

    if (isBypass || !user) {
      return {
        success: true,
        data: buildDayPlan([], [], [], {
          todayDate,
          dailyBudgetMinutes: parsed.data?.dailyBudgetMinutes,
        }),
      };
    }

    const [tasks, assignments, focusSessions] = await Promise.all([
      getTasks(),
      getAssignments(),
      getRecentFocusSessions(14),
    ]);

    const plan = buildDayPlan(tasks, assignments, focusSessions, {
      todayDate,
      dailyBudgetMinutes: parsed.data?.dailyBudgetMinutes,
    });

    return { success: true, data: plan };
  } catch (err) {
    console.error('Unhandled error in getDayPlanAction:', err);
    return { success: false, error: formatErrorMessage(err) };
  }
}

/**
 * Read-only server action returning deterministic deadline risk assessments
 * for the authenticated user's active assignments.
 */
export async function getDeadlineRisksAction(
  input?: z.infer<typeof deadlineRiskInputSchema>
): Promise<ActionResponse<DeadlineRiskItem[]>> {
  try {
    const parsed = deadlineRiskInputSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: formatZodError(parsed.error) };
    }

    const supabase = await createClient();
    const { user, isBypass } = await getAuthenticatedUser(supabase);
    const todayDate = getTodayDate();

    if (isBypass || !user) {
      return { success: true, data: [] };
    }

    const assignments = await getAssignments();
    const risks = assessDeadlineRisks(assignments, {
      todayDate,
      dailyCapacityMinutes: parsed.data?.dailyCapacityMinutes,
    });

    return { success: true, data: risks };
  } catch (err) {
    console.error('Unhandled error in getDeadlineRisksAction:', err);
    return { success: false, error: formatErrorMessage(err) };
  }
}

/**
 * Read-only server action returning an allowance run-out forecast
 * derived from existing financial analytics.
 */
export async function getAllowanceForecastAction(): Promise<ActionResponse<AllowanceForecast>> {
  try {
    const supabase = await createClient();
    const { user, isBypass } = await getAuthenticatedUser(supabase);
    const todayDate = getTodayDate();

    if (isBypass || !user) {
      return {
        success: true,
        data: computeAllowanceForecast({
          monthlyAllowance: 0,
          monthlySpent: 0,
          remainingAllowance: 0,
          daysLeftInMonth: 1,
          currentDate: todayDate,
        }),
      };
    }

    const analytics = await getFinancialAnalytics();
    const forecast = computeAllowanceForecast({
      monthlyAllowance: analytics.monthlyAllowance,
      monthlySpent: analytics.monthlySpent,
      remainingAllowance: analytics.remainingAllowance,
      daysLeftInMonth: analytics.daysLeftInMonth,
      currentDate: analytics.currentDate,
      currencySymbol: analytics.currencySymbol,
      weeklyDays: analytics.weeklyDays,
    });

    return { success: true, data: forecast };
  } catch (err) {
    console.error('Unhandled error in getAllowanceForecastAction:', err);
    return { success: false, error: formatErrorMessage(err) };
  }
}
