import { z } from 'zod';
import { MAX_ESTIMATE_MINUTES, MIN_ESTIMATE_MINUTES } from '@/lib/time/estimate';
import {
  SMART_NAVIGATE_ROUTES,
  type SmartEditableField,
  type SmartInputClientContext,
  type SmartIntent,
  type SmartIntentFields,
  type SmartIntentType,
  type SmartNavigateTarget,
} from './types';

export const SMART_INPUT_MAX_LENGTH = 300;

export const smartIntentTypeEnum = z.enum([
  'expense',
  'task',
  'assignment',
  'habit_checkin',
  'focus_log',
  'project',
  'idea',
  'navigate',
  'query',
  'unknown',
]);

export const smartEditableFieldEnum = z.enum([
  'amount',
  'category',
  'note',
  'title',
  'date',
  'time',
  'course',
  'dueDate',
  'habit',
  'minutes',
  'estimated_minutes',
  'label',
  'name',
  'text',
  'target',
]);

export const smartInputRequestSchema = z.object({
  input: z
    .string()
    .trim()
    .min(1, { message: 'Please enter something to parse.' })
    .max(SMART_INPUT_MAX_LENGTH, {
      message: `Input must be ${SMART_INPUT_MAX_LENGTH} characters or fewer.`,
    }),
});

const rawFieldsSchema = z
  .object({
    amount: z.number().finite().nullable().optional(),
    category: z.string().trim().max(80).nullable().optional(),
    categoryId: z.string().trim().max(80).nullable().optional(),
    note: z.string().trim().max(240).nullable().optional(),
    title: z.string().trim().max(240).nullable().optional(),
    date: z.string().trim().max(32).nullable().optional(),
    time: z.string().trim().max(16).nullable().optional(),
    course: z.string().trim().max(100).nullable().optional(),
    dueDate: z.string().trim().max(32).nullable().optional(),
    habit: z.string().trim().max(120).nullable().optional(),
    minutes: z.number().finite().nullable().optional(),
    estimated_minutes: z.number().int().nullable().optional(),
    label: z.string().trim().max(160).nullable().optional(),
    name: z.string().trim().max(120).nullable().optional(),
    description: z.string().trim().max(500).nullable().optional(),
    text: z.string().trim().max(500).nullable().optional(),
    target: z.string().trim().max(40).nullable().optional(),
    queryFn: z.string().trim().max(60).nullable().optional(),
    queryCategory: z.string().trim().max(80).nullable().optional(),
    queryHabit: z.string().trim().max(120).nullable().optional(),
    queryPeriod: z.enum(['today', 'week', 'month']).nullable().optional(),
    queryAnswer: z.string().trim().max(500).nullable().optional(),
  })
  .default({});

export const geminiRawIntentSchema = z.object({
  type: smartIntentTypeEnum,
  confidence: z.number().min(0).max(1),
  fields: rawFieldsSchema.nullish().transform((v) => v ?? {}),
  missing: z
    .array(smartEditableFieldEnum)
    .nullish()
    .transform((v) => v ?? []),
  matchedId: z.string().trim().max(80).nullable().optional(),
});

export const geminiStructuredResponseSchema = z.object({
  intents: z.array(geminiRawIntentSchema).min(1).max(12),
});

export type GeminiRawResponse = z.infer<typeof geminiStructuredResponseSchema>;

const ALLOWED_QUERY_FNS = new Set([
  'spendByCategory',
  'dueThisWeek',
  'habitStreak',
  'focusTimeThisWeek',
  'allowanceRemaining',
]);

/**
 * Parses Gemini's JSON output using the multi-intent array wrapper schema,
 * falling back to the legacy single-intent schema (`geminiRawIntentSchema`) wrapped as a 1-element array.
 */
export function parseGeminiStructuredResponse(
  parsedJson: unknown
): { success: true; data: GeminiRawResponse; usedFallback: boolean } | { success: false; error: z.ZodError } {
  const multi = geminiStructuredResponseSchema.safeParse(parsedJson);
  if (multi.success) {
    return { success: true, data: multi.data, usedFallback: false };
  }

  // Fallback 1: legacy single-intent object
  const single = geminiRawIntentSchema.safeParse(parsedJson);
  if (single.success) {
    return { success: true, data: { intents: [single.data] }, usedFallback: true };
  }

  // Fallback 2: bare array of intents
  if (Array.isArray(parsedJson)) {
    const arr = z.array(geminiRawIntentSchema).min(1).max(12).safeParse(parsedJson);
    if (arr.success) {
      return { success: true, data: { intents: arr.data }, usedFallback: true };
    }
  }

  return { success: false, error: multi.error };
}

function buildIntentIdempotencyKey(
  originalInput: string,
  idx: number,
  type: SmartIntentType,
  fields: SmartIntentFields
): string {
  const seed = `${originalInput.trim()}|${idx}|${type}|${fields.title ?? fields.note ?? fields.habit ?? fields.name ?? fields.text ?? fields.target ?? fields.queryFn ?? ''}|${fields.amount ?? ''}|${fields.date ?? fields.dueDate ?? ''}|${fields.estimated_minutes ?? ''}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `si_${idx}_${(hash >>> 0).toString(36)}`;
}

/**
 * Validates that a YYYY-MM-DD string corresponds to an actual calendar date.
 */
export function isValidCalendarDate(dateStr?: string | null): dateStr is string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Validates HH:mm (24h) time format.
 */
export function normalizeTimeString(timeStr?: string | null): string | null {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (!match) return null;
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

/**
 * Normalizes navigation target strings from Hinglish/English into valid route keys.
 */
export function normalizeNavigateTarget(rawTarget?: string | null): SmartNavigateTarget | null {
  if (!rawTarget) return null;
  const clean = rawTarget.trim().toLowerCase().replace(/^\/+/, '');
  const aliases: Record<string, SmartNavigateTarget> = {
    assignments: 'assignments',
    assignment: 'assignments',
    projects: 'projects',
    project: 'projects',
    expenses: 'expenses',
    expense: 'expenses',
    finances: 'expenses',
    finance: 'expenses',
    money: 'expenses',
    ideas: 'ideas',
    idea: 'ideas',
    notes: 'ideas',
    note: 'ideas',
    habits: 'habits',
    habit: 'habits',
    dashboard: 'dashboard',
    home: 'dashboard',
    tasks: 'tasks',
    task: 'tasks',
    today: 'tasks',
    focus: 'focus',
  };
  return aliases[clean] ?? (clean in SMART_NAVIGATE_ROUTES ? (clean as SmartNavigateTarget) : null);
}

/**
 * Sanitizes parsed intents from Gemini against authoritative server context,
 * verifies matchedIds belong to the user context, removes invalid dates/amounts,
 * and ensures required missing fields are surfaced reliably.
 */
export function sanitizeParsedIntents(
  raw: GeminiRawResponse,
  context: SmartInputClientContext,
  originalInput: string
): SmartIntent[] {
  const categoryById = new Map(context.categories.map((c) => [c.id, c]));
  const categoryByName = new Map(
    context.categories.map((c) => [c.name.trim().toLowerCase(), c])
  );
  const assignmentById = new Map(context.assignments.map((a) => [a.id, a]));
  const habitById = new Map(context.habits.map((h) => [h.id, h]));
  const projectById = new Map(context.projects.map((p) => [p.id, p]));

  return raw.intents.map((intent, idx): SmartIntent => {
    const type: SmartIntentType = intent.type;
    const confidence = Math.max(0, Math.min(1, Number(intent.confidence) || 0));
    const missingSet = new Set<SmartEditableField>(intent.missing);
    const rawQueryFn = intent.fields.queryFn;
    const fields: SmartIntentFields = { ...intent.fields, queryFn: undefined };
    let matchedId: string | null = null;

    if (type === 'expense') {
      const amount =
        typeof fields.amount === 'number' && Number.isFinite(fields.amount) && fields.amount > 0
          ? Number(fields.amount.toFixed(2))
          : null;
      fields.amount = amount;
      if (amount === null) {
        missingSet.add('amount');
      } else {
        missingSet.delete('amount');
      }

      const rawCat = fields.category?.trim() || '';
      const matchedCat =
        (fields.categoryId && categoryById.get(fields.categoryId)) ||
        (intent.matchedId && categoryById.get(intent.matchedId)) ||
        (rawCat ? categoryByName.get(rawCat.toLowerCase()) : undefined);

      if (matchedCat) {
        fields.category = matchedCat.name;
        fields.categoryId = matchedCat.id;
        matchedId = matchedCat.id;
        missingSet.delete('category');
      } else if (rawCat) {
        fields.category = rawCat;
        fields.categoryId = null;
        missingSet.delete('category');
      } else {
        fields.category = null;
        fields.categoryId = null;
        missingSet.add('category');
      }

      if (fields.date && !isValidCalendarDate(fields.date)) {
        fields.date = null;
        missingSet.add('date');
      } else if (!fields.date && !missingSet.has('date')) {
        fields.date = context.todayDate;
      }

      fields.note = fields.note?.trim() || fields.title?.trim() || fields.category || null;
    } else if (type === 'task') {
      const title = fields.title?.trim() || fields.text?.trim() || '';
      fields.title = title || null;
      if (!fields.title) missingSet.add('title');
      else missingSet.delete('title');

      if (fields.date && !isValidCalendarDate(fields.date)) {
        fields.date = null;
        missingSet.add('date');
      }
      fields.time = normalizeTimeString(fields.time);
      missingSet.delete('estimated_minutes');
      if (fields.estimated_minutes !== undefined) {
        fields.estimated_minutes =
          typeof fields.estimated_minutes === 'number' &&
          Number.isInteger(fields.estimated_minutes) &&
          fields.estimated_minutes >= MIN_ESTIMATE_MINUTES &&
          fields.estimated_minutes <= MAX_ESTIMATE_MINUTES
            ? fields.estimated_minutes
            : null;
      }
    } else if (type === 'assignment') {
      const matched =
        intent.matchedId && assignmentById.get(intent.matchedId)
          ? assignmentById.get(intent.matchedId)
          : undefined;
      if (matched) {
        matchedId = matched.id;
        fields.title = fields.title?.trim() || matched.name;
        fields.course = fields.course?.trim() || matched.extra || null;
      } else {
        fields.title = fields.title?.trim() || null;
      }

      if (!fields.title) missingSet.add('title');
      else missingSet.delete('title');

      const rawDue = fields.dueDate?.trim() || fields.date?.trim() || null;
      const resolvedDue = rawDue && rawDue.length > 0 ? rawDue : null;
      if (resolvedDue && !isValidCalendarDate(resolvedDue)) {
        fields.dueDate = null;
        missingSet.add('dueDate');
      } else if (resolvedDue) {
        fields.dueDate = resolvedDue;
        missingSet.delete('dueDate');
      } else if (!matchedId) {
        fields.dueDate = null;
        missingSet.add('dueDate');
      }
      missingSet.delete('estimated_minutes');
      if (fields.estimated_minutes !== undefined) {
        fields.estimated_minutes =
          typeof fields.estimated_minutes === 'number' &&
          Number.isInteger(fields.estimated_minutes) &&
          fields.estimated_minutes >= MIN_ESTIMATE_MINUTES &&
          fields.estimated_minutes <= MAX_ESTIMATE_MINUTES
            ? fields.estimated_minutes
            : null;
      }
    } else if (type === 'habit_checkin') {
      const matched =
        intent.matchedId && habitById.get(intent.matchedId)
          ? habitById.get(intent.matchedId)
          : undefined;
      if (matched) {
        matchedId = matched.id;
        fields.habit = matched.name;
      } else {
        fields.habit = fields.habit?.trim() || fields.title?.trim() || null;
      }

      if (!fields.habit) missingSet.add('habit');
      else missingSet.delete('habit');

      if (fields.date && !isValidCalendarDate(fields.date)) {
        fields.date = null;
        missingSet.add('date');
      } else if (!fields.date && !missingSet.has('date')) {
        fields.date = context.todayDate;
      }
    } else if (type === 'focus_log') {
      const mins =
        typeof fields.minutes === 'number' && Number.isFinite(fields.minutes) && fields.minutes > 0
          ? Math.round(fields.minutes)
          : null;
      fields.minutes = mins;
      if (mins === null) missingSet.add('minutes');
      else missingSet.delete('minutes');

      fields.label = fields.label?.trim() || fields.title?.trim() || null;
      if (fields.date && !isValidCalendarDate(fields.date)) {
        fields.date = null;
        missingSet.add('date');
      } else if (!fields.date && !missingSet.has('date')) {
        fields.date = context.todayDate;
      }
    } else if (type === 'project') {
      const matched =
        intent.matchedId && projectById.get(intent.matchedId)
          ? projectById.get(intent.matchedId)
          : undefined;
      if (matched) {
        matchedId = matched.id;
        fields.name = fields.name?.trim() || matched.name;
      } else {
        fields.name = fields.name?.trim() || fields.title?.trim() || null;
      }
      if (!fields.name) missingSet.add('name');
      else missingSet.delete('name');
    } else if (type === 'idea') {
      const text = fields.text?.trim() || fields.title?.trim() || fields.note?.trim() || null;
      fields.text = text;
      if (!text) missingSet.add('text');
      else missingSet.delete('text');
    } else if (type === 'navigate') {
      const normalized = normalizeNavigateTarget(fields.target);
      fields.target = normalized;
      if (!normalized) {
        return {
          id: `intent-${idx}-${Date.now()}`,
          type: 'unknown',
          confidence: 0,
          fields: { text: originalInput.trim() },
          missing: [],
          matchedId: null,
        };
      }
      missingSet.clear();
    } else if (type === 'query') {
      const fn = rawQueryFn?.trim() || null;
      if (!fn || !ALLOWED_QUERY_FNS.has(fn)) {
        return {
          id: `intent-${idx}-${Date.now()}`,
          idempotencyKey: buildIntentIdempotencyKey(originalInput, idx, 'unknown', {
            text: originalInput.trim(),
          }),
          type: 'unknown',
          confidence: 0,
          fields: { text: originalInput.trim() },
          missing: [],
          matchedId: null,
        };
      }
      fields.queryFn = fn as SmartIntentFields['queryFn'];
      missingSet.clear();
    } else {
      fields.text = fields.text?.trim() || originalInput.trim();
      missingSet.clear();
    }

    return {
      id: `intent-${idx}`,
      idempotencyKey: buildIntentIdempotencyKey(originalInput, idx, type, fields),
      type,
      confidence,
      fields,
      missing: Array.from(missingSet),
      matchedId,
    };
  });
}
