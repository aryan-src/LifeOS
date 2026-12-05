# Stash (LifeOS) — College Carnival & Viva Study Guide

> **How to use this guide:** Everything in here is verified directly from the repository (`package.json`, `src/`, `supabase/migrations/`, config files, tests, and git history). Where something is not built or cannot be confirmed from the code, it is stated plainly so you never get caught guessing.

---

## A. The Pitch

### 30-Second Pitch
> "Stash is a calm, all-in-one personal workspace built for college students. Instead of juggling five separate apps for tasks, college assignments, daily habits, expense tracking, and notes, Stash puts them in one place with a single command bar (`⌘K`). You can type naturally in English or Hinglish—like *'500 ki sabji li'* or *'dbms assignment kal tak'*—and Gemini AI turns it into a saved expense or deadline. Every day also gets a 0–100 Life Score and a Daily Streak so you can actually see your consistency."

### 2-Minute Pitch
> "College students usually track their life across scattered tools: Notion for notes, Splitwise or a diary for pocket money, Google Tasks for to-dos, a separate Pomodoro timer, and spreadsheets for assignments. The friction of opening five apps means people stop tracking after a week.
>
> We built **Stash** (codenamed `lifeos` in the repo) to solve that with one focused workspace. At the top of every page sits an **Omni-Capture (`⌘K`)** bar powered by Google Gemini (`gemini-3.5-flash-lite` by default, with structured JSON output). You can type mixed English, Hinglish, or Hindi sentences—even multiple items at once like *'chai 20 aur samosa 15'*—and Stash previews the parsed intents before saving them to Supabase.
>
> On the **Dashboard**, a time-aware **Today** card adapts to Morning, Daytime, and Evening in your local timezone. A **Focus Sanctuary** timer runs Pomodoro or deep-work sessions and saves them with idempotent session IDs so refreshes never double-count. Underneath, **Habits**, **Assignments**, **Projects**, **Expenses**, and **Notes** all share one database with strict PostgreSQL Row-Level Security (RLS), so every user only sees their own rows. You also own your data completely: you can export everything as JSON, CSV, or Obsidian Markdown ZIPs, import a JSON snapshot back safely, or permanently delete your account."

### One-Line Answer ("What problem does this solve and for whom?")
> **Stash replaces 5–6 disconnected student productivity and expense apps with one fast, bilingual (English/Hinglish/Hindi) workspace that turns natural-language quick notes into structured tasks, deadlines, habits, and budgets.**

---

## B. What the App Does (Feature by Feature)

| # | Feature | What the User Sees | Behind the Scenes (Files & Functions) | Where Data Lives |
|---|---------|-------------------|---------------------------------------|------------------|
| 1 | **Landing Page (`/`)** | Editorial marketing page with hero demo, animated marquee, interactive day-mode switcher, horizontal 6-screen gallery (`expenses.jpg`, `projects.jpg`, and React previews), and a physics-powered 18-pill CTA heap (`FinalCta`). | `src/app/(marketing)/page.tsx`, `src/components/landing/stash-landing-page.tsx`, `stash-gallery.tsx` (DPR-snapped `translate3d`), `final-cta.tsx`, `cta-pills.ts`, `src/components/kokonutui/shape-hero.tsx` (custom 120Hz capsule physics). Logged-in users visiting `/` are redirected to `/dashboard`. | Static/marketing; no DB writes. |
| 2 | **Login (`/login`)** | Split-screen layout: CSS-only 5-ring ripple + 7-glyph orbit animation around `Stash` on the left, and a single **"Continue with Google"** card on the right (zero password forms). | `src/app/login/page.tsx`, `src/components/auth/login-orbit-display.tsx`, `src/app/auth/callback/route.ts`. Calls `supabase.auth.signInWithOAuth({ provider: 'google' })` and exchanges the OAuth code on `/auth/callback`. | `auth.users` & `public.profiles` (via DB trigger `handle_new_user`). |
| 3 | **Dashboard & Today Card (`/dashboard`)** | Greeting, **Life Score** ring (0–100), **Daily Streak** strip (`M T W T F S S`), **Time Focused** progress, **Pocket Money** budget summary, **Today** card (Morning / Daytime / Evening modes), and 4 bottom summary cards (Habits, Assignments, Projects, Notes). | `src/app/(app)/dashboard/page.tsx`, `src/components/dashboard/variant3-dashboard-view.tsx`, `today-card.tsx`, `morning-state.tsx`, `daytime-state.tsx`, `evening-state.tsx`, `today-tasks.ts`, `src/lib/actions/daily-loop.ts`. Done tasks are filtered out of Today via `filterIncompleteTodayTasks` and show a 5s `"Task completed"` + `"Undo"` toast. | `tasks`, `habits`, `habit_logs`, `focus_sessions`, `transactions`, `daily_check_ins`, `streak_freeze_logs`, `profiles`. |
| 4 | **Life Score (0–100)** | Radial score card with breakdown bars for Habits, Focus, Tasks, and Finance, plus delta vs. yesterday. | `calculateLifeScore()` in `src/lib/daily-loop/business-logic.ts`. | Computed on the fly from DB rows; not stored as a column. |
| 5 | **Daily Streak & Freezes** | Current streak count (`12D`), 7-day qualification strip, and Streak Freeze shield balance (up to 2 freezes held). | `getDailyMinimumChecklist()`, `calculateStreak()`, `calculateHabitStreakFromDates()` in `src/lib/daily-loop/business-logic.ts`. | `streak_freeze_logs` + derived from `focus_sessions`, `habit_logs`, `transactions`. |
| 6 | **Focus Timer & History (`/focus`)** | Full-screen Focus Sanctuary overlay, floating timer pill across pages, duration presets (`15m`, `25m`, `50m`, `90m`), breaks, and session history. | `src/lib/store/use-focus-timer-store.ts` (Zustand), `src/lib/daily-loop/focus-timer-engine.ts`, `src/components/focus/focus-sanctuary-overlay.tsx`, `floating-timer-pill.tsx`, `src/lib/actions/focus-session.ts`. Uses `client_session_id` UUID (`ON CONFLICT DO NOTHING`) for idempotency. | `focus_sessions` table. |
| 7 | **Quick Capture (`⌘K` & Smart Parser)** | Top bar input + modal/preview chips where users type English/Hinglish/Hindi commands or `?` queries. Shows parsed fields before saving and queues offline captures if disconnected. | `src/components/navigation/smart-input-bar.tsx`, `src/app/api/smart-input/route.ts`, `src/lib/smart-input/gemini.ts`, `schema.ts`, `rate-limit.ts`, `src/lib/actions/smart-input.ts`, `src/lib/offline/` (IndexedDB/local queue replay). | Routes to `transactions`, `tasks`, `assignments`, `habit_logs`, `focus_sessions`, `projects`, or `notes`. |
| 8 | **Expenses (`/finances`)** | Monthly summary bar, **Last 7 days** hover-trace bar chart (spring line + rolling `NumberFlow` INR readout), category breakdown, and **Recent Expenses** table/grid with search, category filter, sort, pagination, edit/delete, and `+ Add Expense` modal. | `src/app/(app)/finances/page.tsx`, `src/components/finances/finances-client-view.tsx`, `ledger-table.tsx`, `recent-expenses-controls.tsx`, `expenses-pace-chart.tsx`, `src/components/expenses/last-7-days-chart.tsx`, `src/lib/finances/derived.ts`, `src/lib/actions/finances.ts`. | `transactions` & `categories` tables. |
| 9 | **Assignments (`/assignments`)** | Academic assignment tracker with subject, due date, status (`not_started`, `in_progress`, `submission_pending`, `submitted`, `graded`), marks achieved/total, and project link. | `src/app/(app)/assignments/page.tsx`, `src/components/assignments/assignments-view.tsx`, `assignment-modal.tsx`, `src/lib/actions/assignments.ts`. | `assignments` table. |
| 10 | **Projects (`/projects`)** | Kanban board (using `@hello-pangea/dnd`), list, and timeline/calendar views across `backlog`, `active`, `paused`, and `completed` statuses, with priority (1–4) and deliverables. | `src/app/(app)/projects/page.tsx`, `src/components/projects/`, `create-project-modal.tsx`, `src/lib/actions/projects.ts`. | `projects` table. |
| 11 | **Habits (`/habits`)** | Daily habit tracker with 7-day check-in matrix, 2-day backdate rule (`isDateEditableForStreak`), and consecutive streak counter per habit. | `src/app/(app)/habits/page.tsx`, `src/components/habits/`, `src/lib/actions/habits.ts`. | `habits` & `habit_logs` tables. |
| 12 | **Notes & Ideas (`/notes`)** | Two-pane notes editor with project linking, plus an Ideas capture filter (`idea:` from Quick Capture). | `src/app/(app)/notes/page.tsx`, `src/components/notes/notes-grid.tsx`, `src/lib/actions/notes.ts`. | `notes` table (ideas are stored as notes/tasks — no separate `ideas` table). |
| 13 | **Tasks (`/tasks`)** | Full task list with completion toggle, priority (1–4), due date, optional `estimated_minutes`, project tag, and Start Focus button. | `src/app/(app)/tasks/page.tsx`, `src/components/tasks/task-checklist.tsx`, `task-item.tsx`, `today-focus-card.tsx`, `src/lib/actions/tasks.ts`. | `tasks` table. |
| 14 | **Settings (`/settings`)** | Profile name, timezone, daily focus goal, monthly allowance limit, currency symbol, theme selector, Export & Import cards, Sign Out, and Hold-to-Delete Account. | `src/app/(app)/settings/page.tsx`, `src/components/settings/bento-settings.tsx`, `delete-account-modal.tsx`, `src/lib/actions/profile.ts`. | `profiles` table. |
| 15 | **Theme Switching & Animation** | Supports Light, Dark, and System (`light`, `dark`, `monsoon-garden`, `monsoon-night`, `system` tokens in CSS) with ink-bleed / smooth transitions. | `src/components/providers/theme-provider.tsx`, `src/lib/theme/use-theme.ts`, `src/components/ui/switch-button.tsx`, `src/app/globals.css`. | `profiles.theme_preference` + `localStorage`. |
| 16 | **Export & Import** | **Export:** Obsidian Markdown ZIP, RFC-4180 CSV ZIP, or JSON snapshot (`version: 1`, `exportedAt`). **Import:** `.json` upload/drag-and-drop -> `dryRun` preview modal -> atomic add-only import with duplicate skipping. | `src/lib/actions/export.ts`, `src/lib/export/formatters.ts`, `src/lib/import/schema.ts`, `engine.ts`, `src/lib/actions/import.ts`, `src/components/settings/data-import-card.tsx`. | Reads/inserts across 8 user tables (`projects`, `categories`, `habits`, `habit_logs`, `tasks`, `transactions`, `assignments`, `notes`). |
| 17 | **Account Deletion** | Hold-button + two-step modal requiring confirmation + optional backup download before calling RPC `delete_my_account()`. | `src/components/settings/delete-account-modal.tsx`, `src/components/kokonutui/hold-button.tsx`, `deleteAccountAction()` in `src/lib/actions/profile.ts`. | Deletes all 12 public tables + `auth.users` row via `delete_my_account()` RPC. |
| 18 | **Bottom Navigation Dock** | Floating bottom pill dock across all logged-in pages for Dashboard, Projects, Assignments, Habits, Expenses, Notes (and hides when modals or full-screen focus open). | `src/components/layout/bottom-nav.tsx`, `app-shell.tsx`, `src/lib/navigation/nav-items.tsx`, `src/lib/store/use-ui-store.ts`. | Client UI state only (`useUIStore`). |
| 19 | **Onboarding Tour / Checklist** | **NOT BUILT.** Only a string mention (`customer onboarding`) exists in a project template placeholder; there is no interactive onboarding tour or checklist component. | `NOT CONFIRMED IN CODE` (not implemented). | N/A |

### Exact Formulas in Code

1. **Life Score (`calculateLifeScore` in `src/lib/daily-loop/business-logic.ts`):**
   - **Habits (max 35 pts):** If `habitsTotal > 0`: `min(35, round((habitsCompleted / habitsTotal) * 35))`. Else if `habitsCompleted > 0`: `35`. Else `0`.
   - **Focus (max 30 pts):** `focusGoal = daily_focus_goal_minutes > 0 ? daily_focus_goal_minutes : 240`. `min(30, round((focusMinutes / focusGoal) * 30))`.
   - **Tasks (max 20 pts):** `min(20, round((tasksCompleted / 3) * 20))` (target = 3 tasks/day).
   - **Finance / Allowance (max 15 pts):** Only awarded if `expensesLogged > 0 || dailyExpenseAmount > 0`. If `dailyExpenseAmount <= budget` (default budget `500`): `15`. If overspent: `max(0, round(15 - ((expense - budget) / budget) * 15))`.
   - **Total:** `min(100, max(0, habitsScore + focusScore + tasksScore + financeScore))`.
   - **Delta:** `todayScore.total - yesterdayScore.total`.

2. **Daily Minimum & Streak (`getDailyMinimumChecklist`, `calculateStreak`):**
   - A day **qualifies** if **at least 2 of 3** are true: `(1) focusSessionsCompleted >= 1`, `(2) habitsCompleted >= 1`, `(3) expensesLogged >= 1`. (*Tasks do NOT count toward streak qualification.*)
   - Focus sessions qualify only if mode is `pomodoro | deep-work | stopwatch` AND either completed normally (`duration_seconds > 0`), `duration_seconds >= target_duration_seconds`, or ended early with `duration_seconds >= 600` (10 minutes).
   - **Streak Freezes:** 1 earned per 7 consecutive qualified days, max 2 held at once; `freezesLeft = earned - used` (clamped `0..2`).
   - **Today Card Modes (`getTodayCardMode`):** `00:00–11:59` -> `morning`, `12:00–17:59` -> `daytime`, `18:00–23:59` -> `evening` (in `userTimezone`).

3. **Expenses Budget & Daily Limit (`computeExpensesSummary` in `src/lib/finances/derived.ts`):**
   - `remainingBalance = max(0, monthlyLimit - totalSpent)`
   - `percentUtilized = monthlyLimit > 0 ? min(100, Number(((totalSpent / monthlyLimit) * 100).toFixed(1))) : 0`
   - `safeDailyPace = monthlyLimit > 0 && daysLeft > 0 ? max(0, floor(remainingBalance / daysLeft)) : 0`
   - Bar tone: `>= 90%` -> `error`, `>= 75%` -> `tertiary`, else `secondary`.

---

## C. Tech Stack: What, Why, and the Alternative

| Category | Name & Version | What It Does in Stash | Why It Was Sensible | Judge Alternative & Why We Didn't Use It |
|---|---|---|---|---|
| **Framework** | **Next.js `^16.3.8`** (App Router, Webpack build) | Full-stack React framework: SSR pages, route groups `(app)`/`(marketing)`, Server Actions, `/api/smart-input` route, security headers. | One codebase for frontend UI + secure server mutations; built-in `revalidatePath`. | *Vite + Express:* Requires maintaining two separate repos/deployments and manual CORS/auth wiring. |
| **Language** | **TypeScript `^6.0.3`**, **React `^19.3.0`** | Strict static typing across DB rows, Server Actions, Zod schemas, and UI components. | Catches schema/API mismatches at build time (`tsc --noEmit`). | *Plain JavaScript:* Faster to start, but high bug risk across 12 DB tables and complex state. |
| **Database & Auth** | **Supabase** (`@supabase/supabase-js ^2.117.2`, `@supabase/ssr ^0.12.7`) | Hosted PostgreSQL database, Google OAuth, cookie-based SSR sessions, and Row-Level Security (RLS). | Gives us real SQL foreign keys, unique constraints, and DB-enforced multi-tenant isolation out of the box. | *Firebase:* NoSQL makes relational joins (habits + logs, projects + tasks) and strict relational constraints harder; SQL fits our 12-table model better. |
| **Styling** | **Tailwind CSS `^3.4.19`**, `clsx ^2.1.1`, `tailwind-merge ^3.7.0`, `class-variance-authority ^0.7.1` | Utility-first styling, CSS variable theming (`--color-*`, `--fin-*`), and `cn()` class merging. | Rapid UI iteration with consistent design tokens and zero runtime CSS-in-JS overhead. | *Styled-Components / MUI:* Heavier runtime bundle and harder to customize cleanly to our Stitch/editorial palette. |
| **AI SDK** | **Google GenAI (`@google/genai ^3.7.0`)** | Calls Gemini (`gemini-3.5-flash-lite`) with JSON Schema structured output for Smart Input. | Official SDK with native `responseSchema` guarantees typed JSON intents instead of brittle regex parsing. | *OpenAI SDK / LangChain:* LangChain adds unnecessary abstraction for one structured-output call; Gemini Flash Lite is fast and supports Devanagari/Hinglish well. |
| **State Management** | **Zustand `^5.0.15`** | Global client stores for Focus Timer (`use-focus-timer-store.ts`) and Dock/Modal visibility (`use-ui-store.ts`). | Tiny footprint (~1KB), no Provider boilerplate, persists timer across route changes. | *Redux Toolkit:* Excessive boilerplate for two lightweight client stores. |
| **Validation** | **Zod `^3.23.8`** | Validates Server Action inputs, Smart Input API payloads, and Import JSON snapshots (`src/lib/import/schema.ts`). | Single source of truth for runtime validation + TypeScript inference. | *Yup / Joi:* Zod integrates better with TypeScript and is lighter. |
| **Animation & Scroll** | **Motion (`motion ^14.0.0`)**, **Lenis `^1.3.30`** | `motion/react` animates Today row exits, pagination pills, and hover-trace spring lines; `lenis` provides smooth scrolling on marketing pages. | Declarative React springs with `useReducedMotion()` built in. | *GSAP:* Commercial licensing concerns for some uses and heavier imperative DOM refs. |
| **Numbers & Charts** | **@number-flow/react `^0.6.2`**, **Recharts `^3.10.1`** | `@number-flow/react` animates rolling rupee digits in the Last 7 days hover-trace chart; `recharts` is installed as a chart dependency. | Smooth digit-by-digit transitions (`Intl` INR formatting) without writing custom canvas/SVG counters. | *Chart.js:* Less composable with React state and Tailwind tokens. |
| **UI, Icons & DND** | **lucide-react `^1.52.0`**, **react-icons `^5.7.0`**, **@hello-pangea/dnd `^18.0.1`**, **react-day-picker `^10.0.2`**, **border-beam `^1.4.1`**, **date-fns `^4.4.0`** | `lucide-react` = app icons; `react-icons` = `gradient-menu.tsx`; `@hello-pangea/dnd` = Projects Kanban drag-and-drop; `react-day-picker` = calendar popovers; `border-beam` = `border-beam-search.tsx`; `date-fns` = date formatting. | Proven accessible primitives instead of reinventing drag-and-drop or date pickers. | *Custom drag-and-drop:* Too error-prone for keyboard accessibility and touch devices. |
| **Testing & Tooling** | **Vitest `^5.0.3`**, **Playwright `^1.63.0`**, **ESLint `^9.39.5`**, **@vercel/analytics `^2.0.1`** | Vitest runs 89 unit/integration test files; Playwright runs 4 E2E specs; ESLint enforces lint rules; Vercel Analytics tracks page views. | Fast Node-based unit tests + real browser E2E checks in GitHub Actions CI. | *Jest:* Slower ESM/TypeScript setup compared to Vitest. |
| **Hosting** | **Vercel** (`vercel.json`) + **Supabase Cloud** | Serverless hosting for Next.js + managed Postgres/Auth. | Zero-config Next.js deploys with preview URLs and edge/serverless headers. | *AWS EC2:* Manual server patching, SSL, and scaling setup. |

---

## D. Architecture in Plain Words

```text
+------------------+       HTTPS        +--------------------------------------+       HTTPS / SQL       +------------------------+
|  User's Browser  | <----------------> |        Next.js 16 (Vercel)           | <---------------------> |   Supabase (Postgres)  |
|  - Client Comps  |                    |  - Middleware (session refresh/guard)|                         |   - Auth (Google OAuth)|
|  - Zustand Store |                    |  - Server Components (initial fetch) |                         |   - 12 Public Tables   |
|  - Offline Queue |                    |  - Server Actions (mutations/import) |                         |   - RLS (user_id check)|
+------------------+                    |  - /api/smart-input (Route Handler)  |                         +------------------------+
                                        +------------------+-------------------+
                                                           | HTTPS (server-only GEMINI_API_KEY)
                                                           v
                                        +--------------------------------------+
                                        |   Google Gemini API                  |
                                        |   (gemini-3.5-flash-lite JSON parse) |
                                        +--------------------------------------+
```

### 3 Example Request Flows
1. **Logging in with Google:**
   - Browser clicks **"Continue with Google"** on `/login` (`src/app/login/page.tsx`) -> Supabase redirects to Google OAuth -> Google redirects back to `/auth/callback` (`src/app/auth/callback/route.ts`) -> server exchanges the code for an HTTP-only session cookie -> Postgres trigger `handle_new_user()` creates a row in `public.profiles` -> user lands on `/dashboard`.
2. **Adding an expense with Quick Capture (`⌘K`):**
   - Browser types `"500 ki sabji li"` in `SmartInputBar` -> `POST /api/smart-input` checks user session + in-memory rate limit (20 req/min) -> fetches user's existing categories/projects -> sends prompt + schema to Gemini -> returns structured JSON `{ type: 'expense', amount: 500, category: 'Vegetable', note: 'sabji' }` -> user confirms -> Server Action `commitSmartIntents()` (`src/lib/actions/smart-input.ts`) validates with Zod and inserts into `transactions` with `user_id = auth.uid()`.
3. **Completing a task on the Today card:**
   - User clicks the circle on a task in `MorningState` or `DaytimeState` -> `Variant3DashboardView.handleToggleTask()` updates React state immediately (optimistic update), hides the row with a 250ms animation, and shows a 5s `"Task completed"` + `"Undo"` toast -> simultaneously calls Server Action `toggleTask(taskId, true)` -> updates `tasks.is_completed` in Supabase -> if the request fails, rolls the task back to incomplete.

### Key Terms in 1–2 Lines (with Real Files)
- **Server Component vs. Client Component:** A Server Component runs only on the server and fetches data directly from Supabase without sending DB code to the browser (e.g., `src/app/(app)/dashboard/page.tsx`); a Client Component (`'use client'`) runs in the browser for clicks, timers, and animations (e.g., `src/components/dashboard/variant3-dashboard-view.tsx`).
- **Server Action:** An async `'use server'` function called directly from a React component that runs safely on the server like a mini API endpoint (e.g., `toggleTask` in `src/lib/actions/tasks.ts` or `importAccountData` in `src/lib/actions/import.ts`).
- **Optimistic Update:** Updating the UI *before* the server replies so the app feels instant, and rolling back if the server returns an error (e.g., `handleToggleTask` in `src/components/dashboard/variant3-dashboard-view.tsx`).
- **Route Group:** A Next.js folder wrapped in parentheses like `(app)` or `(marketing)` that shares a layout (like the bottom dock in `src/app/(app)/layout.tsx`) without adding `(app)` to the URL.

---

## E. Database and Data Model

All **12 public tables** live in PostgreSQL on Supabase (`supabase/migrations/`):

1. **`profiles`**: `id` (PK, FK -> `auth.users`), `full_name`, `avatar_url`, `monthly_allowance_limit`, `currency_symbol`, `theme_preference`, `timezone` (nullable), `daily_focus_goal_minutes` (default `240`), `created_at`, `updated_at`.
2. **`projects`**: `id` (PK), `user_id` (FK -> `auth.users`), `title`, `slug` (`unique(user_id, slug)`), `status` (`backlog|active|paused|completed`), `priority` (`1..4`), `description`, `created_at`, `updated_at`.
3. **`tasks`**: `id` (PK), `user_id` (FK), `project_id` (nullable FK -> `projects`), `title`, `is_completed`, `in_progress`, `priority` (`1..4`), `due_date`, `estimated_minutes` (added in `20261204233000_add_estimated_minutes.sql`), `created_at`, `updated_at`.
4. **`categories`**: `id` (PK), `user_id` (FK), `name`, `color`, `type` (`income|expense`), `unique(user_id, name, type)`.
5. **`transactions`**: `id` (PK), `user_id` (FK), `project_id` (nullable FK), `category_id` (nullable FK -> `categories`), `date`, `amount`, `type` (`income|expense|transfer`), `description`, `created_at`.
6. **`notes`**: `id` (PK), `user_id` (FK), `project_id` (nullable FK), `title`, `content`, `created_at`, `updated_at`.
7. **`assignments`**: `id` (PK), `user_id` (FK), `project_id` (nullable FK), `subject`, `title`, `due_date`, `status` (`assignment_status` enum: `not_started|in_progress|submission_pending|submitted|graded`), `marks_achieved`, `total_marks`, `estimated_minutes`, `created_at`, `updated_at`.
8. **`habits`**: `id` (PK), `user_id` (FK), `title`, `description`, `created_at`.
9. **`habit_logs`**: `id` (PK), `habit_id` (FK -> `habits` cascade), `user_id` (FK), `date`, `is_completed`, `unique(habit_id, date)`.
10. **`focus_sessions`**: `id` (PK), `user_id` (FK), `client_session_id` (`uuid unique`), `task_id` (nullable FK), `project_id` (nullable FK), `duration_seconds` (`> 0`), `started_at`, `ended_at`, `mode` (`pomodoro|short-break|long-break|stopwatch|deep-work`), `created_at`.
11. **`daily_check_ins`**: `id` (PK), `user_id` (FK), `check_in_date`, `mood` (`exhausted|tough|neutral|good|great`), `reflection_text`, `finished_task_titles` (`jsonb`), `created_at`, `unique(user_id, check_in_date)`.
12. **`streak_freeze_logs`**: `id` (PK), `user_id` (FK), `freeze_date`, `used_at`, `created_at`, `unique(user_id, freeze_date)`.

### Database Functions & Triggers
- **`handle_new_user()`**: Trigger on `auth.users` insert; automatically creates a clean `profiles` row (`full_name`, `avatar_url`) with zero pre-seeded demo data (`20261122010000_clean_new_user_state.sql`).
- **`handle_updated_at()`**: Trigger that auto-updates `updated_at` timestamps on edits.
- **`promote_to_project()`**: RPC function (`20261006000001_promote_rpc.sql`, hardened in `20261017000000_restore_rls.sql`) to promote an item into a project.
- **`delete_my_account()`**: `SECURITY DEFINER` RPC (`20261122020000_delete_my_account.sql`) that checks `auth.uid()`, deletes the user's rows across all 12 public tables in reverse dependency order, and deletes their `auth.users` row. *(Note: comment inside migration notes it must only be applied when the live DB matches all 12 tables.)*

### Row-Level Security (RLS) in Plain Language
> Every table has RLS enabled (`20261019203000_enforce_strict_rls_and_user_isolation.sql` and `20261117000000_daily_loop_and_focus.sql`): **"A logged-in user can only read, insert, update, or delete rows where `user_id = auth.uid()` (or `id = auth.uid()` on `profiles`)."** Even if someone tampers with a browser request, PostgreSQL rejects any cross-user read or write.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 id"
    AUTH_USERS ||--o{ PROJECTS : owns
    AUTH_USERS ||--o{ TASKS : owns
    AUTH_USERS ||--o{ CATEGORIES : owns
    AUTH_USERS ||--o{ TRANSACTIONS : owns
    AUTH_USERS ||--o{ NOTES : owns
    AUTH_USERS ||--o{ ASSIGNMENTS : owns
    AUTH_USERS ||--o{ HABITS : owns
    AUTH_USERS ||--o{ FOCUS_SESSIONS : owns
    AUTH_USERS ||--o{ DAILY_CHECK_INS : owns
    AUTH_USERS ||--o{ STREAK_FREEZE_LOGS : owns
    PROJECTS ||--o{ TASKS : "project_id (set null)"
    PROJECTS ||--o{ TRANSACTIONS : "project_id (set null)"
    PROJECTS ||--o{ NOTES : "project_id (set null)"
    PROJECTS ||--o{ ASSIGNMENTS : "project_id (set null)"
    PROJECTS ||--o{ FOCUS_SESSIONS : "project_id (set null)"
    CATEGORIES ||--o{ TRANSACTIONS : "category_id (set null)"
    HABITS ||--o{ HABIT_LOGS : "habit_id (cascade)"
    TASKS ||--o{ FOCUS_SESSIONS : "task_id (set null)"
```

---

## F. Authentication and Security

1. **Sign-in & Session Checking:** Google OAuth via Supabase -> `/auth/callback` exchanges code for HTTP-only cookies -> `src/middleware.ts` runs `updateSession(request)` on every non-static request to refresh tokens and protect `(app)` routes -> every Server Action and `/api/smart-input` calls `getAuthenticatedUser(supabase)` (`supabase.auth.getUser()`).
2. **Dev Auth Bypass (`DEV_BYPASS_AUTH`):**
   - **Can it run in production?** **No.** `isDevAuthBypassEnabled()` in `src/lib/supabase/dev-auth.ts` explicitly checks `if (process.env.NODE_ENV === 'production') return false;` AND requires `NODE_ENV === 'development' && DEV_BYPASS_AUTH === 'true'`. Even in dev bypass mode, mutations return `DEV_BYPASS_MUTATION_ERROR` and `/api/smart-input` returns `401 Unauthorized`.
3. **Security Headers & CSP (`next.config.mjs` & `vercel.json`):**
   - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and a strict `Content-Security-Policy` (`frame-ancestors 'none'`, `object-src 'none'`, `connect-src 'self' blob: https://*.supabase.co wss://*.supabase.co`).
4. **Import Validation (`src/lib/import/schema.ts`, `engine.ts`, `actions/import.ts`):**
   - Rejects logged-out requests, files `> 5 MB`, non-JSON files, and tables `> 5,000` rows.
   - Strips unknown fields (including any `user_id` in the file), forces `user_id = user.id` from session, generates fresh `crypto.randomUUID()` IDs, skips natural-key duplicates, skips missing-parent rows, and rolls back all inserted batches if any batch fails.
5. **Account Deletion:** Protected by `auth.uid()` inside `delete_my_account()`, revoked from `anon` and `public`, granted only to `authenticated`.
6. **Secrets (Names Only):**
   - `NEXT_PUBLIC_SUPABASE_URL` (public Supabase project URL)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (public Supabase anon key; safe only because RLS enforces isolation)
   - `GEMINI_API_KEY` (server-only Google Gemini API key; never prefixed with `NEXT_PUBLIC_`)
   - `GEMINI_MODEL` / `SMART_INPUT_MODEL` (optional server model override)
   - `DEV_BYPASS_AUTH` (local dev preview flag; disabled in production)
   - `NEXT_PUBLIC_FEATURE_PLANNER`, `NEXT_PUBLIC_FEATURE_SMART_QUERY` (optional feature flags)
7. **Real Weaknesses to Know Honestly:**
   - **In-memory rate limiter (`src/lib/smart-input/rate-limit.ts`):** Uses a Node `Map` (`20 req / 60s` per user), which resets across serverless cold starts/instances on Vercel (not shared via Redis).
   - **CSP `unsafe-inline` / `unsafe-eval`:** `script-src` allows `'unsafe-inline' 'unsafe-eval'` for Next.js/Tailwind compatibility.
   - **No rate limiter on `importAccountData` beyond concurrency lock:** Blocks parallel imports for the same user in one instance, but has no per-hour quota.
   - **Import atomicity is app-level rollback, not a single Postgres SQL transaction:** If a batch fails mid-way, `engine.ts` deletes previously inserted IDs; if the server process crashed mid-rollback, partial rows could remain.
   - **No automated cloud DB backups configured in repo:** Only manual scripts (`scripts/backup-prod-data.mjs`).

---

## G. AI and Smart Features

- **Where AI is used:** Only in **Smart Input (`⌘K`)** via `POST /api/smart-input` (`src/app/api/smart-input/route.ts` -> `src/lib/smart-input/gemini.ts`).
- **Model & SDK:** `@google/genai` calling `gemini-3.5-flash-lite` (default `DEFAULT_GEMINI_FLASH_MODEL`) with a `16,000ms` timeout and 1 automatic retry on transient `429/5xx` or malformed JSON.
- **What is sent to Gemini:** The user's short text input + today/tomorrow/yesterday dates in their timezone + a compact context list of their existing category names, active assignments, projects, and habits (`src/lib/smart-input/server-context.ts`) so Gemini can match existing IDs. **No passwords, tokens, or emails are sent.**
- **What comes back:** Strict JSON matching `SMART_INPUT_RESPONSE_SCHEMA`: an `intents[]` array of typed actions (`expense`, `task`, `assignment`, `habit_checkin`, `focus_log`, `project`, `idea`, `navigate`, `query`, `unknown`), `confidence`, `matchedId`, `missing[]`, and `fields`.
- **English, Hindi & Hinglish:** The system prompt explicitly teaches Gemini Hinglish/Hindi vocabulary (`aaj`, `kal`, `parso`, `ghante`, `li/liya/kharch`, `karna hai`, `kiya`, `kholo`) and tense rules (`"kal tak"` = tomorrow vs. `"kal liya"` = yesterday). *Limit:* Heavy slang, typos, or ambiguous dates without tense context can still misclassify or omit fields, which is why Stash shows a preview/missing-field prompt before saving.
- **Plain-code rules vs. AI:** Date math, natural-key deduplication, Life Score, streaks, budget pace, and `query` execution (`executeWhitelistedQuery` behind `NEXT_PUBLIC_FEATURE_SMART_QUERY`) are 100% deterministic TypeScript—AI never writes SQL or mutates the DB directly.
- **Voice input (e.g., Wispr Flow):** **NOT BUILT** in this repository (`NO_VOICE`).

---

## H. Performance and UX Decisions

- **Smooth scrolling & Landing gallery:** `lenis` provides smooth scroll on `(marketing)` pages (`marketing-lenis-provider.tsx`); `stash-gallery.tsx` snaps CSS `translate3d` offsets to integer device pixels (`snapToDevicePixel`) so screenshots stay crisp on Retina screens without sub-pixel blur.
- **Animations & Reduced Motion:** `motion/react` drives spring physics on the Last 7 days hover-trace line, Today row accordion/exit, and pagination pills, while CSS `@keyframes` handles the login ripple-orbit. Every animated component checks `useReducedMotion()` or `@media (prefers-reduced-motion: reduce)` to disable motion cleanly.
- **Accessibility:** Semantic `<main>`, `<nav>`, `<article>`, `role="status"` toasts, `aria-expanded`/`aria-controls` on Today accordion rows, `sr-only` 7-day summary + keyboard arrow navigation on the bar chart, focus-trapped `Modal` with `Esc` close, and visible focus rings.
- **Responsive & Navigation:** Bottom floating dock (`BottomNav`) replaces the old left sidebar so mobile and desktop share one clean layout; `FinalCta` scales pill count by viewport (`18` desktop, `14` tablet, `10` phone).
- **Theme Tokens:** Semantic CSS variables (`--color-*`, `--fin-*`) in `globals.css` and `finances-viewport.css` keep Light, Dark, Monsoon Garden, and Monsoon Night consistent.

---

## I. Testing and Quality

- **Test tools:** **Vitest `^5.0.3`** (unit & SSR component tests in `environment: 'node'`) and **Playwright `^1.63.0`** (4 E2E specs in `tests/e2e/`: `auth-guards.spec.ts`, `bottom-nav.spec.ts`, `landing-stash.spec.ts`, `relational-workflows.spec.ts`).
- **Live Vitest run (`npx vitest run --reporter=dot`):**
  - **89 test files total:** **88 passed, 1 skipped**
  - **536 tests total:** **528 passed, 8 skipped** (`tests/unit/smart-input-live.test.ts` skips 8 live Gemini API tests when no live key/flag is enabled).
- **What IS tested:** Zod validations, Life Score & streak math, finance derived summaries & hover-trace formatting, import/export round-trip, deduplication, rollback & security checks, middleware auth guards, RLS isolation logic, Today card filtering, bottom nav, and login page rendering.
- **What is NOT tested:**
  - Full interactive browser DOM click/drag tests in Vitest (Vitest runs in `node` with `renderToString`, not `jsdom`).
  - Live Supabase database integration tests in CI (CI uses mock Supabase env vars and runs `auth-guards.spec.ts` only).
  - Visual regression screenshots across all 4 themes.

---

## J. Deployment and Operations

- **Build & Hosting:** `npm run build` (`next build --webpack`) deploys to **Vercel** (`vercel.json` mirrors `next.config.mjs` security headers).
- **CI Pipeline (`.github/workflows/ci.yml`):** Runs on `push` / `pull_request` to `main` and `fix/*`: `npm run lint` -> `npx tsc --noEmit` -> `npm test` -> `npm run build` -> Playwright `tests/e2e/auth-guards.spec.ts`.
- **Environment Variables (Names Only):** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `SMART_INPUT_MODEL`, `DEV_BYPASS_AUTH` (dev only), `NEXT_PUBLIC_FEATURE_PLANNER`, `NEXT_PUBLIC_FEATURE_SMART_QUERY`.
- **Migrations:** Applied via `npm run db:push` (`supabase db push`), with types generated via `npm run db:types`.
- **Monitoring & Backups:** `@vercel/analytics` tracks basic page views. **No automated error tracking (e.g., Sentry) or automated scheduled DB backups exist in the repo** (only manual CLI scripts in `scripts/`).

---

## K. Honest Status and Limitations

- **Finished & Working:** Google OAuth + strict RLS across 12 tables, Dashboard (Life Score, Streak, Today card, 4 summary cards), Focus Sanctuary timer + history, Quick Capture (`⌘K`) with Gemini English/Hinglish/Hindi parsing + offline queue, Expenses (with hover-trace chart & pagination), Assignments, Projects (Kanban/List/Calendar), Habits, Notes, Settings (themes, Export JSON/CSV/MD, Import JSON preview & atomic add, Hold-to-Delete Account), Marketing landing page.
- **Behind Feature Flags (Off by Default):** `NEXT_PUBLIC_FEATURE_PLANNER` (suggested day plan) and `NEXT_PUBLIC_FEATURE_SMART_QUERY` (read-only `?` NL queries via Gemini).
- **Dev-Only / Unapplied:** `DEV_BYPASS_AUTH` (local preview only, disabled in prod); `20261122020000_delete_my_account.sql` has a header comment noting it must be verified against the live DB before applying.
- **Unmerged Feature Branches:** Work is spread across feature branches (e.g., `feat/expenses-hover-trace-chart`, `fix/today-done-tasks-hide`, `feat/import-data`, `feat/cta-pill-heap`) not yet merged into `main`.
- **Not Built:** Voice input (Wispr Flow), onboarding tour/checklist, Redis-backed distributed rate limiting, push/email notifications, mobile native app.
- **What We Would Build Next:** Merge open feature branches to `main`, move Smart Input rate limiting to Upstash/Redis, add a guided first-run onboarding checklist, enable `FEATURE_PLANNER` & `FEATURE_SMART_QUERY` after testing, and add automated Sentry error tracking.

---

## L. The 40 Hardest Questions (Spoken Answers)

### Idea & Users
1. **Why build another productivity app?** Students don't quit tracking because they're lazy—they quit because logging one expense or deadline across 4 separate apps takes too many clicks. Stash puts everything in one calm workspace with one `⌘K` bar.
2. **Who is your target user?** College students in India who juggle classes, assignments, projects, habits, and a monthly pocket-money allowance, and naturally think in English, Hinglish, or Hindi.
3. **How is this different from Notion?** Notion is a blank canvas where you spend hours building templates before tracking anything. Stash is opinionated out of the box—Life Score, Daily Streak, Pocket Money pace, and Hinglish quick capture work on day one.
4. **How is this different from Google Tasks + Splitwise?** Google Tasks doesn't track expenses or focus sessions, and Splitwise doesn't track assignments or habit streaks. Stash connects them into one daily feedback loop.
5. **What if a student doesn't care about Life Score?** Every module—Tasks, Expenses, Notes, Habits, Assignments—works completely independently from the bottom dock; Life Score is just a visual summary on the dashboard.

### Tech Choices
6. **Why Next.js instead of plain React (Vite)?** Next.js lets us keep our Gemini API key, auth checks, and database mutations on the server via Server Actions and Route Handlers without maintaining a separate Express backend.
7. **Why Supabase instead of Firebase?** Our data is relational—projects link to tasks, habits link to daily logs, categories link to expenses. PostgreSQL handles foreign keys, unique constraints, and Row-Level Security much more cleanly than a NoSQL document store.
8. **Why Zustand instead of Redux?** We only needed global client state for the Focus Timer and UI dock/modal flags. Zustand does that in ~40 lines with zero boilerplate.
9. **Why Tailwind CSS?** It lets us build custom responsive layouts quickly while tying colors directly to CSS variables so Light, Dark, and Monsoon themes switch cleanly.
10. **What did you build yourself vs. use from libraries?** We used Supabase for auth/DB, Gemini SDK for NL parsing, `@hello-pangea/dnd` for Kanban, `@number-flow/react` for rolling digits, and Kokonut/Evil Charts ideas for UI polish. We wrote the Life Score & streak engine, Hinglish prompt/schema pipeline, offline capture queue, atomic JSON importer, and all domain views ourselves.

### Security & Privacy
11. **How is user data protected?** Every single table in PostgreSQL has Row-Level Security enabled with `auth.uid() = user_id`, meaning the database itself blocks any user from reading or modifying another user's rows.
12. **What if someone edits the JSON export file to put another user's `user_id` before importing?** Our Zod schema strips unknown fields including `user_id`, and the server ignores file IDs completely—it overwrites `user_id` from the verified Supabase session.
13. **Can `DEV_BYPASS_AUTH` be abused in production?** No. `isDevAuthBypassEnabled()` hard-returns `false` whenever `NODE_ENV === 'production'`, and even in local dev mode, database writes and Smart Input are blocked without a real session.
14. **Where is the Gemini API key stored?** Strictly in server environment variables (`GEMINI_API_KEY`) and never prefixed with `NEXT_PUBLIC_`, so it is never bundled into browser JavaScript.
15. **How do you prevent XSS from imported notes or user input?** React escapes all rendered text by default (we even have a unit test verifying `<script>alert(1)</script>` renders escaped), and `next.config.mjs` sets `X-Content-Type-Options: nosniff` and a strict `Content-Security-Policy`.
16. **Who owns the user's data?** The user does. They can export everything anytime as JSON, CSV, or Obsidian Markdown ZIPs, or permanently wipe all 12 tables and their auth record using Delete Account.

### AI & Smart Input
17. **What happens if Gemini AI is down or rate-limited?** The API returns a clean typed error, nothing is saved silently, and the user can still use every standard form and button in the app normally.
18. **What if Gemini hallucinates an amount or date?** Our system prompt explicitly forbids inventing amounts, durations, or dates—missing fields are returned in `missing[]`, and the UI always shows a confirmation preview before writing to the database.
19. **How do you prevent someone from spamming your Gemini API key?** `/api/smart-input` requires an authenticated session and enforces a 20 requests/minute per-user rate limit (`checkSmartInputRateLimit`).
20. **How does Hinglish work? Does it need a separate NLP model?** No separate model—we use `gemini-3.5-flash-lite` with structured JSON output and explicit Hinglish tense rules in the prompt (like `"kal tak"` = tomorrow vs. `"kal liya"` = yesterday).
21. **Can AI directly delete or query my database?** No. AI only returns a JSON intent object; deterministic TypeScript validates it with Zod before calling Supabase.

### Database & Data Integrity
22. **What if a user refreshes mid-focus session or clicks twice?** Focus sessions use a client-generated `client_session_id` UUID with a `UNIQUE` constraint (`ON CONFLICT DO NOTHING`), so double-submits never create duplicate sessions.
23. **What if an import fails halfway through?** The importer inserts in dependency order and tracks every created ID; if any batch fails, it deletes all newly inserted rows in reverse order so the account is never left half-imported.
24. **What happens if I import the same export file twice?** We check natural keys (like title + due date for tasks, or amount + date + description for expenses) and skip duplicates, so importing twice adds 0 duplicates.
25. **Why do completed tasks disappear from the Today card? Are they deleted?** No, they are never deleted—they stay saved in `tasks` with `is_completed = true` and remain visible on Tasks, Projects, and counters; Today simply filters to incomplete tasks.
26. **What if a habit check-in in an import file points to a deleted habit?** The importer tracks an old-to-new habit ID map; if the parent habit is missing, the orphan check-in is safely skipped and counted under `missingParent`.

### Scaling & Reliability
27. **What if two people—or two tabs—open the app at once?** Each user is isolated by RLS; for the same user in two tabs, focus sessions deduplicate via `client_session_id`, and concurrent imports are blocked by a per-user lock.
28. **What if Supabase goes down during quick capture?** The client has an offline capture queue (`src/lib/offline/`) that stores pending items locally and replays them when connectivity returns.
29. **How would this handle 10,000 users?** Next.js on Vercel scales statelessly, and Supabase Postgres has composite indexes on `(user_id, date/started_at)`. To truly support 10,000 active users, we would move the in-memory Smart Input rate limiter to Redis/Upstash and enable connection pooling.
30. **What if a user uploads a 50 MB file to Import?** Both the browser and server reject any file over 5 MB or any table over 5,000 rows before parsing.

### Testing & Quality
31. **How do you know your features actually work?** We have 89 Vitest test files (528 passing unit/component tests) plus 4 Playwright E2E specs, and GitHub Actions CI runs lint, TypeScript, tests, production build, and E2E auth guards on pushes.
32. **What is the weak spot in your testing?** Our Vitest tests run in Node (`renderToString`), not `jsdom`, so browser-only drag/hover interactions are verified manually or via Playwright rather than unit-tested in a DOM.
33. **How do you verify RLS isn't accidentally broken?** We have `tests/unit/rls-isolation.test.ts` and `tests/unit/auth-security.test.tsx`, plus `scripts/verify-phase-1.mjs` (`npm run verify:rls`).

### UX & Design
34. **Why a bottom dock instead of a left sidebar?** A bottom floating pill dock gives full horizontal width to Kanban boards and expense tables on desktop and feels natural on mobile without needing a hamburger menu.
35. **Why no email/password login?** Google OAuth removes password-reset flows, weak passwords, and credential storage risk—especially important for a student project.
36. **How do you handle accessibility and motion sensitivity?** All animations respect `prefers-reduced-motion`, modals trap keyboard focus and close on `Esc`, charts have `sr-only` summaries and arrow-key navigation, and status banners use `role="status"`.
37. **What was the hardest bug and how was it fixed?** Two stood out in git history: (1) completed tasks staying struck-through in Morning mode on the Today card (`MorningState` wasn't filtering `is_completed` like `DaytimeState`), fixed with a shared `filterIncompleteTodayTasks` selector + 5s Undo toast; and (2) blurry screenshots in the landing gallery, fixed by snapping CSS `translate3d` offsets to exact device pixels (`snapToDevicePixel`).

### Business & Future
38. **Why not a native mobile app (React Native / Flutter)?** A responsive Next.js web app works immediately on laptops and phones via one URL with zero App Store review delays, and already includes a web manifest (`src/app/manifest.ts`).
39. **How would you monetize this if it grew?** Keep core personal tracking free for students, and offer optional paid tiers for heavier AI usage (voice capture, smart daily planning) or shared group/hostel expense splitting.
40. **What would you do differently if starting over?** Set up shared Redis rate limiting and automated `jsdom` DOM tests from day one, and merge feature branches to `main` more frequently.

---

## M. 3-Minute Demo Script

1. **0:00–0:30 — Landing & Login:** Open `/` -> scroll briefly to show the interactive day switcher, crisp gallery, and 18-pill physics heap -> click **Continue with Google** (or switch to already-signed-in `/dashboard` tab).
2. **0:30–1:15 — Dashboard & Quick Capture (`⌘K`):** Point out **Life Score**, **Daily Streak**, and **Pocket Money** -> press `⌘K` and type `"chai 40 aur dbms assignment kal tak"` -> show the parsed preview chips and save.
3. **1:15–1:50 — Today Card & Focus Timer:** Click a collapsed task row in **Today** to expand **Start Focus (25m)** -> start a brief focus session -> exit -> tick a task checkbox to show the 250ms collapse and `"Task completed"` + `"Undo"` toast.
4. **1:50–2:30 — Expenses Hover-Trace Chart:** Open **Expenses** from the bottom dock -> hover/tap across the **Last 7 days** bars to show the spring trace line and rolling `₹` digits -> toggle List/Grid view.
5. **2:30–3:00 — Data Ownership (Settings):** Open **Settings** -> show **Export** (JSON/CSV/Obsidian) and **Import data** -> upload the sample snapshot (`backups/phase-0-snapshot/full-snapshot-2026-10-17T09-00-08-773Z.json`) to show the `dryRun` preview modal (and cancel or import).
   - **Avoid:** Empty-looking unseeded pages if starting on a fresh account (import the sample snapshot first!), and unfinished flagged-off features (`FEATURE_PLANNER` / `FEATURE_SMART_QUERY`).

### 5 Things That Could Go Wrong Live (and Fallbacks)
1. **Wi-Fi drops during Gemini `⌘K` demo:** Quick Capture queues offline or shows a clean error -> **Fallback:** add the expense/task via the standard `+ Add Expense` or `Add task` modal, which works without Gemini.
2. **Google OAuth popup blocked or slow:** **Fallback:** keep an authenticated session already open in a second browser tab before stepping up to present.
3. **Empty account makes charts look bare:** **Fallback:** before the demo, use Settings -> **Import data** with `backups/phase-0-snapshot/full-snapshot-2026-10-17T09-00-08-773Z.json` to populate realistic data in seconds.
4. **Gemini rate limit (`429`) from repeated testing:** **Fallback:** wait 60s (20 req/min limit) or use standard UI buttons.
5. **Small projector resolution clips content:** **Fallback:** zoom browser to `90%` and rely on the responsive bottom dock + collapsible Today rows.

---

## N. One-Page Cheat Sheet

- **Stack in one line:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 3 + Supabase (Postgres + Google OAuth + RLS) + Google Gemini (`@google/genai`) + Zustand + Zod + Motion + Vitest/Playwright on Vercel.
- **Architecture in 5 lines:**
  1. Browser renders Client Components (`'use client'`) and holds Focus Timer + UI state in Zustand.
  2. `src/middleware.ts` refreshes Supabase auth cookies and guards `(app)` routes.
  3. Server Components load initial user data directly on the server.
  4. Server Actions validate with Zod and write to Supabase using the session's `auth.uid()`.
  5. `/api/smart-input` authenticates, rate-limits (20/min), calls Gemini JSON schema, and returns preview intents.
- **10 Key True Numbers / Facts:**
  1. **12** public PostgreSQL tables, all protected by RLS (`auth.uid() = user_id`).
  2. **100-point Life Score:** Habits `35` + Focus `30` + Tasks `20` + Finance `15`.
  3. **Daily Streak:** Needs **2 of 3** (Focus session, Habit, Expense); Tasks don't count.
  4. **Streak Freezes:** Earned **1 per 7** consecutive days, max **2** held.
  5. **Focus minimum:** Early-ended sessions only count if `>= 600s` (10 min).
  6. **Smart Input rate limit:** **20 requests / 60 seconds** per user; **16s** Gemini timeout.
  7. **Import limits:** `<= 5 MB` file size, `<= 5,000` rows per table, add-only with rollback.
  8. **Test suite:** **88 passed / 1 skipped** (89 files); **528 passed / 8 skipped** (536 tests).
  9. **CTA pill heap:** **18** pills on desktop, **14** on tablet, **10** on phone.
  10. **Voice input (Wispr Flow):** **Not built** in the codebase.
- **10 Terms in One Line:**
  - **RLS (Row-Level Security):** Postgres rules ensuring users only access rows matching their `auth.uid()`.
  - **Server Component:** React component rendered only on the server, keeping DB queries off the client.
  - **Server Action:** `'use server'` async function called from UI to run authenticated mutations on the server.
  - **Optimistic Update:** Updating the screen immediately before the server responds, rolling back on error.
  - **Route Group:** Folder like `(app)` that shares a layout without appearing in the URL.
  - **Idempotency (`client_session_id`):** Using a unique UUID so retrying a save never creates duplicate rows.
  - **Structured Output:** Forcing Gemini to return JSON matching an exact schema instead of free text.
  - **Dry Run:** Running full import validation and duplicate checks without writing any rows to the database.
  - **CSP (Content-Security-Policy):** HTTP header telling the browser which scripts, images, and APIs are allowed.
  - **Natural Key:** Real-world fields (like task title + due date) used to detect duplicates regardless of UUID.
