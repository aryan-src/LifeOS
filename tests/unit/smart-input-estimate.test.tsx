import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';

const smartMocks = vi.hoisted(() => ({
  generateContent: vi.fn(),
  getAuthenticatedUser: vi.fn(),
  createClient: vi.fn(),
  createTask: vi.fn(),
  createAssignment: vi.fn(),
  updateAssignment: vi.fn(),
}));

vi.mock('@google/genai', async () => {
  const actual = await vi.importActual<typeof import('@google/genai')>('@google/genai');
  class MockGoogleGenAI {
    models = {
      generateContent: smartMocks.generateContent,
    };
  }
  return {
    ...actual,
    GoogleGenAI: MockGoogleGenAI,
  };
});

vi.mock('@/lib/supabase/server', () => ({
  createClient: smartMocks.createClient,
}));

vi.mock('@/lib/supabase/dev-auth', () => ({
  DEV_BYPASS_MUTATION_ERROR: 'Signed out',
  getAuthenticatedUser: smartMocks.getAuthenticatedUser,
}));

vi.mock('@/lib/actions/tasks', () => ({
  createTask: smartMocks.createTask,
  deleteTask: vi.fn(),
  getTasks: vi.fn(async () => []),
}));

vi.mock('@/lib/actions/assignments', () => ({
  createAssignment: smartMocks.createAssignment,
  deleteAssignment: vi.fn(),
  updateAssignment: smartMocks.updateAssignment,
}));

vi.mock('@/lib/actions/finances', () => ({
  getCategories: vi.fn(async () => []),
  createCategory: vi.fn(),
  createTransaction: vi.fn(),
  deleteTransaction: vi.fn(),
}));

vi.mock('@/lib/actions/habits', () => ({
  getHabits: vi.fn(async () => []),
  createHabit: vi.fn(),
  deleteHabit: vi.fn(),
  toggleHabitLog: vi.fn(),
}));

vi.mock('@/lib/actions/projects', () => ({
  getProjectsWithMetrics: vi.fn(async () => []),
  createProject: vi.fn(),
  deleteProject: vi.fn(),
  updateProject: vi.fn(),
}));

import { parseSmartInputWithGemini, SmartInputParseError } from '@/lib/smart-input/gemini';
import { parseGeminiStructuredResponse, SMART_INPUT_MAX_LENGTH, smartInputRequestSchema } from '@/lib/smart-input/schema';
import { commitSmartIntents } from '@/lib/actions/smart-input';
import { SmartInputRow } from '@/components/navigation/smart-input-row';
import type { SmartInputClientContext } from '@/lib/smart-input/types';

const PROMPT_CONTEXT = {
  todayDate: '2026-12-05',
  yesterdayDate: '2026-12-04',
  tomorrowDate: '2026-12-06',
  dayAfterTomorrowDate: '2026-12-07',
  weekdayName: 'Saturday',
  currentTimeIST: '08:30',
  categories: [{ id: '11111111-1111-4111-8111-111111111111', name: 'Food & Canteen' }],
  habits: [],
  projects: [],
  assignments: [],
  tasks: [],
};

const ROW_CONTEXT: SmartInputClientContext = {
  todayDate: '2026-12-05',
  categories: [],
  habits: [],
  projects: [],
  assignments: [],
  tasks: [],
};

describe('Smart Input estimated_minutes extraction, schema, UI, and commit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GEMINI_API_KEY = 'test-gemini-key-placeholder';
    smartMocks.createClient.mockResolvedValue({
      from: vi.fn(),
    });
    smartMocks.getAuthenticatedUser.mockResolvedValue({
      user: { id: 'user-1' },
      isBypass: false,
    });
  });

  it('prompts Gemini for English/Hindi/Hinglish and extracts estimated_minutes without inventing durations', async () => {
    smartMocks.generateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        intents: [
          {
            type: 'task',
            confidence: 0.94,
            fields: { title: 'Essay', estimated_minutes: 180 },
            missing: [],
          },
        ],
      }),
    });

    const englishRes = await parseSmartInputWithGemini('essay, about 3 hours', PROMPT_CONTEXT);
    expect(englishRes.intents[0]?.type).toBe('task');
    expect(englishRes.intents[0]?.fields.estimated_minutes).toBe(180);

    const callConfig = smartMocks.generateContent.mock.calls[0]?.[0]?.config;
    const systemInstruction = String(callConfig?.systemInstruction || '');
    expect(systemInstruction).toContain('English');
    expect(systemInstruction).toContain('Hindi');
    expect(systemInstruction).toContain('Hinglish');
    expect(systemInstruction).toContain('NEVER invent');

    smartMocks.generateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        intents: [
          {
            type: 'assignment',
            confidence: 0.92,
            fields: { title: 'Essay', course: 'English', dueDate: '2026-12-06', estimated_minutes: 180 },
            missing: [],
          },
        ],
      }),
    });

    const hinglishRes = await parseSmartInputWithGemini('essay ke liye 3 ghante', PROMPT_CONTEXT);
    expect(hinglishRes.intents[0]?.type).toBe('assignment');
    expect(hinglishRes.intents[0]?.fields.estimated_minutes).toBe(180);

    smartMocks.generateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        intents: [
          {
            type: 'task',
            confidence: 0.91,
            fields: { title: 'Call mom', estimated_minutes: null },
            missing: [],
          },
        ],
      }),
    });

    const unstatedRes = await parseSmartInputWithGemini('call mom', PROMPT_CONTEXT);
    expect(unstatedRes.intents[0]?.fields.estimated_minutes).toBeNull();
    expect(unstatedRes.intents[0]?.missing).not.toContain('estimated_minutes');
  });

  it('nulls out-of-range ints and rejects non-integer estimated_minutes while preserving legacy fallback and 300-char limit', async () => {
    expect(SMART_INPUT_MAX_LENGTH).toBe(300);
    expect(smartInputRequestSchema.safeParse({ input: 'x'.repeat(300) }).success).toBe(true);
    expect(smartInputRequestSchema.safeParse({ input: 'x'.repeat(301) }).success).toBe(false);

    // Out-of-range integer -> safely nulled by sanitizer without fabricating minutes
    smartMocks.generateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        intents: [
          {
            type: 'task',
            confidence: 0.9,
            fields: { title: 'Quick ping', estimated_minutes: 2 },
            missing: [],
          },
          {
            type: 'assignment',
            confidence: 0.9,
            fields: { title: 'Huge thesis', dueDate: '2026-12-10', estimated_minutes: 2000 },
            missing: [],
          },
        ],
      }),
    });
    const outOfRangeRes = await parseSmartInputWithGemini('quick ping 2m and thesis 2000m', PROMPT_CONTEXT);
    expect(outOfRangeRes.intents[0]?.fields.estimated_minutes).toBeNull();
    expect(outOfRangeRes.intents[1]?.fields.estimated_minutes).toBeNull();

    // Non-integer / invalid type -> rejected by Zod schema
    smartMocks.generateContent.mockResolvedValue({
      text: JSON.stringify({
        intents: [
          {
            type: 'task',
            confidence: 0.9,
            fields: { title: 'Lab report', estimated_minutes: 45.5 },
            missing: [],
          },
        ],
      }),
    });
    await expect(parseSmartInputWithGemini('lab report', PROMPT_CONTEXT)).rejects.toBeInstanceOf(
      SmartInputParseError
    );

    // Legacy single-intent fallback still works cleanly (with and without estimated_minutes)
    const legacyNoEstimate = parseGeminiStructuredResponse({
      type: 'task',
      confidence: 0.91,
      fields: { title: 'Buy notebook' },
      missing: [],
    });
    expect(legacyNoEstimate.success).toBe(true);
    if (legacyNoEstimate.success) {
      expect(legacyNoEstimate.usedFallback).toBe(true);
      expect(legacyNoEstimate.data.intents[0]?.fields.estimated_minutes).toBeUndefined();
    }
  });

  it('renders estimate preview chip in SmartInputRow only when set and passes estimated_minutes to create actions', async () => {
    const htmlWithEstimate = renderToString(
      <SmartInputRow
        intent={{
          id: 't-1',
          type: 'task',
          confidence: 0.94,
          fields: { title: 'Essay', estimated_minutes: 180 },
          missing: [],
        }}
        context={ROW_CONTEXT}
        rawInput="essay, about 3 hours"
        onUpdate={vi.fn()}
        onRemove={vi.fn()}
        onSaveUnknownAs={vi.fn()}
      />
    );
    expect(htmlWithEstimate).toContain('data-testid="smart-estimate-chip"');
    expect(htmlWithEstimate).toContain('3h');

    const htmlWithoutEstimate = renderToString(
      <SmartInputRow
        intent={{
          id: 't-2',
          type: 'task',
          confidence: 0.92,
          fields: { title: 'Call mom', estimated_minutes: null },
          missing: [],
        }}
        context={ROW_CONTEXT}
        rawInput="call mom"
        onUpdate={vi.fn()}
        onRemove={vi.fn()}
        onSaveUnknownAs={vi.fn()}
      />
    );
    expect(htmlWithoutEstimate).not.toContain('data-testid="smart-estimate-chip"');

    smartMocks.createTask.mockResolvedValue({ success: true, data: { id: 'task-99' } });
    smartMocks.createAssignment.mockResolvedValue({ success: true, data: { id: 'assign-99' } });

    const commitRes = await commitSmartIntents([
      {
        id: 't-1',
        type: 'task',
        confidence: 0.94,
        fields: { title: 'Essay', estimated_minutes: 180 },
        missing: [],
      },
      {
        id: 'a-1',
        type: 'assignment',
        confidence: 0.93,
        fields: { title: 'Lab report', course: 'Physics', dueDate: '2026-12-08', estimated_minutes: 90 },
        missing: [],
      },
    ]);

    expect(commitRes.success).toBe(true);
    const taskFd = smartMocks.createTask.mock.calls[0]?.[1] as FormData;
    expect(taskFd.get('estimated_minutes')).toBe('180');
    expect(smartMocks.createAssignment).toHaveBeenCalledWith({
      title: 'Lab report',
      subject: 'Physics',
      due_date: '2026-12-08',
      status: 'not_started',
      estimated_minutes: 90,
    });

    const invalidCommit = await commitSmartIntents([
      {
        id: 't-bad',
        type: 'task',
        confidence: 0.9,
        fields: { title: 'Bad task', estimated_minutes: 2 },
        missing: [],
      },
    ]);
    expect(invalidCommit.success).toBe(false);
    expect(smartMocks.createTask).toHaveBeenCalledTimes(1);
  });
});
