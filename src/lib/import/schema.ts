import { z } from 'zod';

export const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_ROWS_PER_TABLE = 5000;

export const IMPORT_ENTITY_KEYS = [
  'projects',
  'categories',
  'habits',
  'habit_logs',
  'tasks',
  'transactions',
  'assignments',
  'notes',
] as const;

export type ImportEntityKey = (typeof IMPORT_ENTITY_KEYS)[number];

const validDateString = z
  .string()
  .min(4)
  .max(64)
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Invalid date format',
  });

const optionalNullableDateString = z
  .union([validDateString, z.null(), z.undefined()])
  .transform((val) => (val === undefined ? null : val));

const safeIdSchema = z.string().trim().min(1).max(120);

export const ImportProjectSchema = z
  .object({
    id: safeIdSchema,
    title: z.string().trim().min(1, 'Title is required').max(200),
    slug: z.string().trim().min(1, 'Slug is required').max(120),
    status: z
      .enum(['backlog', 'active', 'paused', 'completed'])
      .optional()
      .default('active'),
    description: z.string().max(5000).nullable().optional().default(null),
    created_at: validDateString.optional(),
    updated_at: validDateString.optional(),
  })
  .strip();

export const ImportCategorySchema = z
  .object({
    id: safeIdSchema,
    name: z.string().trim().min(1, 'Category name is required').max(100),
    color: z.string().trim().min(1).max(40).optional().default('#1F5D4A'),
    type: z.enum(['income', 'expense']),
  })
  .strip();

export const ImportNoteSchema = z
  .object({
    id: safeIdSchema,
    title: z.string().max(300).optional().default('Untitled'),
    content: z.string().max(100_000).nullable().optional().default(null),
    created_at: validDateString,
    updated_at: validDateString.optional(),
    project: z
      .object({
        id: safeIdSchema,
        title: z.string().max(200).optional(),
        slug: z.string().max(120).optional(),
      })
      .strip()
      .nullable()
      .optional(),
  })
  .strip();

export const ImportTaskSchema = z
  .object({
    id: safeIdSchema,
    title: z.string().trim().min(1, 'Title is required').max(300),
    is_completed: z.boolean().optional().default(false),
    priority: z.number().int().min(1).max(4).optional().default(2),
    due_date: optionalNullableDateString,
    created_at: validDateString,
    project_id: safeIdSchema.nullable().optional(),
  })
  .strip();

export const ImportTransactionSchema = z
  .object({
    id: safeIdSchema,
    date: validDateString,
    amount: z.number().finite('Amount must be a finite number'),
    type: z.enum(['income', 'expense', 'transfer']),
    description: z.string().trim().min(1, 'Description is required').max(500),
    category: z
      .object({
        name: z.string().trim().min(1).max(100),
      })
      .strip()
      .nullable()
      .optional(),
    project_id: safeIdSchema.nullable().optional(),
  })
  .strip();

export const ImportAssignmentSchema = z
  .object({
    id: safeIdSchema,
    title: z.string().trim().min(1, 'Title is required').max(300),
    subject: z.string().trim().min(1, 'Subject is required').max(120),
    due_date: optionalNullableDateString,
    status: z
      .enum([
        'not_started',
        'in_progress',
        'submission_pending',
        'submitted',
        'graded',
      ])
      .optional()
      .default('not_started'),
    marks_achieved: z.number().finite().nullable().optional().default(null),
    total_marks: z.number().finite().nullable().optional().default(null),
    project: z
      .object({
        title: z.string().trim().min(1).max(200),
      })
      .strip()
      .nullable()
      .optional(),
  })
  .strip();

export const ImportHabitSchema = z
  .object({
    id: safeIdSchema,
    title: z.string().trim().min(1, 'Habit title is required').max(200),
    description: z.string().max(2000).nullable().optional().default(null),
    created_at: validDateString,
  })
  .strip();

export const ImportHabitLogSchema = z
  .object({
    id: safeIdSchema,
    habit_id: safeIdSchema,
    date: validDateString,
    is_completed: z.boolean(),
  })
  .strip();

export const ImportEnvelopeSchema = z
  .object({
    version: z.literal(1).optional().default(1),
    exportedAt: validDateString.optional(),
    notes: z.array(z.unknown()).max(MAX_ROWS_PER_TABLE).optional(),
    projects: z.array(z.unknown()).max(MAX_ROWS_PER_TABLE).optional(),
    tasks: z.array(z.unknown()).max(MAX_ROWS_PER_TABLE).optional(),
    transactions: z.array(z.unknown()).max(MAX_ROWS_PER_TABLE).optional(),
    categories: z.array(z.unknown()).max(MAX_ROWS_PER_TABLE).optional(),
    assignments: z.array(z.unknown()).max(MAX_ROWS_PER_TABLE).optional(),
    habits: z.array(z.unknown()).max(MAX_ROWS_PER_TABLE).optional(),
    habit_logs: z.array(z.unknown()).max(MAX_ROWS_PER_TABLE).optional(),
  })
  .strip()
  .refine(
    (data) =>
      IMPORT_ENTITY_KEYS.some((key) => Array.isArray(data[key])),
    {
      message: 'This file is not a valid Stash export snapshot.',
    }
  );

export type ImportProject = z.infer<typeof ImportProjectSchema>;
export type ImportCategory = z.infer<typeof ImportCategorySchema>;
export type ImportNote = z.infer<typeof ImportNoteSchema>;
export type ImportTask = z.infer<typeof ImportTaskSchema>;
export type ImportTransaction = z.infer<typeof ImportTransactionSchema>;
export type ImportAssignment = z.infer<typeof ImportAssignmentSchema>;
export type ImportHabit = z.infer<typeof ImportHabitSchema>;
export type ImportHabitLog = z.infer<typeof ImportHabitLogSchema>;

export const ENTITY_ROW_SCHEMAS = {
  projects: ImportProjectSchema,
  categories: ImportCategorySchema,
  habits: ImportHabitSchema,
  habit_logs: ImportHabitLogSchema,
  tasks: ImportTaskSchema,
  transactions: ImportTransactionSchema,
  assignments: ImportAssignmentSchema,
  notes: ImportNoteSchema,
} as const;
