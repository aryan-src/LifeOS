import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { NotesGrid } from '../../src/components/notes/notes-grid';

vi.mock('@/lib/actions/notes', () => ({
  togglePinNote: vi.fn().mockResolvedValue({ success: true }),
  deleteNote: vi.fn().mockResolvedValue({ success: true }),
  promoteNoteToProject: vi.fn().mockResolvedValue({ success: true }),
  createNote: vi.fn().mockResolvedValue({ success: true }),
  saveNoteRecord: vi.fn().mockResolvedValue({ success: true }),
  updateNoteRecord: vi.fn().mockResolvedValue({ success: true }),
}));

describe('Stitch NotesGrid Screen', () => {
  it('renders Playfair Display title, pill actions, sage search bar, and calm empty state', () => {
    const html = renderToString(<NotesGrid initialNotes={[]} />).replace(/<!--.*?-->/g, '');

    expect(html).toContain('font-serif text-page-title');
    expect(html).toContain('Notes');
    expect(html).not.toContain('Quick notes');
    expect(html).toContain('New note');
    expect(html).toContain('All Notes (0)');
    expect(html).toContain('Select a note to view or edit');
    expect(html).not.toContain('Create New Note');
    expect(html).not.toContain('material-symbols-outlined');
    expect(html).not.toContain('Topics:');
  });

  it('renders derived tag filter pills and selected note inspector when notes are present', () => {
    const html = renderToString(
      <NotesGrid
        initialNotes={[
          {
            id: 'n-1',
            user_id: 'u-1',
            title: 'Caching strategy',
            content: 'Use stale-while-revalidate',
            tags: ['engineering'],
            is_pinned: true,
            is_archived: false,
            project_id: null,
            created_at: '2026-11-18T00:00:00Z',
            updated_at: '2026-11-18T00:00:00Z',
            project: null,
          },
        ]}
      />
    ).replace(/<!--.*?-->/g, '');

    expect(html).toContain('All Notes (1)');
    expect(html).toContain('#engineering (1)');
    expect(html).toContain('Caching strategy');
    expect(html).toContain('Use stale-while-revalidate');
    expect(html).toContain('aria-label="Pinned note"');
  });
});
