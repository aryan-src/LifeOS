import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  SMART_INPUT_MAX_LENGTH,
  parseGeminiStructuredResponse,
  sanitizeParsedIntents,
  smartInputRequestSchema,
} from '@/lib/smart-input/schema';
import {
  executeWhitelistedQuery,
  smartQueryCallSchema,
} from '@/lib/smart-input/query-whitelist';
import type { SmartInputClientContext } from '@/lib/smart-input/types';

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({})),
}));

vi.mock('@/lib/supabase/dev-auth', () => ({
  getAuthenticatedUser: vi.fn(async () => ({
    user: { id: 'user-123' },
    isBypass: false,
  })),
}));

vi.mock('@/lib/actions/finances', () => ({
  getFinancialAnalytics: vi.fn(async () => ({
    currentDate: '2026-12-04',
    currencySymbol: '₹',
    monthlyAllowance: 10000,
    monthlySpent: 4000,
    remainingAllowance: 6000,
    allowanceUsagePercent: 40,
    todaySpent: 200,
    safeDailyBudget: 214,
    daysLeftInMonth: 28,
    weekSpent: 1000,
    weeklyDays: [],
    categoryBreakdown: [],
    monthlyCategoryBreakdown: [
      { name: 'Food & Canteen', value: 2500, color: '#f59e0b', count: 5, percentage: 63 },
    ],
    projectSpendTotal: 0,
    totalInflow: 10000,
    totalOutflow: 4000,
    netCashflow: 6000,
    cashflowComparison: [],
  })),
}));

vi.mock('@/lib/actions/focus-session', () => ({
  getRecentFocusSessions: vi.fn(async () => [
    { duration_seconds: 3600, mode: 'deep-work', started_at: '2026-12-04T10:00:00Z', ended_at: '2026-12-04T11:00:00Z' },
    { duration_seconds: 900, mode: 'short-break', started_at: '2026-12-04T11:00:00Z', ended_at: '2026-12-04T11:15:00Z' },
  ]),
}));

const baseContext: SmartInputClientContext = {
  todayDate: '2026-12-04',
  categories: [{ id: 'cat-1', name: 'Food & Canteen' }],
  habits: [{ id: 'hab-1', name: 'Gym' }],
  projects: [],
  assignments: [],
  tasks: [],
};

describe('smart-input multi-intent & query upgrade', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('enforces the 300-char limit', () => {
    expect(SMART_INPUT_MAX_LENGTH).toBe(300);
    expect(smartInputRequestSchema.safeParse({ input: 'a'.repeat(300) }).success).toBe(true);
    expect(smartInputRequestSchema.safeParse({ input: 'a'.repeat(301) }).success).toBe(false);
  });

  it('parses multi-intent wrapper and falls back to legacy single-intent schema', () => {
    const multi = parseGeminiStructuredResponse({
      intents: [
        { type: 'expense', confidence: 0.9, fields: { amount: 50, category: 'Food & Canteen' }, missing: [] },
        { type: 'task', confidence: 0.85, fields: { title: 'Buy milk' }, missing: [] },
      ],
    });
    expect(multi.success).toBe(true);
    if (multi.success) {
      expect(multi.usedFallback).toBe(false);
      expect(multi.data.intents).toHaveLength(2);
    }

    const legacySingle = parseGeminiStructuredResponse({
      type: 'task',
      confidence: 0.92,
      fields: { title: 'Submit form' },
      missing: [],
    });
    expect(legacySingle.success).toBe(true);
    if (legacySingle.success) {
      expect(legacySingle.usedFallback).toBe(true);
      expect(legacySingle.data.intents).toHaveLength(1);
      expect(legacySingle.data.intents[0].type).toBe('task');
    }

    const invalid = parseGeminiStructuredResponse({ foo: 'bar' });
    expect(invalid.success).toBe(false);
  });

  it('assigns distinct idempotency keys per intent and coerces unknown query functions', () => {
    const sanitized = sanitizeParsedIntents(
      {
        intents: [
          { type: 'expense', confidence: 0.9, fields: { amount: 20, category: 'Food & Canteen' }, missing: [] },
          { type: 'query', confidence: 0.9, fields: { queryFn: 'allowanceRemaining' }, missing: [] },
          { type: 'query', confidence: 0.9, fields: { queryFn: 'dropAllTables' }, missing: [] },
        ],
      },
      baseContext,
      '20 chai aur kitna allowance bacha hai'
    );

    expect(sanitized[0].idempotencyKey).toBeTruthy();
    expect(sanitized[1].idempotencyKey).toBeTruthy();
    expect(sanitized[0].idempotencyKey).not.toBe(sanitized[1].idempotencyKey);
    expect(sanitized[1].type).toBe('query');
    expect(sanitized[1].fields.queryFn).toBe('allowanceRemaining');
    // Unknown query function must be rejected/coerced to unknown
    expect(sanitized[2].type).toBe('unknown');
  });

  it('rejects non-whitelisted query functions and executes whitelisted read-only queries', async () => {
    expect(smartQueryCallSchema.safeParse({ fn: 'executeSql', sql: 'SELECT 1' }).success).toBe(false);

    const rejected = await executeWhitelistedQuery({ fn: 'executeSql' });
    expect(rejected.success).toBe(false);
    expect(rejected.error).toContain('whitelist');

    const allowanceRes = await executeWhitelistedQuery({ fn: 'allowanceRemaining' });
    expect(allowanceRes.success).toBe(true);
    expect(allowanceRes.answer).toContain('6000 remaining');

    const focusRes = await executeWhitelistedQuery({ fn: 'focusTimeThisWeek' });
    expect(focusRes.success).toBe(true);
    expect(focusRes.answer).toContain('1h 0m');
  });
});
