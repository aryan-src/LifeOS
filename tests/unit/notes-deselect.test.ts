import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  DESELECT_PROTECTED_SELECTOR,
  flushAndDeselect,
  shouldDeselectOnPointerDown,
  type PointerTargetLike,
  type StageContainerLike,
} from '../../src/lib/notes/deselect';
import { NoteAutosaveController } from '../../src/lib/notes/autosave';

function makeTarget(matchedSelectors: string[]): PointerTargetLike {
  return {
    closest: (selector: string) => {
      const tokens = selector.split(',').map((s) => s.trim());
      return matchedSelectors.some((m) => tokens.includes(m)) ? {} : null;
    },
  };
}

const insideStage: StageContainerLike = {
  contains: () => true,
};

const outsideStage: StageContainerLike = {
  contains: () => false,
};

describe('shouldDeselectOnPointerDown', () => {
  it('deselects when clicking empty background inside notes-stage', () => {
    const emptyBackground = makeTarget([]);
    expect(shouldDeselectOnPointerDown(emptyBackground, insideStage, false)).toBe(true);
  });

  it('does NOT deselect when clicking inside the editor pane', () => {
    const editorPadding = makeTarget(['[data-note-pane]']);
    expect(shouldDeselectOnPointerDown(editorPadding, insideStage, false)).toBe(false);
  });

  it('does NOT deselect when clicking a note card', () => {
    const noteCard = makeTarget(['[data-note-card]']);
    expect(shouldDeselectOnPointerDown(noteCard, insideStage, false)).toBe(false);
  });

  it('does NOT deselect when clicking buttons, inputs, autocomplete dropdown, or undo toast', () => {
    expect(
      shouldDeselectOnPointerDown(makeTarget(['button']), insideStage, false)
    ).toBe(false);
    expect(
      shouldDeselectOnPointerDown(makeTarget(['input']), insideStage, false)
    ).toBe(false);
    expect(
      shouldDeselectOnPointerDown(makeTarget(['[role="listbox"]']), insideStage, false)
    ).toBe(false);
    expect(
      shouldDeselectOnPointerDown(makeTarget(['[data-keep-selection]']), insideStage, false)
    ).toBe(false);
    expect(
      shouldDeselectOnPointerDown(makeTarget(['[role="dialog"]']), insideStage, false)
    ).toBe(false);
    expect(DESELECT_PROTECTED_SELECTOR).toContain('[data-note-pane]');
    expect(DESELECT_PROTECTED_SELECTOR).toContain('[data-note-card]');
    expect(DESELECT_PROTECTED_SELECTOR).toContain('[data-keep-selection]');
  });

  it('does NOT deselect when clicking header, sidebar, smart input bar, or portals outside stage', () => {
    const sidebarOrHeader = makeTarget([]);
    expect(shouldDeselectOnPointerDown(sidebarOrHeader, outsideStage, false)).toBe(false);
  });

  it('does NOT deselect on mobile viewports (<768px)', () => {
    const emptyBackground = makeTarget([]);
    expect(shouldDeselectOnPointerDown(emptyBackground, insideStage, true)).toBe(false);
  });

  it('does NOT deselect when a drag starts inside the editor and ends outside', () => {
    // Deselect decision is evaluated strictly on pointerdown at drag start.
    const dragStartInsidePane = makeTarget(['[data-note-pane]']);
    expect(shouldDeselectOnPointerDown(dragStartInsidePane, insideStage, false)).toBe(
      false
    );
  });
});

describe('flushAndDeselect with NoteAutosaveController', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('flushes pending typed text before clearing selection so nothing is lost', async () => {
    const createNote = vi.fn().mockResolvedValue({ success: true, noteId: 'new-1' });
    const updateNote = vi.fn().mockResolvedValue({ success: true, noteId: 'n-1' });
    const ctrl = new NoteAutosaveController(
      { id: 'n-1', title: 'Old', content: '', tags: [] },
      { createNote, updateNote }
    );

    ctrl.updateDraft({ title: 'Old', content: 'Unsaved typed text', tags: [] });

    const events: string[] = [];
    await flushAndDeselect({
      hasActiveSelection: true,
      flushCurrent: async () => {
        await ctrl.flush();
        events.push('flushed');
      },
      clearSelection: () => {
        events.push('cleared');
      },
    });

    expect(updateNote).toHaveBeenCalledTimes(1);
    expect(updateNote).toHaveBeenCalledWith('n-1', {
      id: 'n-1',
      title: 'Old',
      content: 'Unsaved typed text',
      tags: [],
    });
    expect(events).toEqual(['flushed', 'cleared']);
    ctrl.dispose();
  });

  it('discards an empty unsaved draft silently on deselect', async () => {
    const createNote = vi.fn();
    const updateNote = vi.fn();
    const ctrl = new NoteAutosaveController(
      { id: null, title: '', content: '', tags: [] },
      { createNote, updateNote }
    );

    ctrl.updateDraft({ title: '   ', content: '', tags: [] });

    let cleared = false;
    await flushAndDeselect({
      hasActiveSelection: true,
      flushCurrent: async () => {
        const res = await ctrl.flush();
        expect(res.discarded).toBe(true);
      },
      clearSelection: () => {
        cleared = true;
      },
    });

    expect(createNote).not.toHaveBeenCalled();
    expect(cleared).toBe(true);
    ctrl.dispose();
  });
});
