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

## `estimated_minutes` Input, Editing & Smart Input Extraction
- `src/lib/time/estimate.ts`: added pure `parseEstimateInput` (5–1440m range supporting English/Hinglish phrases such as `"90"`, `"90m"`, `"1.5h"`, `"2h 30m"`, `"3 hours"`, `"3 ghante"`, `"ek ghanta"`, `"aadha ghanta"`) and `formatEstimate`.
- `src/lib/validations/index.ts`, `src/lib/actions/tasks.ts`, `src/lib/actions/assignments.ts`: added nullable/optional `estimatedMinutesSchema` (`int`, `5..1440`) to task/assignment create schemas plus additive `updateTaskSchema` / `updateTask` and `updateAssignmentSchema` (existing callers without `estimated_minutes` remain untouched; `""` in `FormData` maps cleanly to `null`).
- `src/components/ui/estimated-time-field.tsx`, `src/components/tasks/task-create-input.tsx`, `src/components/tasks/task-checklist.tsx`, `src/components/tasks/task-item.tsx`, `src/components/tasks/today-focus-card.tsx`, `src/components/assignments/assignment-modal.tsx`, `src/components/assignments/assignment-card.tsx`, `src/components/assignments/assignment-row.tsx`, `src/components/assignments/assignments-view.tsx`: added optional "Estimated time" chips + free-text field to task/assignment create forms, added inline task edit panel in `TaskItem` (since tasks previously lacked an edit form) plus `AssignmentModal` edit support, and displayed formatted estimates on cards/rows only when set.
- `src/lib/smart-input/{types,schema,gemini}.ts`, `src/lib/actions/smart-input.ts`, `src/components/navigation/smart-input-row.tsx`: extended Smart Input prompt (English, Hindi, Hinglish; never invent durations), schema (`int | null`, out-of-range ints nulled, invalid non-ints rejected), confirm-step preview chip, and commit pass-through while preserving `SMART_INPUT_MAX_LENGTH = 300` and legacy fallback.

---

# Dedicated Stash Landing Page (`/` vs `/dashboard`)

## What Was Built
- `src/lib/brand.ts`: single `BRAND = 'Stash'` constant used across landing metadata, header, hero, statement, gallery, day switcher, and footer.
- `src/app/(marketing)/layout.tsx`: isolated marketing layout with self-hosted `next/font/google` (`Bricolage_Grotesque`, `Hanken_Grotesk`, `JetBrains_Mono`, `Playfair_Display`), `colorScheme: 'light'`, and `MarketingLenisProvider` (`lenis` lerp `0.08`, active on `(pointer: fine)` when reduced motion is off).
- `src/app/(marketing)/page.tsx`: `generateMetadata` using `BRAND`, server-side `supabase.auth.getUser()` redirect to `/dashboard` when authenticated, and `StashLandingPage` when logged out.
- `src/app/(app)/dashboard/page.tsx`: server-side session guard redirecting unauthenticated requests to `/` (respecting `DEV_BYPASS_AUTH === 'true'` in `development` only).
- `src/components/landing/stash-landing.css`: light-only CSS scoped under `.stash-landing` (zero changes to `src/app/globals.css`).
- `src/lib/landing/stash-helpers.ts`: pure typing, gallery smoothstep/lerp, and day-index helpers.
- `src/components/landing/stash-*.tsx`: modular header, hero + interactive scripted demo, phrase ticker, scroll-lit statement, IntersectionObserver feature blocks, 6-window pinned horizontal gallery (using `public/landing/screens/expenses.jpg` and `projects.jpg`), sticky Morning/Daytime/Evening switcher, and magnetic CTA + footer.

## Assumptions & Follow-Up
- `Sign in` and `Continue with Google` link to the existing `/login` route (client-side Google OAuth trigger).
- Remaining internal `"LifeOS"` identifiers/references (kept untouched per hard rules): `src/lib/theme/use-theme.ts` (`resolveToggledLifeOSTheme`, `lifeos_theme`, `lifeos-theme-change`), `src/lib/offline/capture-queue.ts` (`lifeos_offline_*` storage keys), `src/lib/store/use-ui-store.ts` (`lifeos_dock_visible`), `src/lib/store/use-focus-timer-store.ts` (`lifeos_focus_timer_v1`), `src/app/license/page.tsx` (GitHub repo URL `github.com/aryan-src/LifeOS`), `src/lib/export/formatters.ts` (`source: "LifeOS"`).

## Manual QA Checklist
- [ ] Phone width (375px): hero headline, scripted demo, chips, and `Continue with Google` fit the first screen with no horizontal overflow.
- [ ] Desktop (1440px): pinned 6-window gallery slides smoothly with next window peeking at right edge; `Morning` / `Daytime` / `Evening` switcher shifts background yellow -> lime -> lavender on scroll, click, and arrow keys.
- [ ] `prefers-reduced-motion: reduce`: typing completes immediately, no parallax/bob/marquee/smooth-scroll animations, gallery snaps cleanly.
- [ ] Logged-in redirect: authenticated user visiting `/` redirects to `/dashboard`; unauthenticated user visiting `/dashboard` redirects away.

---

# Animated Expenses Table Pagination

- Added `src/components/ui/continuous-pagination.tsx`: controlled `ContinuousPagination` component and pure `getPageWindow(page, total)` helper (max 7 slots, `useId()`-scoped `layoutId` spring pill, `useReducedMotion()` support, optional `shimmer` default `false`, 36px/32px buttons, accessible `<nav aria-label="Pagination">`).
- Wired `ContinuousPagination` into `src/components/finances/ledger-table.tsx` footer, keeping `Showing X–Y of N`, existing pagination state, and single-page rendering intact (stacking on narrow screens).
- Other modules (Assignments, Notes, etc.) were left unchanged; `ContinuousPagination` is reusable there as a follow-up.

---

# Bottom Navigation Dock (`feat/bottom-nav-dock`)

## What Changed
- `src/lib/navigation/nav-items.tsx`: extracted shared `PRIMARY_NAV_ITEMS` (Dashboard, Projects, Assignments, Habits, Expenses, Notes), `ALL_DOCK_ITEMS`, and `isNavRouteActive`.
- `src/components/layout/bottom-nav.tsx`: created `BottomNav` (desktop `>= 768px` centered floating pill with `44px` icon buttons and hover/focus tooltips above; mobile `< 768px` full-width `grid-cols-6` bar with `>= 44x44px` tap targets, `10px` labels, `env(safe-area-inset-bottom)` padding, keyboard-open auto-hide on mobile inputs, and auto-hide during full-screen focus view / modals).
- `src/components/layout/app-shell.tsx` & `src/components/layout/workspace-main.tsx`: replaced `FloatingDock` left rail with `BottomNav` and updated `WorkspaceMain` bottom clearance using `--bottom-nav-h` (`76px` in `src/app/globals.css`).
- `src/components/navigation/workspace-header.tsx`: removed the legacy sidebar hamburger toggle button. Kept `isDockVisible` in `use-ui-store.ts` for `Cmd/Ctrl+B` and modal/focus clearance sync.
- Floating elements (`floating-timer-pill.tsx`, `smart-input-bar.tsx`, `notes-grid.tsx`) updated to clear `--bottom-nav-h`; modals (`z-50` / `z-[100]`) and `FocusSanctuaryOverlay` (`z-[70]`) layer above `BottomNav` (`z-40`).

## Manual QA Checklist
- [ ] Phone width (320px / 375px): all 6 dock items fit without horizontal scroll, tap targets >= 44px, dock hides when typing in a text input.
- [ ] Desktop (1440px): centered bottom floating pill, tooltips appear above items on hover and keyboard focus, content spans full width without left rail.
- [ ] Light and Dark themes: dock surface, border, active dark pill, and inactive hover states render with proper contrast.
- [ ] Long pages: Expenses table footer/pagination, Assignments, and Notes scroll cleanly above `--bottom-nav-h` clearance.
- [ ] Modals, toasts, and full-screen focus view: dock hides on modals/focus view; toasts and `FloatingTimerPill` sit above the dock without overlap.

---

# Gallery Crispness & Pixel-Snapping Fix

- Added `computeGalleryGeometry(contentWidth, availableHeight, gap)` and `snapToDevicePixel(offset, dpr)` in `src/lib/landing/stash-helpers.ts`.
- Updated `src/components/landing/stash-gallery.tsx` to use integer window `width`/`height`/`step`, DPR-snapped `translate3d` on every rAF frame (no `.toFixed()`), static resize-only `scale()` on `.sl-sc`, `imageRendering: 'auto'`, and `unoptimized` lazy-loaded `<Image width={2560} height={1440} sizes="(max-width: 860px) 95vw, 1180px" />` for `expenses.jpg` and `projects.jpg`.
- Note: The chat-uploaded `.jpg` assets currently in `public/landing/screens/` are `1024x576`; `<Image>` is configured for `2560x1440` with `unoptimized` so dropping in full `2560x1440` files requires zero code changes.

---

# ShapeHero Final CTA (`FinalCta`)

- Installed Kokonut UI `shape-hero` via `npx shadcn@latest add https://kokonutui.com/r/shape-hero.json` (`src/components/kokonutui/shape-hero.tsx`, unmodified).
- Created `src/components/landing/final-cta.tsx` wrapping `ShapeHero` (`as="h2"`, responsive `fill={0.28}` / `0.18` below 640px, landing light-only tokens `--bg`/`--ink`/`--lime`/`--forest`/`--warn`/`--card`, generic Stash demo pills, `Continue with Google` -> `/login`, and `<footer>{BRAND}</footer>`).
- Replaced `StashFinalCta` with `FinalCta` in `src/components/landing/stash-landing-page.tsx`.

---

# Login Left Panel Ripple + Orbit Display

- Created `src/components/auth/login-orbit-display.tsx` and `src/components/auth/login-orbit-display.module.css` with a client-free, CSS-only 5-ring ripple + 2-ring orbit display (3 inner + 4 outer filled colored disc glyphs) and `{BRAND}` (`Stash`) center tile.
- Replaced the old `OrbitingCircles` and `"S."` emblem in `src/app/login/page.tsx` with `<LoginOrbitDisplay />`, removed unused `src/components/ui/orbiting-circles.tsx`, and removed unused `@keyframes orbit` / `.animate-orbit` from `src/app/globals.css`.
- Added render assertions in `tests/unit/login-page.test.tsx` verifying `Stash` center brand, absence of `>S.<`, 7 glyph discs, and `aria-hidden="true"`.

## Manual QA Checklist
- [ ] Light and Dark themes: center tile, dashed rings, pulsing ripples, and colored disc borders/shadows render cleanly with proper contrast.
- [ ] Reduced motion (`prefers-reduced-motion: reduce`): ripples do not pulse and orbits/glyphs do not spin.
- [ ] Viewports `1366x768` and `1920x1080`: `--s` scales smoothly without clipping or overflowing the left panel; mobile `< 1024px` keeps left panel hidden.
- [ ] Hover pause: hovering the orbit stage pauses ring and counter-spin animations smoothly.
- [ ] Upright icons: orbiting glyphs counter-rotate so icons remain upright throughout the orbit.

---

# Final CTA Pill Heap Expansion

- Created `src/components/landing/cta-pills.ts` with 18 pills total (14 text pills — all 5 existing plus 9 mixed English/Hinglish/Hindi additions — and 4 colored dots) so the total stays at 18 with ~39% white-outline pills and no two adjacent items sharing a color.
- Added `getCtaPillCount` / `getCtaPillsForWidth` (18 desktop >= 1024px, 14 tablet 640-1023px, 10 phone < 640px, keeping the 5 core pills in the first 10) and `shouldFlipPillLabel` (flips settled text labels 180deg when resting beyond +/-90deg).
- Updated `src/components/kokonutui/shape-hero.tsx` (70% horizontal spawn spread, +/-35deg initial angle, 56px vertical stagger, 1s sleep threshold, settled-only 180deg inner label flip, `z-10` on heading/actions) and `src/components/landing/final-cta.tsx` (`fill={1}` with breakpoint-sliced `CTA_PILLS`).
- Added unit tests in `tests/unit/stash-landing.test.tsx`.

## Manual QA Checklist
- [ ] `1440px` and `1920px` (desktop): 18 pills drop smoothly on scroll into view, forming a 2-3 layer heap across ~60-70% of the section width.
- [ ] Tablet (`640px-1023px`, e.g. `768px`): 14 pills render and stay inside the container without horizontal overflow.
- [ ] Phone (`< 640px`, e.g. `375px`): 10 pills render (including "chai ₹40", "gym", "hackathon idea", "DBMS notes", "lab report") and stay within the viewport.
- [ ] Reduced motion (`prefers-reduced-motion: reduce`): pile renders statically at rest with no falling animation and upright readable labels.
- [ ] Readability & layering: resting pills tilted beyond +/-90deg flip their inner text 180deg once settled; no pill hides behind or obscures the heading or "Continue with Google" button.

---

# Dashboard Today Card: Uniform Collapsible Rows & Completion Removal

- Added `filterIncompleteTodayTasks` and `toggleExpandedTaskId` in `src/components/dashboard/today-card/today-tasks.ts`, and optional `due_date` / `project` metadata on `TodayTaskItem` in `src/components/dashboard/today-card/morning-state.tsx`.
- Updated `src/components/dashboard/today-card/daytime-state.tsx` to filter out completed tasks, remove the permanently open featured block, render uniform collapsible 56px+ accordion rows (none open by default, only one open at a time, 200ms expand, 250ms fade+collapse exit, `prefers-reduced-motion` instant transitions, `aria-expanded`/`aria-controls`, stop-propagation on checkbox & actions), and show `"All clear for today."` when empty.
- Added a 5-second `role="status"` `"Task completed"` + `"Undo"` toast in `src/components/dashboard/variant3-dashboard-view.tsx` wired to the existing `toggleTask` mutation.
- Added unit tests in `tests/unit/today-card-rows.test.tsx` and updated `tests/unit/dashboard-layout.test.tsx`.

## Manual QA Checklist
- [ ] Complete a task: clicking checkbox marks it complete via `toggleTask`, animates the row out (~250ms), and shows `"Task completed"` + `"Undo"` toast for 5s.
- [ ] Undo: clicking `"Undo"` restores the task in its original position in Today and persists via `toggleTask`.
- [ ] Refresh after completing: completed tasks stay absent from Today after reload while remaining visible in Tasks/Projects/Assignments.
- [ ] Expand and collapse: no row is open on load; clicking a row header opens its Start Focus split button + duration dropdown; clicking again collapses it; chevron rotates smoothly.
- [ ] Only one open: clicking a second row closes the previously open row; clicking checkbox or Start Focus inside an open row does not toggle expansion.
- [ ] Keyboard use: Tab reaches checkbox and row header separately; Enter/Space toggles row expansion with visible focus rings.
- [ ] Light and Dark, reduced motion (`prefers-reduced-motion: reduce`), and phone width (`375px`): row contrast, instant transitions under reduced motion, and layout fit cleanly.

---

# Settings: Import Data

- Added `version: 1` (backward-compatible with legacy exports lacking `version`) to `getFullAccountExport` in `src/lib/actions/export.ts`.
- Created strict Zod entity & envelope schemas in `src/lib/import/schema.ts` (stripping unknown fields like `user_id`, enforcing 5 MB / 5,000 rows per table limits).
- Created `executeAccountImport` in `src/lib/import/engine.ts` and `importAccountData` server action in `src/lib/actions/import.ts`: session-derived `user_id`, fresh `crypto.randomUUID()` IDs with old->new relationship mapping, natural-key duplicate skipping, `dryRun` preview, atomic dependency-ordered batch inserts with reverse rollback on failure, per-user concurrency lock, and `revalidatePath`.
- Created `DataImportCard` in `src/components/settings/data-import-card.tsx` (accessible label, `.json` button & drag-and-drop, focus-trapped Esc-closable preview `Modal` with table & up to 5 errors, `role="status"` announcements, `AppRouterContext` refresh) and mounted it in `src/components/settings/bento-settings.tsx`.
- Added unit and security tests in `tests/unit/import-data.test.tsx`.

## Manual QA Checklist
- [ ] Export then import into a second account: export JSON snapshot from Account A, import into Account B; all items appear under Account B with zero `user_id` leakage.
- [ ] Import the same file twice: second run previews `0` to add and skips all existing rows as duplicates.
- [ ] Corrupted file / non-Stash JSON: shows clear error banner (`Unreadable file` / `This file is not a valid Stash export.`) and changes nothing.
- [ ] Huge file (> 5 MB) / > 5,000 rows: rejected with clear size/row-limit error before writing.
- [ ] Wrong file type (e.g. `.csv` or `.png`): rejected with `"Wrong file type. Please choose a .json Stash export file."`.
- [ ] Relationships intact: habit check-ins remain attached to their habits, notes/assignments to their projects, and expenses to their categories.
- [ ] Light and Dark themes & phone width (`375px`): card, preview modal table, buttons, and status banners render cleanly with visible focus rings and Esc close.

---

# Dashboard Today Card: Morning Mode Done-Task Filter

- Updated `src/components/dashboard/today-card/morning-state.tsx` to filter out completed tasks via `filterIncompleteTodayTasks`, animate completed rows out over ~250ms (`prefers-reduced-motion` instant), and render `"All clear for today."` when no incomplete tasks remain.
- Added `MorningState` done-task exclusion and empty-state tests in `tests/unit/today-card-rows.test.tsx`.

## Manual QA Checklist
- [ ] Tick a task in Today (both Morning and Daytime modes) and confirm it fades/collapses out and stays gone after page refresh.
- [ ] Click `"Undo"` on the 5s `"Task completed"` toast and confirm the task returns to its original position.
- [ ] Confirm the completed task remains visible in Tasks/Assignments/Projects and Life Score / streak counters still update.
- [ ] Light and Dark themes and `prefers-reduced-motion: reduce`: instant removal with zero layout jump.

---

# Expenses: Last 7 Days Hover-Trace Bar Chart

- Created `src/components/expenses/last-7-days-chart.tsx` (MIT-attributed adaptation of Evil Charts Hover Trace Bar Chart) using `motion/react` `useSpring` for the horizontal trace line, `@number-flow/react` `NumberFlow` for rolling INR digits, `formatInrWhole` (`Intl.NumberFormat('en-IN')`, no decimals), clamped plot bounds (`[8, 100]px`), keyboard navigation (`Tab`, `ArrowLeft`/`ArrowRight`, `Escape`), touch tap-to-toggle + outside-tap clear, `sr-only` 7-day summary, and `prefers-reduced-motion` instant fallback.
- Replaced the static bar markup in `src/components/finances/expenses-pace-chart.tsx` with `<Last7DaysChart />` while keeping the card header, Daily avg, This Week summary, delta %, and dashed red daily-limit line unchanged.
- Added unit and render tests in `tests/unit/last-7-days-chart.test.tsx`.

## Manual QA Checklist
- [ ] Hover each bar: hovered bar highlights in brand green, others dim, trace line springs to bar height, `@number-flow/react` counts smoothly, and static label above hovered bar hides.
- [ ] Tap on a phone: tapping a bar selects it and shows trace + readout; tapping outside clears it.
- [ ] Keyboard: Tab/ArrowLeft/ArrowRight focuses bars and shows trace + readout; Escape clears it.
- [ ] Light and Dark themes & `prefers-reduced-motion: reduce`: contrast is crisp in both themes; reduced motion snaps line and digits with no spring or scale.
- [ ] Edge cases: Hide charts toggle, month change, empty week with all zeros (`₹0`), and very large amounts (`₹1,23,456`) stay clamped inside the plot.
