import { beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';

const mocks = vi.hoisted(() => ({
  getAuthenticatedUser: vi.fn(),
  createClient: vi.fn(),
  supabaseFrom: vi.fn(),
  getCategories: vi.fn(),
  createCategory: vi.fn(),
  createTransaction: vi.fn(),
  deleteTransaction: vi.fn(),
  getTasks: vi.fn(),
  createTask: vi.fn(),
  deleteTask: vi.fn(),
  createAssignment: vi.fn(),
  updateAssignment: vi.fn(),
  deleteAssignment: vi.fn(),
  getHabits: vi.fn(),
  createHabit: vi.fn(),
  toggleHabitLog: vi.fn(),
  deleteHabit: vi.fn(),
  getProjectsWithMetrics: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
  deleteProject: vi.fn(),
  createNote: vi.fn(),
  deleteNote: vi.fn(),
  logFocusSession: vi.fn(),
  deleteFocusSession: vi.fn(),
  revalidatePath: vi.fn(),
  fetchSmartInputContext: vi.fn(),
  parseSmartInputWithGemini: vi.fn(),
}));

vi.mock('next/cache', () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: mocks.createClient,
}));

vi.mock('@/lib/supabase/dev-auth', () => ({
  DEV_BYPASS_MUTATION_ERROR:
    'Read-only preview mode: sign in with a real account to save or modify data.',
  getAuthenticatedUser: mocks.getAuthenticatedUser,
}));

vi.mock('@/lib/smart-input/server-context', () => ({
  fetchSmartInputContext: mocks.fetchSmartInputContext,
}));

vi.mock('@/lib/smart-input/gemini', () => {
  class MockSmartInputParseError extends Error {
    reason: string;
    status: number;
    model: string;
    rawText?: string;
    constructor(
      reason: string,
      options: { status: number; model: string; message: string; rawText?: string }
    ) {
      super(options.message);
      this.name = 'SmartInputParseError';
      this.reason = reason;
      this.status = options.status;
      this.model = options.model;
      this.rawText = options.rawText;
    }
  }
  class MockMissingGeminiKeyError extends MockSmartInputParseError {
    constructor(model = 'gemini-3.5-flash-lite') {
      super('no_key', {
        status: 503,
        model,
        message: 'GEMINI_API_KEY is not configured on the server.',
      });
      this.name = 'MissingGeminiKeyError';
    }
  }
  return {
    SmartInputParseError: MockSmartInputParseError,
    MissingGeminiKeyError: MockMissingGeminiKeyError,
    resolveSmartInputModel: () => 'gemini-3.5-flash-lite',
    parseSmartInputWithGemini: mocks.parseSmartInputWithGemini,
  };
});

vi.mock('@/lib/actions/finances', () => ({
  getCategories: mocks.getCategories,
  createCategory: mocks.createCategory,
  createTransaction: mocks.createTransaction,
  deleteTransaction: mocks.deleteTransaction,
}));

vi.mock('@/lib/actions/tasks', () => ({
  getTasks: mocks.getTasks,
  createTask: mocks.createTask,
  deleteTask: mocks.deleteTask,
}));

vi.mock('@/lib/actions/assignments', () => ({
  createAssignment: mocks.createAssignment,
  updateAssignment: mocks.updateAssignment,
  deleteAssignment: mocks.deleteAssignment,
}));

vi.mock('@/lib/actions/habits', () => ({
  getHabits: mocks.getHabits,
  createHabit: mocks.createHabit,
  toggleHabitLog: mocks.toggleHabitLog,
  deleteHabit: mocks.deleteHabit,
}));

vi.mock('@/lib/actions/projects', () => ({
  getProjectsWithMetrics: mocks.getProjectsWithMetrics,
  createProject: mocks.createProject,
  updateProject: mocks.updateProject,
  deleteProject: mocks.deleteProject,
}));

vi.mock('@/lib/actions/notes', () => ({
  createNote: mocks.createNote,
  deleteNote: mocks.deleteNote,
}));

vi.mock('@/lib/actions/focus-session', () => ({
  logFocusSession: mocks.logFocusSession,
  deleteFocusSession: mocks.deleteFocusSession,
}));

import {
  SMART_INPUT_MAX_LENGTH,
  normalizeTimeString,
  sanitizeParsedIntents,
  smartInputRequestSchema,
} from '@/lib/smart-input/schema';
import {
  checkSmartInputRateLimit,
  resetSmartInputRateLimitForTests,
} from '@/lib/smart-input/rate-limit';
import {
  commitSmartIntents,
  undoSmartIntents,
} from '@/lib/actions/smart-input';
import {
  SMART_INPUT_HINT,
  type SmartInputClientContext,
  type SmartIntent,
} from '@/lib/smart-input/types';
import { POST as smartInputPost } from '@/app/api/smart-input/route';
import {
  MissingGeminiKeyError,
  SmartInputParseError,
} from '@/lib/smart-input/gemini';
import { SmartInputRow } from '@/components/navigation/smart-input-row';
import { WorkspaceHeader } from '@/components/navigation/workspace-header';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const CAT_GROCERY_ID = '22222222-2222-4222-8222-222222222222';
const CAT_NEW_ID = '33333333-3333-4333-8333-333333333333';
const HABIT_GYM_ID = '44444444-4444-4444-8444-444444444444';
const PROJECT_FOLIO_ID = '55555555-5555-4555-8555-555555555555';
const ASSIGN_DBMS_ID = '66666666-6666-4666-8666-666666666666';

const SAMPLE_CONTEXT: SmartInputClientContext = {
  todayDate: '2026-12-04',
  categories: [{ id: CAT_GROCERY_ID, name: 'Groceries', extra: 'expense' }],
  habits: [{ id: HABIT_GYM_ID, name: 'Gym', extra: 'daily' }],
  projects: [{ id: PROJECT_FOLIO_ID, name: 'Portfolio' }],
  assignments: [
    { id: ASSIGN_DBMS_ID, name: 'ER Diagram Lab', extra: 'DBMS · due 2026-12-06' },
  ],
  tasks: [],
};

function makeSupabaseMock(overrides?: {
  assignmentRow?: Record<string, unknown> | null;
  habitLogRow?: Record<string, unknown> | null;
  projectRow?: Record<string, unknown> | null;
  txCount?: number;
}) {
  const deleteEqUser = vi.fn().mockResolvedValue({ error: null });
  const deleteEqId = vi.fn(() => ({ eq: deleteEqUser }));

  mocks.supabaseFrom.mockImplementation((table: string) => {
    if (table === 'assignments') {
      return {
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: overrides?.assignmentRow ?? null,
                error: null,
              }),
            }),
          }),
        }),
      };
    }
    if (table === 'habit_logs') {
      return {
        select: () => ({
          eq: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: vi.fn().mockResolvedValue({
                  data: overrides?.habitLogRow ?? null,
                  error: null,
                }),
              }),
            }),
          }),
        }),
      };
    }
    if (table === 'projects') {
      return {
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: overrides?.projectRow ?? null,
                error: null,
              }),
            }),
          }),
        }),
      };
    }
    if (table === 'transactions') {
      return {
        select: () => ({
          eq: () => ({
            eq: vi.fn().mockResolvedValue({
              count: overrides?.txCount ?? 0,
              error: null,
            }),
          }),
        }),
      };
    }
    if (table === 'categories') {
      return {
        delete: () => ({ eq: deleteEqId }),
      };
    }
    return {};
  });

  mocks.createClient.mockResolvedValue({
    from: mocks.supabaseFrom,
  });
}

describe('Universal Smart Input', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetSmartInputRateLimitForTests();
    mocks.getAuthenticatedUser.mockResolvedValue({
      user: { id: USER_ID, email: 'aryan@example.com' },
      isBypass: false,
    });
    makeSupabaseMock();
    mocks.getCategories.mockResolvedValue([
      { id: CAT_GROCERY_ID, name: 'Groceries', type: 'expense' },
    ]);
    mocks.getHabits.mockResolvedValue({
      habits: [{ id: HABIT_GYM_ID, title: 'Gym' }],
    });
    mocks.getProjectsWithMetrics.mockResolvedValue([
      { id: PROJECT_FOLIO_ID, title: 'Portfolio', description: 'Old desc' },
    ]);
    mocks.getTasks.mockResolvedValue([]);
    mocks.fetchSmartInputContext.mockResolvedValue({
      ...SAMPLE_CONTEXT,
      userId: USER_ID,
      nowTime: '14:15',
    });
  });

  describe('Schema, Rate Limiting & Intent Sanitizer', () => {
    it('enforces the 300-character input cap and non-empty check', () => {
      expect(SMART_INPUT_MAX_LENGTH).toBe(300);
      expect(smartInputRequestSchema.safeParse({ input: '' }).success).toBe(false);
      expect(smartInputRequestSchema.safeParse({ input: '   ' }).success).toBe(false);
      expect(
        smartInputRequestSchema.safeParse({ input: 'a'.repeat(301) }).success
      ).toBe(false);
      expect(
        smartInputRequestSchema.safeParse({ input: 'a'.repeat(300) }).success
      ).toBe(true);
    });

    it('enforces 20 requests/min per-user sliding window rate limit', () => {
      const start = 1_700_000_000_000;
      for (let i = 0; i < 20; i++) {
        const res = checkSmartInputRateLimit('user-a', start + i * 100);
        expect(res.allowed).toBe(true);
      }

      const blocked = checkSmartInputRateLimit('user-a', start + 2_500);
      expect(blocked.allowed).toBe(false);
      expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);

      // Different user bucket remains unaffected
      expect(checkSmartInputRateLimit('user-b', start + 2_500).allowed).toBe(true);

      // Window expiry restores quota
      expect(checkSmartInputRateLimit('user-a', start + 61_000).allowed).toBe(true);
    });

    it('sanitizes all Hinglish/English intent types, verifies owned matchedIds, and strips invalid values', () => {
      const sanitized = sanitizeParsedIntents(
        {
          intents: [
            {
              type: 'expense',
              confidence: 0.94,
              fields: { amount: 20, category: 'Groceries', note: 'chai' },
              missing: [],
            },
            {
              type: 'task',
              confidence: 0.9,
              fields: { title: 'call mom', date: '2026-12-04', time: '6:05' },
              missing: [],
            },
            {
              type: 'assignment',
              confidence: 0.88,
              fields: { title: 'DBMS assignment', course: 'DBMS', dueDate: '2026-12-05' },
              missing: [],
              matchedId: '99999999-9999-4999-8999-999999999999', // forged foreign ID!
            },
            {
              type: 'habit_checkin',
              confidence: 0.96,
              fields: { habit: 'Gym' },
              missing: [],
              matchedId: HABIT_GYM_ID, // valid user habit ID
            },
            {
              type: 'focus_log',
              confidence: 0.92,
              fields: { minutes: 120, label: 'wireframes' },
              missing: [],
            },
            {
              type: 'project',
              confidence: 0.72,
              fields: { name: 'Side Hustle' },
              missing: [],
            },
            {
              type: 'idea',
              confidence: 0.89,
              fields: { text: 'voice mode for notes' },
              missing: [],
            },
            {
              type: 'navigate',
              confidence: 0.95,
              fields: { target: 'finances' },
              missing: [],
            },
          ],
        },
        SAMPLE_CONTEXT,
        'multi'
      );

      expect(sanitized).toHaveLength(8);
      expect(sanitized[0]).toMatchObject({
        type: 'expense',
        matchedId: CAT_GROCERY_ID,
        fields: { amount: 20, categoryId: CAT_GROCERY_ID, date: '2026-12-04' },
        missing: [],
      });
      expect(sanitized[1].fields.time).toBe('06:05');
      // Forged matchedId stripped, required fields preserved
      expect(sanitized[2].matchedId).toBeNull();
      expect(sanitized[3].matchedId).toBe(HABIT_GYM_ID);
      expect(sanitized[4].fields).toMatchObject({
        minutes: 120,
        label: 'wireframes',
        date: '2026-12-04',
      });
      expect(sanitized[7].fields.target).toBe('expenses');
    });

    it('flags missing amount, invalid calendar dates, and unknown navigate routes cleanly', () => {
      const sanitized = sanitizeParsedIntents(
        {
          intents: [
            {
              type: 'expense',
              confidence: 0.75,
              fields: { amount: -10, category: 'Groceries' },
              missing: [],
            },
            {
              type: 'assignment',
              confidence: 0.8,
              fields: { title: 'OS Lab', dueDate: '2026-02-30' },
              missing: [],
            },
            {
              type: 'navigate',
              confidence: 0.7,
              fields: { target: 'nonexistent-secret-admin' },
              missing: [],
            },
          ],
        },
        SAMPLE_CONTEXT,
        'kharch on food'
      );

      expect(sanitized[0].fields.amount).toBeNull();
      expect(sanitized[0].missing).toContain('amount');
      expect(sanitized[1].fields.dueDate).toBeNull();
      expect(sanitized[1].missing).toContain('dueDate');
      expect(sanitized[2].type).toBe('unknown');
      expect(normalizeTimeString('25:99')).toBeNull();
    });
  });

  describe('commitSmartIntents & undoSmartIntents Server Actions', () => {
    it('commits multi-intent expense (creating missing category), task with time, focus_log (120m manual), project & idea, and undoes all cleanly', async () => {
      mocks.createCategory.mockResolvedValue({
        success: true,
        data: { id: CAT_NEW_ID, name: 'Snacks', type: 'expense' },
      });
      mocks.createTransaction.mockResolvedValue({
        success: true,
        data: { id: 'tx-1' },
      });
      mocks.createTask.mockResolvedValue({
        success: true,
        data: { id: 'task-1' },
      });
      mocks.logFocusSession.mockResolvedValue({ success: true });
      mocks.createProject.mockResolvedValue({
        success: true,
        data: { id: 'proj-new-1' },
      });
      mocks.createNote.mockResolvedValue({
        success: true,
        data: { id: 'note-1' },
      });

      const intents: SmartIntent[] = [
        {
          id: 'i1',
          type: 'expense',
          confidence: 0.93,
          fields: { amount: 20, category: 'Snacks', note: 'chai', date: '2026-12-04' },
          missing: [],
        },
        {
          id: 'i2',
          type: 'task',
          confidence: 0.9,
          fields: { title: 'Call mom', date: '2026-12-04', time: '18:00' },
          missing: [],
        },
        {
          id: 'i3',
          type: 'focus_log',
          confidence: 0.92,
          fields: { minutes: 120, label: 'wireframes', date: '2026-12-04' },
          missing: [],
        },
        {
          id: 'i4',
          type: 'project',
          confidence: 0.88,
          fields: { name: 'Indie App' },
          missing: [],
        },
        {
          id: 'i5',
          type: 'idea',
          confidence: 0.91,
          fields: { text: 'voice mode for notes' },
          missing: [],
        },
      ];

      const commitRes = await commitSmartIntents(intents);
      expect(commitRes.success).toBe(true);
      expect(commitRes.savedCount).toBe(5);
      expect(commitRes.affectedModules).toEqual(
        expect.arrayContaining(['expense', 'task', 'focus_log', 'project', 'idea'])
      );

      expect(mocks.createCategory).toHaveBeenCalledWith('Snacks', 'expense');
      expect(mocks.createTransaction).toHaveBeenCalledWith(null, expect.any(FormData));
      const taskFd = mocks.createTask.mock.calls[0][1] as FormData;
      expect(taskFd.get('title')).toBe('Call mom');
      expect(taskFd.get('dueDate')).toBe('2026-12-04');
      expect(taskFd.get('description')).toBe('Scheduled time: 18:00');

      expect(mocks.logFocusSession).toHaveBeenCalledWith(
        expect.objectContaining({
          durationSeconds: 7200,
          mode: 'deep-work',
          isManualLog: true,
        })
      );

      // Now undo everything
      mocks.deleteTransaction.mockResolvedValue({ success: true });
      mocks.deleteTask.mockResolvedValue({ success: true });
      mocks.deleteFocusSession.mockResolvedValue({ success: true });
      mocks.deleteProject.mockResolvedValue({ success: true });
      mocks.deleteNote.mockResolvedValue({ success: true });

      const undoRes = await undoSmartIntents(commitRes.undoTokens);
      expect(undoRes.success).toBe(true);
      expect(undoRes.data?.undoneCount).toBe(5);
      expect(mocks.deleteTransaction).toHaveBeenCalledWith('tx-1');
      expect(mocks.deleteTask).toHaveBeenCalledWith('task-1');
      expect(mocks.deleteFocusSession).toHaveBeenCalledTimes(1);
      expect(mocks.deleteProject).toHaveBeenCalledWith('proj-new-1');
      expect(mocks.deleteNote).toHaveBeenCalledWith('note-1');
    });

    it('updates owned matched assignment and toggles habit check-in idempotently, then restores previous assignment data on undo', async () => {
      makeSupabaseMock({
        assignmentRow: {
          id: ASSIGN_DBMS_ID,
          title: 'ER Diagram Lab',
          subject: 'DBMS',
          due_date: '2026-12-06',
          status: 'not_started',
        },
        habitLogRow: null,
      });
      mocks.updateAssignment.mockResolvedValue({ success: true });
      mocks.toggleHabitLog.mockResolvedValue({ success: true });

      const commitRes = await commitSmartIntents([
        {
          id: 'a1',
          type: 'assignment',
          confidence: 0.9,
          matchedId: ASSIGN_DBMS_ID,
          fields: { title: 'ER Diagram Lab', course: 'DBMS', dueDate: '2026-12-05' },
          missing: [],
        },
        {
          id: 'h1',
          type: 'habit_checkin',
          confidence: 0.95,
          matchedId: HABIT_GYM_ID,
          fields: { habit: 'Gym', date: '2026-12-04' },
          missing: [],
        },
      ]);

      expect(commitRes.success).toBe(true);
      expect(mocks.updateAssignment).toHaveBeenCalledWith(ASSIGN_DBMS_ID, {
        title: 'ER Diagram Lab',
        subject: 'DBMS',
        due_date: '2026-12-05',
      });
      expect(mocks.toggleHabitLog).toHaveBeenCalledWith(HABIT_GYM_ID, '2026-12-04');

      const undoRes = await undoSmartIntents(commitRes.undoTokens);
      expect(undoRes.success).toBe(true);
      expect(mocks.updateAssignment).toHaveBeenLastCalledWith(ASSIGN_DBMS_ID, {
        title: 'ER Diagram Lab',
        subject: 'DBMS',
        due_date: '2026-12-06',
      });
      expect(mocks.toggleHabitLog).toHaveBeenCalledTimes(2);
    });

    it('rejects negative amounts, invalid calendar dates, and foreign category/matched IDs server-side', async () => {
      const badAmount = await commitSmartIntents([
        {
          id: 'bad1',
          type: 'expense',
          confidence: 0.9,
          fields: { amount: 0, category: 'Groceries', date: '2026-12-04' },
          missing: [],
        },
      ]);
      expect(badAmount.success).toBe(false);
      expect(mocks.createTransaction).not.toHaveBeenCalled();

      const badCat = await commitSmartIntents([
        {
          id: 'bad2',
          type: 'expense',
          confidence: 0.9,
          fields: {
            amount: 50,
            category: 'Hacked',
            categoryId: '99999999-9999-4999-8999-999999999999',
            date: '2026-12-04',
          },
          missing: [],
        },
      ]);
      expect(badCat.success).toBe(false);
      expect(badCat.error).toContain('category');

      const badDate = await commitSmartIntents([
        {
          id: 'bad3',
          type: 'task',
          confidence: 0.9,
          fields: { title: 'Test', date: '2026-02-31' },
          missing: [],
        },
      ]);
      expect(badDate.success).toBe(false);
    });
  });

  describe('Header & Smart Input Preview UI', () => {
    it('replaces header search bar cleanly with SmartInputBar trigger and omits legacy Search workspace copy', () => {
      const html = renderToString(<WorkspaceHeader displayName="Aryan" />).replace(
        /<!--.*?-->/g,
        ''
      );

      expect(html).toContain('data-purpose="smart-input-container"');
      expect(html).toContain('data-purpose="smart-input-mobile-trigger"');
      expect(html).toContain('⌘K');
      expect(html).not.toContain('Search workspace or commands');
      expect(html).not.toContain('Quick Capture');
    });

    it('renders "Check this" badge when confidence < 0.8 and renders missing inline input automatically', () => {
      const html = renderToString(
        <SmartInputRow
          intent={{
            id: 'low-1',
            type: 'expense',
            confidence: 0.64,
            fields: { amount: null, category: 'Groceries', note: 'chai', date: '2026-12-04' },
            missing: ['amount'],
          }}
          context={SAMPLE_CONTEXT}
          rawInput="kharch chai"
          onUpdate={vi.fn()}
          onRemove={vi.fn()}
          onSaveUnknownAs={vi.fn()}
        />
      ).replace(/<!--.*?-->/g, '');

      expect(html).toContain('Check this');
      expect(html).toContain('aria-label="Expense amount in INR"');
      expect(html).toContain('Groceries');
    });

    it('renders fallback actions for unclear ("unknown") input with Save as task/idea/note buttons', () => {
      const html = renderToString(
        <SmartInputRow
          intent={{
            id: 'unk-1',
            type: 'unknown',
            confidence: 0,
            fields: { text: 'kal sham ko dekhte hain' },
            missing: [],
          }}
          context={SAMPLE_CONTEXT}
          rawInput="kal sham ko dekhte hain"
          onUpdate={vi.fn()}
          onRemove={vi.fn()}
          onSaveUnknownAs={vi.fn()}
        />
      ).replace(/<!--.*?-->/g, '');

      expect(html).toContain('data-testid="smart-input-unknown-row"');
      expect(html).toContain("Couldn&#x27;t tell what this is");
      expect(html).toContain('Save as task');
      expect(html).toContain('Save as idea');
      expect(html).toContain('Save as note');
      expect(SMART_INPUT_HINT).toBe(
        'Try: 500 ki sabji li · DBMS assignment kal tak · gym kiya aaj'
      );
    });
  });

  describe('POST /api/smart-input Route Handler', () => {
    it('returns typed reason for every failure, enforces limits, supports dev ?debug=1, and returns parsed intents on success', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const originalNodeEnv = process.env.NODE_ENV;

      try {
        // 1. Unauthenticated / dev-bypass -> 401 + reason: 'unauthorized'
        mocks.getAuthenticatedUser.mockResolvedValueOnce({ user: null, isBypass: false });
        const unauthRes = await smartInputPost(
          new Request('http://localhost/api/smart-input', {
            method: 'POST',
            body: JSON.stringify({ input: 'chai 20' }),
          })
        );
        expect(unauthRes.status).toBe(401);
        expect(await unauthRes.json()).toMatchObject({ reason: 'unauthorized' });

        // 2. Over 300 chars -> 400 + reason: 'schema_invalid'
        const tooLongRes = await smartInputPost(
          new Request('http://localhost/api/smart-input', {
            method: 'POST',
            body: JSON.stringify({ input: 'x'.repeat(301) }),
          })
        );
        expect(tooLongRes.status).toBe(400);
        expect(await tooLongRes.json()).toMatchObject({ reason: 'schema_invalid' });

        // 3. Context failure -> 500 + reason: 'context_error'
        mocks.fetchSmartInputContext.mockRejectedValueOnce(new Error('DB connection lost'));
        const ctxErrRes = await smartInputPost(
          new Request('http://localhost/api/smart-input', {
            method: 'POST',
            body: JSON.stringify({ input: '500 ki sabji li' }),
          })
        );
        expect(ctxErrRes.status).toBe(500);
        expect(await ctxErrRes.json()).toMatchObject({ reason: 'context_error' });

        // 4. Missing key -> 503 + reason: 'no_key'
        mocks.parseSmartInputWithGemini.mockRejectedValueOnce(new MissingGeminiKeyError());
        const missingKeyRes = await smartInputPost(
          new Request('http://localhost/api/smart-input', {
            method: 'POST',
            body: JSON.stringify({ input: '500 ki sabji li' }),
          })
        );
        expect(missingKeyRes.status).toBe(503);
        expect(await missingKeyRes.json()).toMatchObject({ reason: 'no_key' });

        // 5. Upstream model failure (e.g. 404/503) -> never swallowed into unknown
        mocks.parseSmartInputWithGemini.mockRejectedValueOnce(
          new SmartInputParseError('model_error', {
            status: 404,
            model: 'gemini-2.5-flash',
            message: 'Model unavailable',
          })
        );
        const modelErrRes = await smartInputPost(
          new Request('http://localhost/api/smart-input', {
            method: 'POST',
            body: JSON.stringify({ input: '500 ki sabji li' }),
          })
        );
        expect(modelErrRes.status).toBe(404);
        const modelErrJson = await modelErrRes.json();
        expect(modelErrJson.reason).toBe('model_error');
        expect(modelErrJson.intents).toBeUndefined();

        // 6. Timeout -> 504 + reason: 'timeout'
        mocks.parseSmartInputWithGemini.mockRejectedValueOnce(
          new SmartInputParseError('timeout', {
            status: 504,
            model: 'gemini-3.5-flash-lite',
            message: 'Timed out',
          })
        );
        const timeoutRes = await smartInputPost(
          new Request('http://localhost/api/smart-input', {
            method: 'POST',
            body: JSON.stringify({ input: '500 ki sabji li' }),
          })
        );
        expect(timeoutRes.status).toBe(504);
        expect(await timeoutRes.json()).toMatchObject({ reason: 'timeout' });

        // 7. Development ?debug=1 exposes rawText & model; production omits debug
        (process.env as Record<string, string | undefined>).NODE_ENV = 'development';
        mocks.parseSmartInputWithGemini.mockResolvedValueOnce({
          intents: [
            {
              id: 'intent-0',
              type: 'expense',
              confidence: 0.96,
              fields: {
                amount: 500,
                category: 'Groceries',
                categoryId: CAT_GROCERY_ID,
                note: 'sabji',
                date: '2026-12-04',
              },
              missing: [],
              matchedId: CAT_GROCERY_ID,
            },
          ],
          model: 'gemini-3.5-flash-lite',
          rawText: '{"intents":[{"type":"expense"}]}',
        });
        const devOkRes = await smartInputPost(
          new Request('http://localhost/api/smart-input?debug=1', {
            method: 'POST',
            body: JSON.stringify({ input: '500 ki sabji li' }),
          })
        );
        expect(devOkRes.status).toBe(200);
        const devOkJson = await devOkRes.json();
        expect(devOkJson.todayDate).toBe('2026-12-04');
        expect(devOkJson.intents[0].fields.amount).toBe(500);
        expect(devOkJson.debug).toEqual({
          model: 'gemini-3.5-flash-lite',
          rawText: '{"intents":[{"type":"expense"}]}',
        });

        (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
        mocks.parseSmartInputWithGemini.mockResolvedValueOnce({
          intents: devOkJson.intents,
          model: 'gemini-3.5-flash-lite',
          rawText: '{"intents":[{"type":"expense"}]}',
        });
        const prodOkRes = await smartInputPost(
          new Request('http://localhost/api/smart-input?debug=1', {
            method: 'POST',
            body: JSON.stringify({ input: '500 ki sabji li' }),
          })
        );
        const prodOkJson = await prodOkRes.json();
        expect(prodOkJson.debug).toBeUndefined();

        // 8. Rate limit exceeded -> 429 + reason: 'rate_limited'
        mocks.parseSmartInputWithGemini.mockResolvedValue({
          intents: [],
          model: 'gemini-3.5-flash-lite',
          rawText: '{}',
        });
        let hit429Status = 0;
        let hit429Reason: string | undefined;
        let retryAfter: string | null = null;
        for (let i = 0; i < 25; i++) {
          const r = await smartInputPost(
            new Request('http://localhost/api/smart-input', {
              method: 'POST',
              body: JSON.stringify({ input: 'chai 20' }),
            })
          );
          if (r.status === 429) {
            hit429Status = r.status;
            const body = await r.json();
            hit429Reason = body.reason;
            retryAfter = r.headers.get('Retry-After');
            break;
          }
        }
        expect(hit429Status).toBe(429);
        expect(hit429Reason).toBe('rate_limited');
        expect(Number(retryAfter)).toBeGreaterThanOrEqual(1);
        expect(errorSpy).toHaveBeenCalled();
      } finally {
        (process.env as Record<string, string | undefined>).NODE_ENV = originalNodeEnv;
        errorSpy.mockRestore();
      }
    });
  });
});
