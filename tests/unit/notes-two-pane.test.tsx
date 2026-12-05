import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { NotesGrid } from '../../src/components/notes/notes-grid';
import type { NoteWithProject } from '../../src/lib/actions/notes';

vi.mock('@/lib/actions/notes', () => ({
  togglePinNote: vi.fn().mockResolvedValue({ success: true }),
  deleteNote: vi.fn().mockResolvedValue({ success: true }),
  promoteNoteToProject: vi.fn().mockResolvedValue({ success: true }),
  createNote: vi.fn().mockResolvedValue({ success: true }),
  saveNoteRecord: vi.fn().mockResolvedValue({ success: true }),
  updateNoteRecord: vi.fn().mockResolvedValue({ success: true }),
}));

const sampleNotes: NoteWithProject[] = [
  {
    id: 'note-1',
    user_id: 'user-1',
    title: 'LifeOS Animation',
    content: 'add things in bubble then add pop animation',
    tags: ['general'],
    is_pinned: true,
    is_archived: false,
    project_id: null,
    created_at: '2026-12-02T14:40:00Z',
    updated_at: '2026-12-02T14:40:00Z',
    project: null,
  },
  {
    id: 'note-2',
    user_id: 'user-1',
    title: 'Tactile Architecture & Paper UI Design Principles',
    content:
      'Restraint versus flat sterility: anchoring spatial orientation with warm paper textures, typographic hierarchy, and discrete hairline structures devoid of excessive blurs.',
    tags: ['architecture'],
    is_pinned: false,
    is_archived: false,
    project_id: 'proj-1',
    created_at: '2026-11-17T10:00:00Z',
    updated_at: '2026-11-17T10:00:00Z',
    project: {
      id: 'proj-1',
      title: 'Design System',
      slug: 'design-system',
    },
  },
];

describe('Notes Two-Pane Master-Detail View', () => {
  it('renders two-column Stitch split layout with active card, peach badge, action pill, and promote banner', () => {
    const html = renderToString(<NotesGrid initialNotes={sampleNotes} />).replace(
      /<!--.*?-->/g,
      ''
    );

    // Search sage bar + tag filter pills
    expect(html).toContain('Search note content, titles, or tags...');
    expect(html).toContain('⌘ /');
    expect(html).toContain('All Notes (2)');
    expect(html).toContain('#general (1)');
    expect(html).toContain('#architecture (1)');

    // Left sidebar (md:col-span-4) containing search, filters, & selected peach badge
    expect(html).toContain('md:col-span-4');
    expect(html).toContain('data-selected="true"');
    expect(html).toContain('data-purpose="notes-peach-badge"');
    expect(html).toContain('LifeOS Animation');
    expect(html).toContain('Tactile Architecture');

    // Right column inline editor (md:col-span-8) + action pill (no bottom promote banner)
    expect(html).toContain('md:col-span-8');
    expect(html).toContain('data-purpose="notes-action-pill"');
    expect(html).toContain('title="Promote to project"');
    expect(html).toContain('data-purpose="notes-inline-title"');
    expect(html).toContain('data-purpose="notes-inline-body"');
    expect(html).toContain('data-purpose="notes-save-status"');
    expect(html).not.toContain('Ready to start on this note?');
    expect(html).not.toContain('Create New Note');
  });

  it('renders linked project badge when note is promoted', () => {
    const html = renderToString(
      <NotesGrid initialNotes={[sampleNotes[1]]} />
    ).replace(/<!--.*?-->/g, '');

    expect(html).toContain('#design-system');
    expect(html).toContain('Tactile Architecture');
  });
});
