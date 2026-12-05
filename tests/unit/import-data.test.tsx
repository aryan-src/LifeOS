import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';

const mockGetAuthenticatedUser = vi.fn();
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn().mockResolvedValue({}),
}));
vi.mock('@/lib/supabase/dev-auth', () => ({
  getAuthenticatedUser: (...args: unknown[]) => mockGetAuthenticatedUser(...args),
}));
vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

import {
  ImportEnvelopeSchema,
  ImportTaskSchema,
  ImportTransactionSchema,
  MAX_IMPORT_FILE_BYTES,
} from '@/lib/import/schema';
import { executeAccountImport, type ImportDbClient } from '@/lib/import/engine';
import { importAccountData } from '@/lib/actions/import';
import { DataImportCard } from '@/components/settings/data-import-card';

type Row = Record<string, unknown>;

function createInMemoryDb(options: { failOnTable?: string } = {}) {
  const store: Record<string, Row[]> = {
    projects: [],
    categories: [],
    habits: [],
    habit_logs: [],
    tasks: [],
    transactions: [],
    assignments: [],
    notes: [],
  };

  const client: ImportDbClient = {
    from: (table: string) => ({
      select: () => ({
        eq: async (_col: string, val: string) => ({
          data: (store[table] ?? []).filter((r) => r.user_id === val),
          error: null,
        }),
      }),
      insert: async (rows: Row[]) => {
        if (options.failOnTable === table) {
          return { error: { message: `Simulated failure on ${table}` } };
        }
        store[table].push(...rows.map((r) => ({ ...r })));
        return { error: null };
      },
      delete: () => ({
        in: (col: string, ids: string[]) => ({
          eq: async (userCol: string, userId: string) => {
            const idSet = new Set(ids);
            store[table] = (store[table] ?? []).filter(
              (r) => !(idSet.has(String(r[col])) && r[userCol] === userId)
            );
            return { error: null };
          },
        }),
      }),
    }),
  };

  return { store, client };
}

describe('Import Data Schemas, Engine, Security & UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates Zod schemas: valid, stripped extras, missing field, wrong type, too long, bad date', () => {
    const validTask = ImportTaskSchema.safeParse({
      id: 'old-task-1',
      title: 'Finish lab',
      is_completed: false,
      priority: 2,
      due_date: '2026-12-10',
      created_at: '2026-12-01T10:00:00.000Z',
      user_id: 'attacker-id',
      extraField: 'should-strip',
    });
    expect(validTask.success).toBe(true);
    if (validTask.success) {
      expect('user_id' in validTask.data).toBe(false);
      expect('extraField' in validTask.data).toBe(false);
    }

    expect(ImportTaskSchema.safeParse({ id: 't1' }).success).toBe(false);
    expect(
      ImportTransactionSchema.safeParse({
        id: 'tx1',
        date: '2026-12-01',
        amount: Infinity,
        type: 'expense',
        description: 'Coffee',
      }).success
    ).toBe(false);
    expect(
      ImportTaskSchema.safeParse({
        id: 't1',
        title: 'x'.repeat(301),
        is_completed: false,
        priority: 2,
        created_at: '2026-12-01T10:00:00.000Z',
      }).success
    ).toBe(false);
    expect(
      ImportTaskSchema.safeParse({
        id: 't1',
        title: 'Bad date',
        is_completed: false,
        priority: 2,
        created_at: 'not-a-date',
      }).success
    ).toBe(false);

    // Backward-compatible envelope without version defaults to 1
    const legacy = ImportEnvelopeSchema.safeParse({ tasks: [] });
    expect(legacy.success).toBe(true);
    if (legacy.success) {
      expect(legacy.data.version).toBe(1);
    }
    expect(ImportEnvelopeSchema.safeParse({ foo: 'bar' }).success).toBe(false);
  });

  it('round-trips a seeded export into an empty account, preserving relationships and deduplicating on second import', async () => {
    const { store, client } = createInMemoryDb();
    const payload = JSON.stringify({
      version: 1,
      exportedAt: '2026-12-05T10:00:00.000Z',
      projects: [
        {
          id: 'old-proj-1',
          title: 'College',
          slug: 'college',
          status: 'active',
          description: 'Semester',
          created_at: '2026-12-01T00:00:00.000Z',
          updated_at: '2026-12-01T00:00:00.000Z',
        },
      ],
      categories: [{ id: 'old-cat-1', name: 'Food', color: '#1F5D4A', type: 'expense' }],
      habits: [
        {
          id: 'old-hab-1',
          title: 'Hydrate',
          description: null,
          created_at: '2026-12-01T00:00:00.000Z',
        },
      ],
      habit_logs: [
        { id: 'old-hl-1', habit_id: 'old-hab-1', date: '2026-12-04', is_completed: true },
      ],
      tasks: [
        {
          id: 'old-task-1',
          title: 'Read DBMS',
          is_completed: false,
          priority: 2,
          due_date: '2026-12-06',
          created_at: '2026-12-01T00:00:00.000Z',
          user_id: 'other-user-id',
        },
      ],
      transactions: [
        {
          id: 'old-tx-1',
          date: '2026-12-04',
          amount: -40,
          type: 'expense',
          description: 'Chai',
          category: { name: 'Food' },
        },
      ],
      assignments: [
        {
          id: 'old-asg-1',
          title: 'Lab 4',
          subject: 'DBMS',
          due_date: '2026-12-08',
          status: 'not_started',
          marks_achieved: null,
          total_marks: 20,
          project: { title: 'College' },
        },
      ],
      notes: [
        {
          id: 'old-note-1',
          title: 'Lecture 1',
          content: '<script>alert(1)</script>',
          created_at: '2026-12-01T00:00:00.000Z',
          project: { id: 'old-proj-1', title: 'College', slug: 'college' },
        },
      ],
    });

    const first = await executeAccountImport(client, 'current-user-123', payload);
    expect(first.success).toBe(true);
    expect(first.data?.totalToAdd).toBe(8);
    expect(first.data?.totalDuplicates).toBe(0);

    // Every row belongs to current-user-123 and has a new generated id
    expect(store.tasks[0].user_id).toBe('current-user-123');
    expect(store.tasks[0].id).not.toBe('old-task-1');
    expect(store.projects[0].id).not.toBe('old-proj-1');
    expect(store.habit_logs[0].habit_id).toBe(store.habits[0].id);
    expect(store.notes[0].project_id).toBe(store.projects[0].id);
    expect(store.assignments[0].project_id).toBe(store.projects[0].id);
    expect(store.transactions[0].category_id).toBe(store.categories[0].id);
    // Script string is stored as plain text and rendered escaped by React
    expect(store.notes[0].content).toBe('<script>alert(1)</script>');
    expect(renderToString(<div>{String(store.notes[0].content)}</div>)).toContain(
      '&lt;script&gt;alert(1)&lt;/script&gt;'
    );

    // Second import of the same file adds 0 and skips 8 duplicates
    const second = await executeAccountImport(client, 'current-user-123', payload);
    expect(second.success).toBe(true);
    expect(second.data?.totalToAdd).toBe(0);
    expect(second.data?.totalDuplicates).toBe(8);
  });

  it('skips rows with missing parents, supports dryRun without writing, and rolls back on batch failure', async () => {
    const missingParentPayload = JSON.stringify({
      habits: [],
      habit_logs: [
        { id: 'hl-orphan', habit_id: 'nonexistent-habit', date: '2026-12-04', is_completed: true },
      ],
      notes: [
        {
          id: 'note-orphan',
          title: 'Orphan note',
          content: 'text',
          created_at: '2026-12-01T00:00:00.000Z',
          project: { id: 'nonexistent-proj' },
        },
      ],
      tasks: [
        { id: 'bad-task', title: '', is_completed: false, priority: 2, created_at: 'bad' },
      ],
    });

    const { store, client } = createInMemoryDb();
    const dryRes = await executeAccountImport(client, 'u1', missingParentPayload, {
      dryRun: true,
    });
    expect(dryRes.success).toBe(true);
    expect(dryRes.data?.totalMissingParent).toBe(2);
    expect(dryRes.data?.totalInvalid).toBe(1);
    expect(dryRes.data?.errors[0]).toMatchObject({ table: 'tasks', row: 1 });
    expect(store.habit_logs).toHaveLength(0);
    expect(store.notes).toHaveLength(0);

    // Failed batch rollback leaves nothing behind
    const { store: failStore, client: failClient } = createInMemoryDb({ failOnTable: 'tasks' });
    const failPayload = JSON.stringify({
      projects: [{ id: 'p1', title: 'Proj', slug: 'proj', status: 'active' }],
      tasks: [
        { id: 't1', title: 'Task 1', is_completed: false, priority: 2, created_at: '2026-12-01T00:00:00.000Z' },
      ],
    });
    const failRes = await executeAccountImport(failClient, 'u1', failPayload);
    expect(failRes.success).toBe(false);
    expect(failRes.error).toBe('Import failed. Nothing was changed.');
    expect(failStore.projects).toHaveLength(0);
    expect(failStore.tasks).toHaveLength(0);
  });

  it('rejects files over 5 MB, tables over 5,000 rows, and logged-out requests', async () => {
    const { client } = createInMemoryDb();

    const oversized = 'x'.repeat(MAX_IMPORT_FILE_BYTES + 10);
    const sizeRes = await executeAccountImport(client, 'u1', oversized);
    expect(sizeRes.success).toBe(false);

    const tooManyRows = JSON.stringify({
      tasks: Array.from({ length: 5001 }, (_, i) => ({
        id: `t-${i}`,
        title: `Task ${i}`,
        is_completed: false,
        priority: 2,
        created_at: '2026-12-01T00:00:00.000Z',
      })),
    });
    const rowsRes = await executeAccountImport(client, 'u1', tooManyRows);
    expect(rowsRes.success).toBe(false);

    mockGetAuthenticatedUser.mockResolvedValue({ user: null, isBypass: false });
    const authRes = await importAccountData(JSON.stringify({ tasks: [] }));
    expect(authRes.success).toBe(false);
    expect(authRes.error).toContain('signed in');
  });

  it('renders DataImportCard with accessible label, help text, Choose file button, and backup tip', () => {
    const html = renderToString(<DataImportCard />);
    expect(html).toContain('Import data');
    expect(html).toContain('Add data from a Stash export file. Existing data stays as it is.');
    expect(html).toContain('Stash JSON export file');
    expect(html).toContain('accept=".json,application/json"');
    expect(html).toContain('Choose file');
    expect(html).toContain('Tip: export your current data first, if you want a backup.');
  });
});
