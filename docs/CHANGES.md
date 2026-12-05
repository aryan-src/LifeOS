# Additive Feature Changes (`feat/planner-smart-query`)

## Feature Flags (Default: Off)
- `NEXT_PUBLIC_FEATURE_PLANNER` (`src/lib/feature-flags.ts`): gates the Morning-mode Suggested Plan card (`SuggestedPlanCard`), Assignment "At risk" chip (`AssignmentRiskChip`), and Finance allowance run-out forecast line (`AllowanceForecastLine`).
- `NEXT_PUBLIC_FEATURE_SMART_QUERY` (`src/lib/feature-flags.ts`): gates Smart Input read-only `query` intent prompting, whitelisted server execution, and inline answer rendering.

## Database Migration & Types
- `supabase/migrations/20261204233000_add_estimated_minutes.sql`: adds nullable `estimated_minutes integer NULL` with positive range checks to `public.tasks` and `public.assignments`. Existing RLS policies (`auth.uid()`) remain unchanged.
- `src/types/database.types.ts`: added optional `estimated_minutes?: number | null` to `tasks` and `assignments` `Row`/`Insert`/`Update` types.
- Note: `npm run verify:rls` ran and passed anonymous access denial checks (`fetch failed` in offline sandbox); `npm run db:types` requires a linked remote Supabase project and was not run offline.

## Planner, Deadline Risk & Allowance Forecast
- `src/lib/planner/plan-day.ts`: pure deterministic day-plan builder (`buildDayPlan`, `deriveDailyBudgetMinutes`, `diffCalendarDays`). Default effort heuristics when `estimated_minutes` is null: `45m` for priority >= 4 tasks, `30m` for other tasks, `60m` for assignments; default daily budget `180m` (clamped `90m–360m` when derived from recent non-break focus sessions).
- `src/lib/planner/deadline-risk.ts`: pure deadline-risk evaluator (`assessDeadlineRisks`). Skips submitted/graded assignments and assignments without `due_date`. Default daily academic capacity `90m/day`; `in_progress` assignments assume 60% remaining effort.
- `src/lib/finances/forecast.ts`: pure allowance run-out forecast (`computeAllowanceForecast`) blending month-to-date and 7-day spending pace.
- `src/lib/actions/planner.ts`: Zod-validated read-only server actions (`getDayPlanAction`, `getDeadlineRisksAction`, `getAllowanceForecastAction`) returning `ActionResponse<T>`.
- UI components (all wrapped in `PlannerErrorBoundary` + `isPlannerEnabled()`):
  - `src/components/planner/suggested-plan-card.tsx` rendered in `src/components/dashboard/today-card/morning-state.tsx` (Accept calls existing `startTaskFocus` / `createTask`).
  - `src/components/planner/assignment-risk-chip.tsx` rendered in `src/components/assignments/assignment-card.tsx`.
  - `src/components/finances/allowance-forecast-line.tsx` rendered in `src/components/finances/allowance-hero-card.tsx`.

## Smart Input Upgrade (Multi-Intent + Read-Only Query)
- `src/lib/smart-input/schema.ts`: kept `SMART_INPUT_MAX_LENGTH` at `300` to preserve existing contract/tests; added `parseGeminiStructuredResponse` with fallback to legacy `geminiRawIntentSchema`; added deterministic per-intent `idempotencyKey` generation in `sanitizeParsedIntents`.
- `src/lib/smart-input/query-whitelist.ts`: strict Zod discriminated union (`smartQueryCallSchema`) and user-scoped read-only executor (`executeWhitelistedQuery`) for `spendByCategory`, `dueThisWeek`, `habitStreak`, `focusTimeThisWeek`, and `allowanceRemaining` (never generates or runs SQL).
- `src/lib/smart-input/gemini.ts`, `src/app/api/smart-input/route.ts`, `src/lib/actions/smart-input.ts`, `src/components/navigation/smart-input-bar.tsx`, `src/components/navigation/smart-input-row.tsx`: wired `query` intent execution (behind `NEXT_PUBLIC_FEATURE_SMART_QUERY`), inline answer display without confirm step, and idempotency-key deduplication in `commitSmartIntents`.
