import { z } from 'zod';
import type { ProfileThemePreference } from '@/types/database.types';

/**
 * Common format helper for Zod validation errors to ActionResponse string
 */
export function formatZodError(error: z.ZodError): string {
  const firstIssue = error.issues[0];
  if (firstIssue) {
    return firstIssue.message || 'Validation error';
  }
  return 'Invalid input data.';
}

// -------------------------------------------------------------
// Common Primitives
// -------------------------------------------------------------
export const uuidSchema = z.string().uuid({ message: 'Invalid ID format.' });
export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && uuidSchema.safeParse(value).success;
}
export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, {
  message: 'Date must be formatted strictly as YYYY-MM-DD.',
});

export const estimatedMinutesSchema = z.preprocess(
  (val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed) return null;
      if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
        return Number(trimmed);
      }
      return val;
    }
    return val;
  },
  z
    .number({ message: 'Estimated time must be a whole number of minutes.' })
    .int({ message: 'Estimated time must be a whole number of minutes.' })
    .min(5, { message: 'Estimated time must be at least 5 minutes.' })
    .max(1440, { message: 'Estimated time cannot exceed 1440 minutes.' })
    .nullable()
    .optional()
);

// -------------------------------------------------------------
// Tasks Schemas
// -------------------------------------------------------------
export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { message: 'Task title is required.' })
    .max(255, { message: 'Task title cannot exceed 255 characters.' }),
  description: z
    .string()
    .trim()
    .max(2000, { message: 'Description cannot exceed 2000 characters.' })
    .optional()
    .nullable(),
  dueDate: isoDateSchema.optional().nullable(),
  priority: z.coerce.number().int().min(1).max(4).default(2),
  projectId: z
    .string()
    .uuid({ message: 'Invalid project ID.' })
    .optional()
    .nullable()
    .or(z.literal('none').transform(() => null)),
  estimated_minutes: estimatedMinutesSchema,
});

export const updateTaskSchema = z.object({
  taskId: uuidSchema,
  title: z
    .string()
    .trim()
    .min(1, { message: 'Task title is required.' })
    .max(255, { message: 'Task title cannot exceed 255 characters.' })
    .optional(),
  description: z
    .string()
    .trim()
    .max(2000, { message: 'Description cannot exceed 2000 characters.' })
    .optional()
    .nullable(),
  dueDate: isoDateSchema.optional().nullable(),
  priority: z.coerce.number().int().min(1).max(4).optional(),
  projectId: z
    .string()
    .uuid({ message: 'Invalid project ID.' })
    .optional()
    .nullable()
    .or(z.literal('none').transform(() => null)),
  estimated_minutes: estimatedMinutesSchema,
});

export const toggleTaskSchema = z.object({
  taskId: uuidSchema,
  targetCompletedState: z.boolean(),
});

export const updateTaskStatusSchema = z.object({
  taskId: uuidSchema,
  is_completed: z.boolean().optional(),
  in_progress: z.boolean().optional(),
});

export const updateTaskPrioritySchema = z.object({
  taskId: uuidSchema,
  priority: z.coerce.number().int().min(1).max(4),
});

export const deleteTaskSchema = z.object({
  taskId: uuidSchema,
});

// -------------------------------------------------------------
// Finances Schemas
// -------------------------------------------------------------
export const transactionTypeEnum = z.enum(['income', 'expense', 'transfer']);

export const createTransactionSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, { message: 'Description is required.' })
    .max(255, { message: 'Description cannot exceed 255 characters.' }),
  amount: z.coerce
    .number()
    .finite({ message: 'Amount must be a finite number.' })
    .positive({ message: 'Please enter a valid positive amount.' }),
  type: transactionTypeEnum.default('expense'),
  date: isoDateSchema.optional().nullable(),
  categoryId: z
    .string()
    .uuid({ message: 'Invalid category ID.' })
    .optional()
    .nullable()
    .or(z.literal('none').transform(() => null)),
  projectId: z
    .string()
    .uuid({ message: 'Invalid project ID.' })
    .optional()
    .nullable()
    .or(z.literal('none').transform(() => null)),
  payeeOrSource: z
    .string()
    .trim()
    .max(100, { message: 'Payee or source cannot exceed 100 characters.' })
    .optional()
    .nullable(),
});

export const updateTransactionSchema = z.object({
  id: uuidSchema,
  description: z
    .string()
    .trim()
    .min(1, { message: 'Description is required.' })
    .max(255, { message: 'Description cannot exceed 255 characters.' }),
  amount: z.coerce
    .number()
    .finite({ message: 'Amount must be a finite number.' })
    .positive({ message: 'Please enter a valid positive amount.' }),
  type: transactionTypeEnum.default('expense'),
  date: isoDateSchema.optional().nullable(),
  categoryId: z
    .string()
    .uuid({ message: 'Invalid category ID.' })
    .optional()
    .nullable()
    .or(z.literal('none').transform(() => null)),
  projectId: z
    .string()
    .uuid({ message: 'Invalid project ID.' })
    .optional()
    .nullable()
    .or(z.literal('none').transform(() => null)),
  payeeOrSource: z
    .string()
    .trim()
    .max(100, { message: 'Payee or source cannot exceed 100 characters.' })
    .optional()
    .nullable(),
});

export const deleteTransactionSchema = z.object({
  transactionId: uuidSchema,
});

// -------------------------------------------------------------
// Notes Schemas
// -------------------------------------------------------------
export const createNoteSchema = z.object({
  title: z
    .string()
    .trim()
    .max(255, { message: 'Title cannot exceed 255 characters.' })
    .transform((val) => val || 'Untitled Note'),
  content: z
    .string()
    .trim()
    .max(50000, { message: 'Note content cannot exceed 50,000 characters.' })
    .default(''),
  tags: z.array(z.string().trim().max(50)).default([]),
});

export const saveNoteRecordSchema = z.object({
  title: z
    .string()
    .trim()
    .max(255, { message: 'Title cannot exceed 255 characters.' })
    .default(''),
  content: z
    .string()
    .max(50000, { message: 'Note content cannot exceed 50,000 characters.' })
    .default(''),
  tags: z.array(z.string().trim().max(50)).default([]),
  projectId: uuidSchema.optional().nullable(),
});

export const updateNoteSchema = z.object({
  id: uuidSchema,
  title: z
    .string()
    .trim()
    .max(255, { message: 'Title cannot exceed 255 characters.' })
    .optional(),
  content: z
    .string()
    .max(50000, { message: 'Note content cannot exceed 50,000 characters.' })
    .optional(),
  tags: z.array(z.string().trim().max(50)).optional(),
});

export const togglePinNoteSchema = z.object({
  noteId: uuidSchema,
  isPinned: z.boolean(),
});

export const deleteNoteSchema = z.object({
  noteId: uuidSchema,
});

export const promoteNoteSchema = z.object({
  noteId: uuidSchema,
  title: z
    .string()
    .trim()
    .min(1, { message: 'Project title cannot be empty.' })
    .max(255)
    .optional(),
  description: z.string().max(50000).optional().nullable(),
  priority: z.coerce.number().int().min(1).max(4).optional(),
  budget: z.coerce.number().finite().nonnegative().optional(),
});

// -------------------------------------------------------------
// Projects Schemas
// -------------------------------------------------------------
export const projectStatusEnum = z.enum(['backlog', 'active', 'paused', 'completed']);

export const createProjectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { message: 'Project title is required.' })
    .max(120, { message: 'Project title cannot exceed 120 characters.' }),
  description: z
    .string()
    .trim()
    .max(5000, { message: 'Description cannot exceed 5000 characters.' })
    .optional()
    .nullable(),
  status: projectStatusEnum.default('active'),
  priority: z.coerce.number().int().min(1).max(4).default(2),
  budget: z.coerce
    .number()
    .finite({ message: 'Budget must be a finite number.' })
    .nonnegative({ message: 'Budget must be zero or a positive amount.' })
    .default(0),
  targetDate: isoDateSchema.optional().nullable(),
});

export const updateProjectStatusSchema = z.object({
  projectId: uuidSchema,
  status: projectStatusEnum,
});

export const deleteProjectSchema = z.object({
  projectId: uuidSchema,
});

// -------------------------------------------------------------
// Assignments Schemas
// -------------------------------------------------------------
export const assignmentStatusEnum = z.enum([
  'not_started',
  'in_progress',
  'submission_pending',
  'submitted',
  'graded',
]);

export const createAssignmentSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(1, { message: 'Subject is required.' })
    .max(100, { message: 'Subject cannot exceed 100 characters.' }),
  title: z
    .string()
    .trim()
    .min(1, { message: 'Title is required.' })
    .max(200, { message: 'Title cannot exceed 200 characters.' }),
  due_date: isoDateSchema.optional().nullable(),
  status: assignmentStatusEnum.default('not_started'),
  project_id: uuidSchema.optional().nullable(),
  marks_achieved: z.coerce.number().finite().nonnegative().optional().nullable(),
  total_marks: z.coerce.number().finite().positive().optional().nullable(),
  estimated_minutes: estimatedMinutesSchema,
});

export const updateAssignmentSchema = z.object({
  id: uuidSchema,
  subject: z
    .string()
    .trim()
    .min(1, { message: 'Subject is required.' })
    .max(100, { message: 'Subject cannot exceed 100 characters.' })
    .optional(),
  title: z
    .string()
    .trim()
    .min(1, { message: 'Title is required.' })
    .max(200, { message: 'Title cannot exceed 200 characters.' })
    .optional(),
  due_date: isoDateSchema.optional().nullable(),
  status: assignmentStatusEnum.optional(),
  project_id: uuidSchema.optional().nullable(),
  marks_achieved: z.coerce.number().finite().nonnegative().optional().nullable(),
  total_marks: z.coerce.number().finite().positive().optional().nullable(),
  estimated_minutes: estimatedMinutesSchema,
});

export const updateAssignmentStatusSchema = z.object({
  id: uuidSchema,
  status: assignmentStatusEnum,
});

export const gradeAssignmentSchema = z
  .object({
    id: uuidSchema,
    marks_achieved: z.coerce
      .number()
      .finite({ message: 'Marks achieved must be a finite number.' })
      .nonnegative({ message: 'Marks achieved cannot be negative.' }),
    total_marks: z.coerce
      .number()
      .finite({ message: 'Total marks must be a finite number.' })
      .positive({ message: 'Total marks must be greater than zero.' }),
  })
  .refine((data) => data.marks_achieved <= data.total_marks, {
    message: 'Marks achieved cannot exceed total marks.',
  });

export const deleteAssignmentSchema = z.object({
  id: uuidSchema,
});

// -------------------------------------------------------------
// Habits Schemas
// -------------------------------------------------------------
export const createHabitSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { message: 'Habit title is required.' })
    .max(100, { message: 'Habit title cannot exceed 100 characters.' }),
  description: z
    .string()
    .trim()
    .max(500, { message: 'Description cannot exceed 500 characters.' })
    .optional()
    .nullable(),
});

export const toggleHabitLogSchema = z.object({
  habitId: uuidSchema,
  dateStr: isoDateSchema,
});

export const deleteHabitSchema = z.object({
  habitId: uuidSchema,
});

// -------------------------------------------------------------
// Quick Capture Schemas
// -------------------------------------------------------------
export const quickCaptureSchema = z.object({
  rawInput: z
    .string()
    .trim()
    .min(1, { message: 'Input cannot be empty.' })
    .max(1000, { message: 'Input is too long.' }),
});

// -------------------------------------------------------------
// Profile Schemas
// -------------------------------------------------------------
export const ALLOWED_PROFILE_THEMES = [
  'light',
  'dark',
  'system',
  'default',
  'stone',
  'monsoon-garden',
  'monsoon-night',
  'monsoon',
  'crimson-cream',
  'crimson-dark',
  'crimson-light',
  'spatial-glass',
  'risograph',
  'nordic',
  'nordic-ceramic',
  'tui',
  'terminal',
  'tactile',
] as const satisfies readonly ProfileThemePreference[];

export const themePreferenceEnum = z.enum(ALLOWED_PROFILE_THEMES);

export const DARK_THEME_PREFERENCES = new Set<ProfileThemePreference>([
  'dark',
  'tui',
  'terminal',
  'monsoon-night',
  'crimson-dark',
  'crimson-cream',
]);

/**
 * Normalizes and validates raw theme input against ALLOWED_PROFILE_THEMES
 * so unexpected strings never violate Postgres profiles_theme_preference_check.
 */
export function sanitizeThemePreference(raw: unknown): ProfileThemePreference {
  if (typeof raw !== 'string') return 'light';
  const normalized = raw.trim().toLowerCase().replace(/\s+/g, '-');
  if (!normalized) return 'light';

  if ((ALLOWED_PROFILE_THEMES as readonly string[]).includes(normalized)) {
    return normalized as ProfileThemePreference;
  }

  if (normalized.includes('night') || normalized.includes('dark') || normalized === 'noir') {
    return 'dark';
  }
  return 'light';
}

export const updateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, { message: 'Display name cannot be empty.' })
    .max(100, { message: 'Display name cannot exceed 100 characters.' })
    .default('Student'),
  currencySymbol: z
    .string()
    .trim()
    .min(1, { message: 'Currency symbol cannot be empty.' })
    .max(5, { message: 'Currency symbol too long.' })
    .default('₹'),
  themePreference: themePreferenceEnum.default('light'),
  monthlyAllowanceTarget: z.coerce
    .number()
    .finite({ message: 'Allowance target must be a finite number.' })
    .nonnegative({ message: 'Allowance target cannot be negative.' })
    .default(0),
  timezone: z.string().trim().optional(),
  dailyFocusGoalMinutes: z.coerce.number().int().positive().optional(),
});

// -------------------------------------------------------------
// Daily Loop Check-In Schemas
// -------------------------------------------------------------
export const dailyCheckInMoodEnum = z.enum([
  'exhausted',
  'tough',
  'neutral',
  'good',
  'great',
]);

export const upsertDailyCheckInSchema = z.object({
  mood: dailyCheckInMoodEnum,
  reflectionText: z
    .string()
    .trim()
    .max(1000, { message: 'Reflection cannot exceed 1000 characters.' })
    .optional()
    .nullable(),
  finishedTaskTitles: z
    .array(z.string().trim().min(1).max(240))
    .max(50)
    .default([]),
});
