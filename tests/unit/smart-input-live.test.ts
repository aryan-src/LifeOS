import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';

const liveMocks = vi.hoisted(() => ({
  getAuthenticatedUser: vi.fn(),
  createClient: vi.fn(),
  fetchSmartInputContext: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: liveMocks.createClient,
}));

vi.mock('@/lib/supabase/dev-auth', () => ({
  getAuthenticatedUser: liveMocks.getAuthenticatedUser,
}));

vi.mock('@/lib/smart-input/server-context', () => ({
  fetchSmartInputContext: liveMocks.fetchSmartInputContext,
}));

import { POST as smartInputPost } from '@/app/api/smart-input/route';
import { resetSmartInputRateLimitForTests } from '@/lib/smart-input/rate-limit';

function loadEnvLocalIfUnset() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

const LIVE_ENABLED = process.env.RUN_LIVE_GEMINI === '1';

describe.skipIf(!LIVE_ENABLED)('Live Gemini API /api/smart-input Verification', () => {
  beforeAll(() => {
    loadEnvLocalIfUnset();
    resetSmartInputRateLimitForTests();
    liveMocks.createClient.mockResolvedValue({});
    liveMocks.getAuthenticatedUser.mockResolvedValue({
      user: { id: 'live-test-user-1111' },
      isBypass: false,
    });
    liveMocks.fetchSmartInputContext.mockResolvedValue({
      todayDate: '2026-12-04',
      yesterdayDate: '2026-12-03',
      tomorrowDate: '2026-12-05',
      dayAfterTomorrowDate: '2026-12-06',
      weekdayName: 'Friday',
      currentTimeIST: '14:45',
      categories: [
        { id: '11111111-1111-4111-8111-111111111111', name: 'Vegetable' },
        { id: '22222222-2222-4222-8222-222222222222', name: 'Food & Canteen' },
        { id: '33333333-3333-4333-8333-333333333333', name: 'Transport & Commute' },
      ],
      habits: [{ id: '44444444-4444-4444-8444-444444444444', name: 'Gym', extra: null }],
      projects: [{ id: '55555555-5555-4555-8555-555555555555', name: 'Portfolio' }],
      assignments: [
        {
          id: '66666666-6666-4666-8666-666666666666',
          name: 'ER Diagram Lab',
          extra: 'DBMS',
        },
      ],
      tasks: [],
    });
  });

  const liveCases = [
    {
      input: '500 ki vegetable/sabji li',
      assert: (intents: Array<{ type: string; fields: Record<string, unknown> }>) => {
        expect(intents[0]?.type).toBe('expense');
        expect(intents[0]?.fields.amount).toBe(500);
      },
    },
    {
      input: 'chai 20 aur samosa 15',
      assert: (intents: Array<{ type: string; fields: Record<string, unknown> }>) => {
        expect(intents.length).toBeGreaterThanOrEqual(2);
        expect(intents[0]?.type).toBe('expense');
        expect(intents[0]?.fields.amount).toBe(20);
        expect(intents[1]?.type).toBe('expense');
        expect(intents[1]?.fields.amount).toBe(15);
      },
    },
    {
      input: 'dbms assignment kal tak submit karna hai',
      assert: (intents: Array<{ type: string; fields: Record<string, unknown> }>) => {
        expect(intents[0]?.type).toBe('assignment');
        expect(intents[0]?.fields.dueDate).toBe('2026-12-05');
      },
    },
    {
      input: 'gym kiya aaj',
      assert: (intents: Array<{ type: string; fields: Record<string, unknown> }>) => {
        expect(intents[0]?.type).toBe('habit_checkin');
        expect(String(intents[0]?.fields.habit || '').toLowerCase()).toContain('gym');
      },
    },
    {
      input: '2 ghante wireframes pe focus kiya',
      assert: (intents: Array<{ type: string; fields: Record<string, unknown> }>) => {
        expect(intents[0]?.type).toBe('focus_log');
        expect(intents[0]?.fields.minutes).toBe(120);
      },
    },
    {
      input: 'aaj java ke notes banane hai',
      assert: (intents: Array<{ type: string; fields: Record<string, unknown> }>) => {
        expect(['task', 'idea']).toContain(intents[0]?.type);
      },
    },
    {
      input: 'assignments kholo',
      assert: (intents: Array<{ type: string; fields: Record<string, unknown> }>) => {
        expect(intents[0]?.type).toBe('navigate');
        expect(intents[0]?.fields.target).toBe('assignments');
      },
    },
    {
      input: 'asdf qwe',
      assert: (intents: Array<{ type: string; fields: Record<string, unknown> }>) => {
        expect(intents[0]?.type).toBe('unknown');
      },
    },
  ];

  for (const testCase of liveCases) {
    it(
      `parses live input: "${testCase.input}"`,
      async () => {
        const res = await smartInputPost(
          new Request('http://localhost/api/smart-input', {
            method: 'POST',
            body: JSON.stringify({ input: testCase.input }),
          })
        );
        const json = await res.json();
        console.log(`[LIVE_CASE] "${testCase.input}" => status=${res.status}`, JSON.stringify(json.intents));
        expect(res.status).toBe(200);
        expect(json.reason).toBeUndefined();
        expect(Array.isArray(json.intents)).toBe(true);
        testCase.assert(json.intents);
      },
      25000
    );
  }
});
