import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  NoteAutosaveController,
  isDraftMeaningfullyEmpty,
  type NoteSaveResult,
  type NoteSaveStatus,
} from '../../src/lib/notes/autosave';
import {
  normalizeTag,
  addTagToList,
  removeLastTagOnBackspace,
  filterTagSuggestions,
} from '../../src/lib/notes/tags';

describe('NoteAutosaveController', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('discards empty drafts silently without calling createNote', async () => {
    const createNote = vi.fn<() => Promise<NoteSaveResult>>();
    const updateNote = vi.fn<() => Promise<NoteSaveResult>>();
    const onStatus = vi.fn<(status: NoteSaveStatus) => void>();

    const controller = new NoteAutosaveController(
      { id: null, title: '', content: '', tags: [] },
      {
        createNote,
        updateNote,
        onStatusChange: onStatus,
      }
    );

    controller.updateDraft({
      title: '   ',
      content: '\n  ',
      tags: [],
    });

    await vi.advanceTimersByTimeAsync(900);

    expect(createNote).not.toHaveBeenCalled();
    expect(updateNote).not.toHaveBeenCalled();
    expect(
      isDraftMeaningfullyEmpty({ id: null, title: '  ', content: '', tags: [] })
    ).toBe(true);
    controller.dispose();
  });

  it('creates a new note exactly once on rapid keystrokes, then updates with server id', async () => {
    let resolveCreate: ((val: NoteSaveResult) => void) | null = null;
    const createNote = vi.fn().mockImplementation(
      () =>
        new Promise<NoteSaveResult>((resolve) => {
          resolveCreate = resolve;
        })
    );
    const updateNote = vi
      .fn()
      .mockResolvedValue({ success: true, noteId: 'server-1' } satisfies NoteSaveResult);
    const statuses: NoteSaveStatus[] = [];

    const controller = new NoteAutosaveController(
      { id: null, title: '', content: '', tags: [] },
      {
        createNote,
        updateNote,
        onStatusChange: (s) => statuses.push(s),
      }
    );

    // Simulate rapid typing before debounce fires
    controller.updateDraft({ title: 'H', content: '', tags: [] });
    await vi.advanceTimersByTimeAsync(300);
    controller.updateDraft({ title: 'Hello', content: '', tags: [] });
    await vi.advanceTimersByTimeAsync(800);

    expect(createNote).toHaveBeenCalledTimes(1);
    expect(createNote).toHaveBeenCalledWith({
      id: null,
      title: 'Hello',
      content: '',
      tags: [],
    });

    // Type more while createNote is still in-flight
    controller.updateDraft({ title: 'Hello', content: 'World', tags: ['idea'] });

    // Resolve createNote
    resolveCreate!({ success: true, noteId: 'server-1' });
    await vi.runAllTimersAsync();

    // Should NEVER call createNote a second time; follow-up edit goes to updateNote
    expect(createNote).toHaveBeenCalledTimes(1);
    expect(controller.getNoteId()).toBe('server-1');
    expect(updateNote).toHaveBeenCalledWith('server-1', {
      id: 'server-1',
      title: 'Hello',
      content: 'World',
      tags: ['idea'],
    });
    expect(statuses).toContain('saving');
    expect(statuses[statuses.length - 1]).toBe('saved');

    controller.dispose();
  });

  it('flushes pending edits immediately when switching notes', async () => {
    const createNote = vi.fn();
    const updateNote = vi
      .fn()
      .mockResolvedValue({ success: true, noteId: 'n-1' } satisfies NoteSaveResult);

    const controller = new NoteAutosaveController(
      { id: 'n-1', title: 'Initial', content: '', tags: [] },
      {
        createNote,
        updateNote,
      }
    );

    controller.updateDraft({
      title: 'Updated title',
      content: 'Body',
      tags: [],
    });

    // Flush immediately before 800ms timer fires
    const result = await controller.flush();

    expect(result).toEqual({ discarded: false, saved: true, noteId: 'n-1' });
    expect(updateNote).toHaveBeenCalledTimes(1);
    expect(updateNote).toHaveBeenCalledWith('n-1', {
      id: 'n-1',
      title: 'Updated title',
      content: 'Body',
      tags: [],
    });

    controller.dispose();
  });

  it('enters error state and allows manual retry preserving draft', async () => {
    const createNote = vi.fn();
    const updateNote = vi
      .fn()
      .mockResolvedValueOnce({ success: false, error: 'Network down' } satisfies NoteSaveResult)
      .mockResolvedValueOnce({ success: true, noteId: 'n-1' } satisfies NoteSaveResult);

    const statuses: NoteSaveStatus[] = [];
    const controller = new NoteAutosaveController(
      { id: 'n-1', title: 'Draft', content: '', tags: [] },
      {
        createNote,
        updateNote,
        onStatusChange: (s) => statuses.push(s),
      }
    );

    controller.updateDraft({
      title: 'Draft',
      content: 'Preserved content',
      tags: [],
    });

    await vi.advanceTimersByTimeAsync(800);
    expect(statuses[statuses.length - 1]).toBe('error');

    await controller.retry();
    expect(updateNote).toHaveBeenCalledTimes(2);
    expect(statuses[statuses.length - 1]).toBe('saved');

    controller.dispose();
  });
});

describe('Tag helpers', () => {
  it('normalizes tags and prevents case-insensitive duplicates', () => {
    expect(normalizeTag('  #Engineering  ')).toBe('engineering');
    expect(addTagToList(['design'], '#Design')).toEqual({
      nextTags: ['design'],
      added: [],
    });
    expect(addTagToList(['design'], '  Product  ')).toEqual({
      nextTags: ['design', 'product'],
      added: ['product'],
    });
  });

  it('removes last tag on backspace when input is empty', () => {
    expect(removeLastTagOnBackspace(['a', 'b'], '')).toEqual({
      nextTags: ['a'],
      removed: 'b',
    });
    expect(removeLastTagOnBackspace(['a', 'b'], 'x')).toEqual({
      nextTags: ['a', 'b'],
      removed: null,
    });
  });

  it('filters suggestions excluding already selected tags', () => {
    expect(
      filterTagSuggestions('d', ['design', 'eng', 'deep-work'], ['design'])
    ).toEqual(['deep-work']);
  });
});
