import {
  ENTITY_ROW_SCHEMAS,
  IMPORT_ENTITY_KEYS,
  ImportEnvelopeSchema,
  MAX_IMPORT_FILE_BYTES,
  MAX_ROWS_PER_TABLE,
  type ImportAssignment,
  type ImportCategory,
  type ImportEntityKey,
  type ImportHabit,
  type ImportHabitLog,
  type ImportNote,
  type ImportProject,
  type ImportTask,
  type ImportTransaction,
} from './schema';
import type { ActionResponse } from '@/types/action.types';

export interface ImportTableSummary {
  table: ImportEntityKey;
  label: string;
  toAdd: number;
  duplicates: number;
  invalid: number;
  missingParent: number;
}

export interface ImportValidationError {
  table: ImportEntityKey;
  row: number;
  field: string;
  message: string;
}

export interface ImportResultData {
  dryRun: boolean;
  totalToAdd: number;
  totalDuplicates: number;
  totalInvalid: number;
  totalMissingParent: number;
  tables: ImportTableSummary[];
  errors: ImportValidationError[];
}

const TABLE_LABELS: Record<ImportEntityKey, string> = {
  projects: 'Projects',
  categories: 'Categories',
  habits: 'Habits',
  habit_logs: 'Habit check-ins',
  tasks: 'Tasks',
  transactions: 'Expenses',
  assignments: 'Assignments',
  notes: 'Notes',
};

const INSERT_CHUNK_SIZE = 500;
const MAX_REPORTED_ERRORS = 5;

// Minimal structural type compatible with SupabaseClient for easy unit testing.
export interface ImportDbClient {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (col: string, val: string) => Promise<{ data: Record<string, unknown>[] | null; error: { message: string } | null }>;
    };
    insert: (rows: Record<string, unknown>[]) => Promise<{ error: { message: string } | null }>;
    delete: () => {
      in: (col: string, ids: string[]) => {
        eq: (col: string, val: string) => Promise<{ error: { message: string } | null }>;
      };
    };
  };
}

function norm(val: string): string {
  return val.trim().toLowerCase();
}

function dateDay(val: string | null | undefined): string {
  return val ? val.slice(0, 10) : '';
}

function addValidationError(
  errors: ImportValidationError[],
  table: ImportEntityKey,
  row: number,
  field: string,
  message: string
) {
  if (errors.length < MAX_REPORTED_ERRORS) {
    errors.push({ table, row, field, message });
  }
}

export async function executeAccountImport(
  supabase: ImportDbClient,
  userId: string,
  rawJson: string,
  options: { dryRun?: boolean } = {}
): Promise<ActionResponse<ImportResultData>> {
  const dryRun = Boolean(options.dryRun);

  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    return { success: false, error: 'Unreadable file. Please choose a valid JSON export.' };
  }

  const byteSize =
    typeof Buffer !== 'undefined'
      ? Buffer.byteLength(rawJson, 'utf8')
      : new TextEncoder().encode(rawJson).byteLength;

  if (byteSize > MAX_IMPORT_FILE_BYTES) {
    return { success: false, error: 'File exceeds the 5 MB size limit.' };
  }

  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(rawJson);
  } catch {
    return { success: false, error: 'Unreadable file. Could not parse JSON.' };
  }

  if (parsedUnknown && typeof parsedUnknown === 'object' && !Array.isArray(parsedUnknown)) {
    const rawObj = parsedUnknown as Record<string, unknown>;
    for (const key of IMPORT_ENTITY_KEYS) {
      const val = rawObj[key];
      if (Array.isArray(val) && val.length > MAX_ROWS_PER_TABLE) {
        return {
          success: false,
          error: `Table "${TABLE_LABELS[key]}" exceeds the maximum of ${MAX_ROWS_PER_TABLE.toLocaleString()} rows.`,
        };
      }
    }
  }

  const envelopeRes = ImportEnvelopeSchema.safeParse(parsedUnknown);
  if (!envelopeRes.success) {
    return {
      success: false,
      error: 'This file is not a valid Stash export.',
    };
  }

  const envelope = envelopeRes.data;
  const errors: ImportValidationError[] = [];

  const parsedRows = {
    projects: [] as ImportProject[],
    categories: [] as ImportCategory[],
    habits: [] as ImportHabit[],
    habit_logs: [] as ImportHabitLog[],
    tasks: [] as ImportTask[],
    transactions: [] as ImportTransaction[],
    assignments: [] as ImportAssignment[],
    notes: [] as ImportNote[],
  };

  const invalidCounts: Record<ImportEntityKey, number> = {
    projects: 0,
    categories: 0,
    habits: 0,
    habit_logs: 0,
    tasks: 0,
    transactions: 0,
    assignments: 0,
    notes: 0,
  };

  for (const key of IMPORT_ENTITY_KEYS) {
    const rawList = envelope[key] ?? [];
    const schema = ENTITY_ROW_SCHEMAS[key];
    for (let i = 0; i < rawList.length; i++) {
      const res = schema.safeParse(rawList[i]);
      if (res.success) {
        (parsedRows[key] as unknown[]).push(res.data);
      } else {
        invalidCounts[key]++;
        const issue = res.error.issues[0];
        addValidationError(
          errors,
          key,
          i + 1,
          issue?.path?.length ? issue.path.join('.') : 'row',
          issue?.message ?? 'Invalid value'
        );
      }
    }
  }

  // Fetch existing user records for natural-key deduplication and parent mapping.
  const [
    existingProjectsRes,
    existingCategoriesRes,
    existingHabitsRes,
    existingHabitLogsRes,
    existingTasksRes,
    existingTransactionsRes,
    existingAssignmentsRes,
    existingNotesRes,
  ] = await Promise.all([
    supabase.from('projects').select('id, slug, title').eq('user_id', userId),
    supabase.from('categories').select('id, name, type').eq('user_id', userId),
    supabase.from('habits').select('id, title').eq('user_id', userId),
    supabase.from('habit_logs').select('habit_id, date').eq('user_id', userId),
    supabase.from('tasks').select('title, due_date').eq('user_id', userId),
    supabase.from('transactions').select('amount, date, description').eq('user_id', userId),
    supabase.from('assignments').select('title, subject, due_date').eq('user_id', userId),
    supabase.from('notes').select('title, created_at').eq('user_id', userId),
  ]);

  const queryErrors = [
    existingProjectsRes.error,
    existingCategoriesRes.error,
    existingHabitsRes.error,
    existingHabitLogsRes.error,
    existingTasksRes.error,
    existingTransactionsRes.error,
    existingAssignmentsRes.error,
    existingNotesRes.error,
  ].filter(Boolean);

  if (queryErrors.length > 0) {
    return { success: false, error: 'Import failed. Nothing was changed.' };
  }

  const projectSlugMap = new Map<string, string>();
  const projectTitleMap = new Map<string, string>();
  for (const row of existingProjectsRes.data ?? []) {
    const id = String(row.id);
    if (typeof row.slug === 'string') projectSlugMap.set(norm(row.slug), id);
    if (typeof row.title === 'string') projectTitleMap.set(norm(row.title), id);
  }

  const categoryKeyMap = new Map<string, string>();
  const categoryNameMap = new Map<string, string>();
  for (const row of existingCategoriesRes.data ?? []) {
    const id = String(row.id);
    const name = norm(String(row.name ?? ''));
    const type = norm(String(row.type ?? ''));
    if (name) {
      categoryKeyMap.set(`${name}::${type}`, id);
      if (!categoryNameMap.has(name)) categoryNameMap.set(name, id);
    }
  }

  const habitTitleMap = new Map<string, string>();
  for (const row of existingHabitsRes.data ?? []) {
    const id = String(row.id);
    const title = norm(String(row.title ?? ''));
    if (title) habitTitleMap.set(title, id);
  }

  const habitLogKeys = new Set<string>();
  for (const row of existingHabitLogsRes.data ?? []) {
    habitLogKeys.add(`${String(row.habit_id)}::${dateDay(String(row.date ?? ''))}`);
  }

  const taskKeys = new Set<string>();
  for (const row of existingTasksRes.data ?? []) {
    taskKeys.add(
      `${norm(String(row.title ?? ''))}::${dateDay(row.due_date as string | null)}`
    );
  }

  const transactionKeys = new Set<string>();
  for (const row of existingTransactionsRes.data ?? []) {
    transactionKeys.add(
      `${Number(row.amount ?? 0).toFixed(2)}::${dateDay(String(row.date ?? ''))}::${norm(String(row.description ?? ''))}`
    );
  }

  const assignmentKeys = new Set<string>();
  for (const row of existingAssignmentsRes.data ?? []) {
    assignmentKeys.add(
      `${norm(String(row.title ?? ''))}::${norm(String(row.subject ?? ''))}::${dateDay(row.due_date as string | null)}`
    );
  }

  const noteKeys = new Set<string>();
  for (const row of existingNotesRes.data ?? []) {
    noteKeys.add(
      `${norm(String(row.title ?? ''))}::${dateDay(String(row.created_at ?? ''))}`
    );
  }

  const projectIdMap = new Map<string, string>();
  const habitIdMap = new Map<string, string>();

  const toInsert: Record<ImportEntityKey, Record<string, unknown>[]> = {
    projects: [],
    categories: [],
    habits: [],
    habit_logs: [],
    tasks: [],
    transactions: [],
    assignments: [],
    notes: [],
  };

  const duplicateCounts: Record<ImportEntityKey, number> = {
    projects: 0,
    categories: 0,
    habits: 0,
    habit_logs: 0,
    tasks: 0,
    transactions: 0,
    assignments: 0,
    notes: 0,
  };

  const missingParentCounts: Record<ImportEntityKey, number> = {
    projects: 0,
    categories: 0,
    habits: 0,
    habit_logs: 0,
    tasks: 0,
    transactions: 0,
    assignments: 0,
    notes: 0,
  };

  // 1. Projects
  for (const p of parsedRows.projects) {
    const slugKey = norm(p.slug);
    const titleKey = norm(p.title);
    const existingId = projectSlugMap.get(slugKey) ?? projectTitleMap.get(titleKey);
    if (existingId) {
      duplicateCounts.projects++;
      projectIdMap.set(p.id, existingId);
      continue;
    }
    const newId = crypto.randomUUID();
    projectIdMap.set(p.id, newId);
    projectSlugMap.set(slugKey, newId);
    projectTitleMap.set(titleKey, newId);
    toInsert.projects.push({
      id: newId,
      user_id: userId,
      title: p.title,
      slug: p.slug,
      status: p.status,
      description: p.description,
      ...(p.created_at ? { created_at: p.created_at } : {}),
      ...(p.updated_at ? { updated_at: p.updated_at } : {}),
    });
  }

  // 2. Categories
  for (const c of parsedRows.categories) {
    const nameKey = norm(c.name);
    const fullKey = `${nameKey}::${c.type}`;
    const existingId = categoryKeyMap.get(fullKey);
    if (existingId) {
      duplicateCounts.categories++;
      continue;
    }
    const newId = crypto.randomUUID();
    categoryKeyMap.set(fullKey, newId);
    if (!categoryNameMap.has(nameKey)) categoryNameMap.set(nameKey, newId);
    toInsert.categories.push({
      id: newId,
      user_id: userId,
      name: c.name,
      color: c.color,
      type: c.type,
    });
  }

  // 3. Habits
  for (const h of parsedRows.habits) {
    const titleKey = norm(h.title);
    const existingId = habitTitleMap.get(titleKey);
    if (existingId) {
      duplicateCounts.habits++;
      habitIdMap.set(h.id, existingId);
      continue;
    }
    const newId = crypto.randomUUID();
    habitTitleMap.set(titleKey, newId);
    habitIdMap.set(h.id, newId);
    toInsert.habits.push({
      id: newId,
      user_id: userId,
      title: h.title,
      description: h.description,
      created_at: h.created_at,
    });
  }

  // 4. Habit logs (child of habits)
  for (const log of parsedRows.habit_logs) {
    const resolvedHabitId = habitIdMap.get(log.habit_id);
    if (!resolvedHabitId) {
      missingParentCounts.habit_logs++;
      continue;
    }
    const day = dateDay(log.date);
    const key = `${resolvedHabitId}::${day}`;
    if (habitLogKeys.has(key)) {
      duplicateCounts.habit_logs++;
      continue;
    }
    habitLogKeys.add(key);
    toInsert.habit_logs.push({
      id: crypto.randomUUID(),
      user_id: userId,
      habit_id: resolvedHabitId,
      date: day,
      is_completed: log.is_completed,
    });
  }

  // 5. Tasks
  for (const t of parsedRows.tasks) {
    let resolvedProjectId: string | null = null;
    if (t.project_id) {
      const mapped = projectIdMap.get(t.project_id);
      if (!mapped) {
        missingParentCounts.tasks++;
        continue;
      }
      resolvedProjectId = mapped;
    }
    const key = `${norm(t.title)}::${dateDay(t.due_date)}`;
    if (taskKeys.has(key)) {
      duplicateCounts.tasks++;
      continue;
    }
    taskKeys.add(key);
    toInsert.tasks.push({
      id: crypto.randomUUID(),
      user_id: userId,
      project_id: resolvedProjectId,
      title: t.title,
      is_completed: t.is_completed,
      priority: t.priority,
      due_date: t.due_date,
      created_at: t.created_at,
    });
  }

  // 6. Transactions (expenses)
  for (const tx of parsedRows.transactions) {
    let resolvedProjectId: string | null = null;
    if (tx.project_id) {
      const mapped = projectIdMap.get(tx.project_id);
      if (!mapped) {
        missingParentCounts.transactions++;
        continue;
      }
      resolvedProjectId = mapped;
    }
    let resolvedCategoryId: string | null = null;
    if (tx.category?.name) {
      const catName = norm(tx.category.name);
      resolvedCategoryId =
        categoryKeyMap.get(`${catName}::${tx.type}`) ??
        categoryNameMap.get(catName) ??
        null;
    }
    const key = `${Number(tx.amount).toFixed(2)}::${dateDay(tx.date)}::${norm(tx.description)}`;
    if (transactionKeys.has(key)) {
      duplicateCounts.transactions++;
      continue;
    }
    transactionKeys.add(key);
    toInsert.transactions.push({
      id: crypto.randomUUID(),
      user_id: userId,
      project_id: resolvedProjectId,
      category_id: resolvedCategoryId,
      date: dateDay(tx.date),
      amount: tx.amount,
      type: tx.type,
      description: tx.description,
    });
  }

  // 7. Assignments
  for (const a of parsedRows.assignments) {
    let resolvedProjectId: string | null = null;
    if (a.project?.title) {
      const mapped = projectTitleMap.get(norm(a.project.title));
      if (!mapped) {
        missingParentCounts.assignments++;
        continue;
      }
      resolvedProjectId = mapped;
    }
    const key = `${norm(a.title)}::${norm(a.subject)}::${dateDay(a.due_date)}`;
    if (assignmentKeys.has(key)) {
      duplicateCounts.assignments++;
      continue;
    }
    assignmentKeys.add(key);
    toInsert.assignments.push({
      id: crypto.randomUUID(),
      user_id: userId,
      project_id: resolvedProjectId,
      title: a.title,
      subject: a.subject,
      due_date: a.due_date,
      status: a.status,
      marks_achieved: a.marks_achieved,
      total_marks: a.total_marks,
    });
  }

  // 8. Notes
  for (const n of parsedRows.notes) {
    let resolvedProjectId: string | null = null;
    if (n.project?.id) {
      const mapped =
        projectIdMap.get(n.project.id) ??
        (n.project.title ? projectTitleMap.get(norm(n.project.title)) : undefined);
      if (!mapped) {
        missingParentCounts.notes++;
        continue;
      }
      resolvedProjectId = mapped;
    }
    const key = `${norm(n.title)}::${dateDay(n.created_at)}`;
    if (noteKeys.has(key)) {
      duplicateCounts.notes++;
      continue;
    }
    noteKeys.add(key);
    toInsert.notes.push({
      id: crypto.randomUUID(),
      user_id: userId,
      project_id: resolvedProjectId,
      title: n.title,
      content: n.content,
      created_at: n.created_at,
      ...(n.updated_at ? { updated_at: n.updated_at } : {}),
    });
  }

  const tables: ImportTableSummary[] = IMPORT_ENTITY_KEYS.map((key) => ({
    table: key,
    label: TABLE_LABELS[key],
    toAdd: toInsert[key].length,
    duplicates: duplicateCounts[key],
    invalid: invalidCounts[key],
    missingParent: missingParentCounts[key],
  }));

  const summary: ImportResultData = {
    dryRun,
    totalToAdd: tables.reduce((sum, t) => sum + t.toAdd, 0),
    totalDuplicates: tables.reduce((sum, t) => sum + t.duplicates, 0),
    totalInvalid: tables.reduce((sum, t) => sum + t.invalid, 0),
    totalMissingParent: tables.reduce((sum, t) => sum + t.missingParent, 0),
    tables,
    errors,
  };

  if (dryRun || summary.totalToAdd === 0) {
    return { success: true, data: summary };
  }

  // Atomic batched inserts in dependency order; roll back all created rows on failure.
  const insertedBatches: Array<{ table: ImportEntityKey; ids: string[] }> = [];

  for (const key of IMPORT_ENTITY_KEYS) {
    const rows = toInsert[key];
    for (let i = 0; i < rows.length; i += INSERT_CHUNK_SIZE) {
      const chunk = rows.slice(i, i + INSERT_CHUNK_SIZE);
      const { error } = await supabase.from(key).insert(chunk);
      if (error) {
        for (let r = insertedBatches.length - 1; r >= 0; r--) {
          const batch = insertedBatches[r];
          await supabase
            .from(batch.table)
            .delete()
            .in('id', batch.ids)
            .eq('user_id', userId);
        }
        return { success: false, error: 'Import failed. Nothing was changed.' };
      }
      insertedBatches.push({
        table: key,
        ids: chunk.map((row) => String(row.id)),
      });
    }
  }

  return { success: true, data: summary };
}
