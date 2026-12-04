'use client';

import React, { useState, useEffect, useMemo, useRef, useTransition } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Folder,
  PenSquare,
  Pin,
  Plus,
  Rocket,
  Search,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { PageTitle } from '@/components/ui/page-title';
import { DeskJotter } from './desk-jotter';
import './notes-viewport.css';
import {
  togglePinNote,
  deleteNote,
  promoteNoteToProject,
  createNote,
  type NoteWithProject,
} from '@/lib/actions/notes';

interface NotesGridProps {
  initialNotes: NoteWithProject[];
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

function formatNoteDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    if (isToday) {
      const hours = d.getHours() % 12 || 12;
      const mins = String(d.getMinutes()).padStart(2, '0');
      const ampm = d.getHours() >= 12 ? 'PM' : 'AM';
      return `Today ${hours}:${mins} ${ampm}`;
    }
    const month = d.toLocaleString('en-US', { month: 'short' });
    const day = d.getDate();
    return `${month} ${day}`;
  } catch {
    return isoString.slice(0, 10);
  }
}

function normalizeNoteTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return [];
  return tags
    .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
    .map((t) => t.trim().replace(/^#/, ''));
}

export function NotesGrid({ initialNotes }: NotesGridProps) {
  const [notes, setNotes] = useState<NoteWithProject[]>(initialNotes);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    initialNotes.length > 0 ? initialNotes[0].id : null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJotter, setShowJotter] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Desk pad state
  const [deskPadContent, setDeskPadContent] = useState('');
  const [isAppendingDeskPad, setIsAppendingDeskPad] = useState(false);

  // Promotion state
  const [selectedNoteForPromotion, setSelectedNoteForPromotion] =
    useState<NoteWithProject | null>(null);
  const [isPromoting, setIsPromoting] = useState(false);
  const [promotionResult, setPromotionResult] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    setNotes(initialNotes);
    if (initialNotes.length > 0) {
      setSelectedNoteId((prev) =>
        prev && initialNotes.some((n) => n.id === prev) ? prev : initialNotes[0].id
      );
    } else {
      setSelectedNoteId(null);
    }
  }, [initialNotes]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('lifeos_desk_jotter');
      if (saved) setDeskPadContent(saved);
    } catch {
      // ignore localStorage access failures
    }
  }, []);

  // Keyboard shortcut: Cmd+/ or Ctrl+/ focuses notes search input
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === '/') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleDeskPadChange = (val: string) => {
    setDeskPadContent(val);
    try {
      localStorage.setItem('lifeos_desk_jotter', val);
    } catch {
      // ignore localStorage write failures
    }
  };

  const handleAppendDeskPadToVault = async () => {
    if (!deskPadContent.trim() || isAppendingDeskPad) return;
    setIsAppendingDeskPad(true);
    try {
      const trimmed = deskPadContent.trim();
      const title = trimmed.split('\n')[0].slice(0, 60) || 'Desk Jotter Capture';
      const formData = new FormData();
      formData.append('title', title);
      formData.append('content', trimmed);
      formData.append('tags', 'scratchpad');

      const res = await createNote(null, formData);
      if (res.success) {
        if (res.data) {
          const created: NoteWithProject = { ...res.data, project: null };
          setNotes((prev) => [created, ...prev]);
          setSelectedNoteId(created.id);
        }
        setDeskPadContent('');
        try {
          localStorage.removeItem('lifeos_desk_jotter');
        } catch {
          // ignore
        }
      } else {
        setErrorMessage(res.error || 'Failed to save note.');
      }
    } finally {
      setIsAppendingDeskPad(false);
    }
  };

  const handleTogglePin = async (id: string, isPinned: boolean) => {
    setErrorMessage(null);
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_pinned: isPinned } : n))
    );
    const res = await togglePinNote(id, isPinned);
    if (!res.success) {
      setErrorMessage(res.error || 'Failed to update note pin.');
      setNotes(initialNotes);
    }
  };

  const handleDelete = async (id: string) => {
    setErrorMessage(null);
    const remaining = notes.filter((n) => n.id !== id);
    setNotes(remaining);
    if (selectedNoteId === id) {
      setSelectedNoteId(remaining.length > 0 ? remaining[0].id : null);
      setIsMobileDetailOpen(false);
    }
    const res = await deleteNote(id);
    if (!res.success) {
      setErrorMessage(res.error || 'Failed to delete note.');
      setNotes(initialNotes);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsCreating(true);
    setErrorMessage(null);

    const formData = new FormData(e.currentTarget);
    const title = (formData.get('title') as string)?.trim();
    const content = (formData.get('content') as string)?.trim();
    const tagsRaw = (formData.get('tags') as string)?.trim();
    if (!tagsRaw) {
      formData.set('tags', 'general');
    }

    if (!title && !content) {
      setIsCreating(false);
      return;
    }

    const res = await createNote(null, formData);
    setIsCreating(false);
    if (res.success) {
      if (res.data) {
        const created: NoteWithProject = { ...res.data, project: null };
        setNotes((prev) => [created, ...prev]);
        setSelectedNoteId(created.id);
      }
      setShowCreateModal(false);
    } else {
      setErrorMessage(res.error || 'Failed to capture note.');
    }
  };

  const handleConfirmPromotion = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedNoteForPromotion) return;

    setIsPromoting(true);
    setErrorMessage(null);
    setPromotionResult(null);

    const formData = new FormData(e.currentTarget);
    const title = (formData.get('title') as string) || selectedNoteForPromotion.title;
    const priority = parseInt((formData.get('priority') as string) || '2', 10);
    const budget = parseFloat((formData.get('budget') as string) || '0');

    const res = await promoteNoteToProject(selectedNoteForPromotion.id, {
      title,
      priority,
      budget: isNaN(budget) ? 0 : budget,
    });

    setIsPromoting(false);
    if (res.success && res.data) {
      const promoData = res.data;
      setNotes((prev) =>
        prev.map((n) =>
          n.id === selectedNoteForPromotion.id
            ? {
                ...n,
                project_id: promoData.project_id,
                project: {
                  id: promoData.project_id,
                  title,
                  slug: promoData.slug,
                },
              }
            : n
        )
      );
      setPromotionResult(
        `Promoted to #${promoData.slug} (${promoData.tasks_created} tasks extracted).`
      );
      setTimeout(() => {
        setSelectedNoteForPromotion(null);
        setPromotionResult(null);
      }, 2000);
    } else {
      setErrorMessage(res.error || 'Promotion failed.');
    }
  };

  // Derive unique tags cleanly for filter pills
  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const note of notes) {
      for (const tag of normalizeNoteTags(note.tags)) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [notes]);

  // Filter and keep pinned notes prioritized cleanly
  const filteredNotes = useMemo(() => {
    let result = [...notes];
    if (filterTag) {
      result = result.filter((n) => normalizeNoteTags(n.tags).includes(filterTag));
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          normalizeNoteTags(n.tags).some((t) => t.toLowerCase().includes(q))
      );
    }
    result.sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      const aTime = new Date(a.updated_at || a.created_at).getTime();
      const bTime = new Date(b.updated_at || b.created_at).getTime();
      return bTime - aTime;
    });
    return result;
  }, [notes, filterTag, searchQuery]);

  const selectedNote = useMemo(() => {
    if (filteredNotes.length === 0) return null;
    if (selectedNoteId) {
      const match = filteredNotes.find((n) => n.id === selectedNoteId);
      if (match) return match;
    }
    return filteredNotes[0] || null;
  }, [filteredNotes, selectedNoteId]);

  const totalCount = notes.length;

  return (
    <div
      data-purpose="notes-stage"
      className="mx-auto flex w-full max-w-[1440px] flex-col justify-start font-sans antialiased"
    >
      <div
        data-purpose="notes-viewport-container"
        className="flex w-full flex-col px-4 py-4 sm:px-6 lg:py-4 transition-colors"
      >
        <div
          className="flex flex-col gap-4 min-w-0"
          data-purpose="notes-two-pane-view"
        >
          {/* Page Header Row */}
          <section
            aria-label="Notes page header"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <PageTitle className="!text-[26px] !leading-[32px] lg:!text-[34px] lg:!leading-[42px] !font-bold !tracking-[-0.5px]">
              Notes
            </PageTitle>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-purpose="notes-quick-btn"
                aria-expanded={showJotter}
                onClick={() => setShowJotter((prev) => !prev)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full border font-sans text-[12px] leading-4 font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                <PenSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showJotter ? 'Hide quick notes' : 'Quick notes'}</span>
              </button>

              <button
                type="button"
                data-purpose="notes-new-btn"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full bg-primary text-on-primary font-sans text-[12px] leading-4 font-medium hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-opacity cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>New note</span>
              </button>
            </div>
          </section>

          {/* Error Banner */}
          {errorMessage && (
            <div className="flex items-center justify-between rounded-2xl border border-error/30 bg-error-container px-4 py-3 text-on-error-container">
              <div className="flex items-center gap-2 font-sans text-[13px] font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="font-mono text-[11px] font-medium hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Quick Notes / Desk Jotter Drawer */}
          {showJotter && (
            <div>
              <DeskJotter
                content={deskPadContent}
                onChange={handleDeskPadChange}
                onAppendToVault={handleAppendDeskPadToVault}
                isAppending={isAppendingDeskPad}
              />
            </div>
          )}

          {/* Two-Column Notes Workspace (Stitch 4 / 8 Split) */}
          <section
            aria-label="Notes workspace split view"
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
          >
            {/* Left Sidebar: Search, Filter Pills & Note List */}
            <aside
              aria-label="Notes list"
              className={`lg:col-span-4 flex flex-col gap-3 min-w-0 ${
                isMobileDetailOpen && totalCount > 0 ? 'hidden lg:flex' : 'flex'
              }`}
            >
              {/* Search Notes Sage Pill Bar */}
              <div
                aria-label="Search notes"
                data-purpose="notes-search-bar"
                className="w-full border rounded-full px-3 py-2 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Search
                    className="w-4 h-4 text-on-surface-variant shrink-0"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    data-purpose="notes-search-input"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search note content, titles, or tags..."
                    aria-label="Search note content, titles, or tags"
                    className="bg-transparent border-none p-0 w-full font-sans text-[13px] leading-[18px] text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none"
                  />
                </div>
                <span
                  className="font-mono text-[11px] leading-4 font-medium text-on-surface-variant shrink-0 select-none"
                  style={LINING_NUMS_STYLE}
                  aria-hidden="true"
                >
                  ⌘ /
                </span>
              </div>

              {/* Filter Tag Pills */}
              <div
                aria-label="Filter notes by tag"
                role="group"
                className="flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  data-purpose="notes-tag-pill"
                  data-active={filterTag === null ? 'true' : undefined}
                  onClick={() => {
                    startTransition(() => {
                      setFilterTag(null);
                    });
                  }}
                  className="border rounded-full px-3 py-1 font-mono text-[11px] leading-4 font-medium tabular-nums transition-opacity hover:opacity-90 cursor-pointer"
                  style={LINING_NUMS_STYLE}
                >
                  {`All Notes (${totalCount})`}
                </button>

                {tagCounts.map(([tag, count]) => (
                  <button
                    key={tag}
                    type="button"
                    data-purpose="notes-tag-pill"
                    data-active={filterTag === tag ? 'true' : undefined}
                    onClick={() => {
                      startTransition(() => {
                        setFilterTag(filterTag === tag ? null : tag);
                      });
                    }}
                    className="border rounded-full px-3 py-1 font-mono text-[11px] leading-4 font-medium tabular-nums transition-opacity hover:opacity-90 cursor-pointer"
                    style={LINING_NUMS_STYLE}
                  >
                    {`#${tag} (${count})`}
                  </button>
                ))}
              </div>

              {/* Note Cards List */}
              {totalCount === 0 ? (
                <div
                  data-purpose="notes-empty-surface"
                  className="border rounded-2xl p-6 text-center flex flex-col items-center gap-3 shadow-sm lg:hidden"
                >
                  <div
                    data-purpose="notes-empty-icon-circle"
                    className="w-10 h-10 rounded-full flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <StickyNote className="w-5 h-5" />
                  </div>
                  <div className="space-y-1 max-w-sm">
                    <p className="font-sans text-[14px] leading-5 font-medium text-on-surface">
                      No ideas captured yet.
                    </p>
                    <p className="font-sans text-[13px] leading-[18px] text-on-surface-variant">
                      Use the + New note button or Quick notes above to write down thoughts and ideas.
                    </p>
                  </div>
                  <button
                    type="button"
                    data-purpose="notes-new-btn"
                    onClick={() => setShowCreateModal(true)}
                    className="mt-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-sans text-[12px] leading-4 font-medium hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>New note</span>
                  </button>
                </div>
              ) : filteredNotes.length === 0 ? (
                <div
                  data-purpose="notes-empty-surface"
                  className="border rounded-2xl p-6 text-center flex flex-col items-center gap-2.5 shadow-sm"
                >
                  <p className="font-sans text-[13px] leading-[18px] text-on-surface-variant">
                    No notes match your filter or search query.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setFilterTag(null);
                    }}
                    className="font-sans text-[12px] leading-4 font-medium text-secondary hover:underline cursor-pointer"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {filteredNotes.map((note) => {
                    const isSelected = selectedNote?.id === note.id;
                    const normalizedTags = normalizeNoteTags(note.tags);
                    const firstTag = normalizedTags[0] || 'general';
                    const extraTagCount = Math.max(0, normalizedTags.length - 1);

                    return (
                      <article
                        key={note.id}
                        data-purpose="notes-stream-card"
                        data-selected={isSelected ? 'true' : undefined}
                        className="border rounded-2xl p-4 flex flex-col gap-2 shadow-sm transition-colors"
                      >
                        <div className="flex flex-col gap-1">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              data-purpose="notes-card-trigger"
                              aria-pressed={isSelected}
                              onClick={() => {
                                setSelectedNoteId(note.id);
                                setIsMobileDetailOpen(true);
                              }}
                              className="text-left flex-1 min-w-0 cursor-pointer"
                            >
                              <h2 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold line-clamp-1">
                                {note.title}
                              </h2>
                            </button>
                            {note.is_pinned && (
                              <Pin
                                className="w-3.5 h-3.5 text-secondary fill-secondary shrink-0 mt-0.5"
                                aria-label="Pinned note"
                              />
                            )}
                          </div>
                          <p className="font-sans text-[13px] leading-[18px] text-on-surface-variant line-clamp-2 break-words">
                            {note.content}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <span
                            data-purpose="notes-peach-badge"
                            className="border px-2 py-0.5 font-mono text-[11px] leading-4 font-medium"
                          >
                            #{firstTag}
                          </span>
                          {extraTagCount > 0 && (
                            <span
                              className="font-mono text-[11px] leading-4 text-on-surface-variant tabular-nums"
                              style={LINING_NUMS_STYLE}
                            >
                              +{extraTagCount}
                            </span>
                          )}
                          <span
                            className="font-mono text-[11px] leading-4 font-medium text-on-surface-variant tabular-nums"
                            style={LINING_NUMS_STYLE}
                          >
                            {formatNoteDate(note.updated_at || note.created_at)}
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </aside>

            {/* Right Pane: Selected Note Detail */}
            <section
              aria-label="Selected note"
              className={`lg:col-span-8 flex flex-col min-w-0 ${
                totalCount === 0
                  ? 'hidden lg:flex'
                  : !isMobileDetailOpen
                    ? 'hidden lg:flex'
                    : 'flex'
              }`}
            >
              {totalCount === 0 ? (
                <div
                  data-purpose="notes-empty-surface"
                  className="flex-1 lg:min-h-[540px] border rounded-2xl p-10 shadow-sm flex flex-col items-center justify-center text-center gap-3"
                >
                  <div
                    data-purpose="notes-empty-icon-circle"
                    className="w-10 h-10 rounded-full flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <StickyNote className="w-5 h-5" />
                  </div>
                  <div className="space-y-1 max-w-sm">
                    <p className="font-sans text-[14px] leading-5 font-medium text-on-surface">
                      No ideas captured yet.
                    </p>
                    <p className="font-sans text-[13px] leading-[18px] text-on-surface-variant">
                      Use the + New note button or Quick notes above to write down thoughts and ideas.
                    </p>
                  </div>
                  <button
                    type="button"
                    data-purpose="notes-new-btn"
                    onClick={() => setShowCreateModal(true)}
                    className="mt-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-sans text-[12px] leading-4 font-medium hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>New note</span>
                  </button>
                </div>
              ) : selectedNote ? (
                <div
                  data-purpose="notes-detail-card"
                  className="flex-1 lg:min-h-[540px] border rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-5"
                >
                  {/* Mobile Back Trigger */}
                  <button
                    type="button"
                    onClick={() => setIsMobileDetailOpen(false)}
                    className="lg:hidden inline-flex items-center gap-1.5 self-start font-sans text-[12px] leading-4 font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>All notes</span>
                  </button>

                  {/* Note Header Row + Compact Floating Action Pill */}
                  <div
                    data-purpose="notes-hairline"
                    className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <h2 className="font-sans text-[26px] leading-8 tracking-[-0.5px] font-bold break-words">
                        {selectedNote.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="font-mono text-[11px] leading-4 font-medium text-on-surface-variant tabular-nums"
                          style={LINING_NUMS_STYLE}
                        >
                          {formatNoteDate(selectedNote.updated_at || selectedNote.created_at)}
                        </span>
                        {normalizeNoteTags(selectedNote.tags).length > 0 &&
                          normalizeNoteTags(selectedNote.tags).map((tag) => (
                            <span
                              key={tag}
                              data-purpose="notes-peach-badge"
                              className="border px-1.5 py-0.5 font-mono text-[10px] leading-3 font-medium"
                            >
                              #{tag}
                            </span>
                          ))}
                      </div>
                    </div>

                    {/* Compact Action Pill */}
                    <div
                      data-purpose="notes-action-pill"
                      className="border rounded-full px-2 py-1 flex items-center gap-1 shrink-0"
                    >
                      <button
                        type="button"
                        aria-label={selectedNote.is_pinned ? 'Unpin note' : 'Pin note'}
                        title={selectedNote.is_pinned ? 'Unpin note' : 'Pin note'}
                        data-pinned={selectedNote.is_pinned ? 'true' : undefined}
                        onClick={() =>
                          handleTogglePin(selectedNote.id, !selectedNote.is_pinned)
                        }
                        className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        aria-label="Promote note"
                        title="Promote to Project"
                        onClick={() => setSelectedNoteForPromotion(selectedNote)}
                        className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Rocket className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        aria-label="Delete note"
                        title="Delete note"
                        data-delete="true"
                        onClick={() => handleDelete(selectedNote.id)}
                        className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Note Body */}
                  <div className="flex-1 min-h-0 font-sans text-[14px] leading-5 font-medium text-on-surface whitespace-pre-wrap break-words">
                    {selectedNote.content}
                  </div>

                  {/* Footer Hairline & Promote Note Banner / Linked Project Indicator */}
                  <div data-purpose="notes-hairline" className="mt-auto pt-4 border-t">
                    {selectedNote.project ? (
                      <div
                        data-purpose="notes-promote-banner"
                        className="border rounded-2xl px-4 py-3 flex items-center gap-2 font-mono text-[12px] leading-4 font-medium text-on-surface"
                      >
                        <Folder className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{`Linked Project: #${selectedNote.project.slug}`}</span>
                      </div>
                    ) : (
                      <div
                        data-purpose="notes-promote-banner"
                        className="border rounded-2xl px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                      >
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-sans text-[14px] leading-5 font-semibold text-on-surface">
                            Ready to start on this note?
                          </span>
                          <span className="font-sans text-[13px] leading-[18px] text-on-surface-variant">
                            Promote this idea directly to an active Project with auto-extracted tasks.
                          </span>
                        </div>
                        <button
                          type="button"
                          data-purpose="notes-promote-btn"
                          onClick={() => setSelectedNoteForPromotion(selectedNote)}
                          className="rounded-xl px-3.5 py-2 inline-flex items-center gap-1.5 font-sans text-[12px] leading-4 font-medium shrink-0 hover:opacity-95 transition-opacity cursor-pointer"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Promote</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div
                  data-purpose="notes-empty-surface"
                  className="flex-1 lg:min-h-[540px] border rounded-2xl p-10 flex flex-col items-center justify-center text-center gap-3 shadow-sm"
                >
                  <StickyNote className="w-7 h-7 text-on-surface-variant" aria-hidden="true" />
                  <div className="flex flex-col gap-1">
                    <span className="font-sans text-[15px] leading-5 font-semibold text-on-surface">
                      No note selected
                    </span>
                    <span className="font-sans text-[13px] leading-[18px] text-on-surface-variant max-w-sm">
                      Select a note from the list to inspect its contents, or adjust your search filter.
                    </span>
                  </div>
                </div>
              )}
            </section>
          </section>

          {/* New Note Modal */}
          {showCreateModal && (
            <Modal
              open={showCreateModal}
              onClose={() => setShowCreateModal(false)}
              title="Create New Note"
              description="Capture a new idea, reference, or academic insight."
            >
              <form onSubmit={handleCreateSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="new-note-title"
                    className="block font-sans text-label-sm font-medium text-on-surface mb-1"
                  >
                    Title
                  </label>
                  <input
                    id="new-note-title"
                    name="title"
                    type="text"
                    required
                    placeholder="e.g. LifeOS Animation"
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant text-on-surface font-sans text-body-sm focus:outline-none focus:ring-1 focus:ring-secondary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-note-content"
                    className="block font-sans text-label-sm font-medium text-on-surface mb-1"
                  >
                    Content
                  </label>
                  <textarea
                    id="new-note-content"
                    name="content"
                    rows={5}
                    required
                    placeholder="Write your note in plain text or markdown..."
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant text-on-surface font-sans text-body-sm focus:outline-none focus:ring-1 focus:ring-secondary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-note-tags"
                    className="block font-sans text-label-sm font-medium text-on-surface mb-1"
                  >
                    Tags (comma separated)
                  </label>
                  <input
                    id="new-note-tags"
                    name="tags"
                    type="text"
                    placeholder="general, engineering, ideas"
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant text-on-surface font-sans text-body-sm focus:outline-none focus:ring-1 focus:ring-secondary"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-outline-variant/40">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 rounded-xl bg-surface-container text-on-surface-variant font-sans text-body-sm hover:text-on-surface transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="px-4 py-2 rounded-full bg-primary text-on-primary font-sans text-body-sm font-medium hover:opacity-95 transition-opacity disabled:opacity-50 cursor-pointer"
                  >
                    {isCreating ? 'Saving...' : 'Save Note'}
                  </button>
                </div>
              </form>
            </Modal>
          )}

          {/* Promotion Modal */}
          {selectedNoteForPromotion && (
            <Modal
              open={Boolean(selectedNoteForPromotion)}
              onClose={() => {
                setSelectedNoteForPromotion(null);
                setPromotionResult(null);
              }}
              title="Promote Note to Project"
              description={`Convert "${selectedNoteForPromotion.title}" into an active tracked project.`}
            >
              {promotionResult ? (
                <div className="py-4 text-center space-y-2">
                  <div className="font-sans text-body-md font-medium text-secondary">
                    {promotionResult}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleConfirmPromotion} className="space-y-4">
                  <div>
                    <label
                      htmlFor="promo-title"
                      className="block font-sans text-label-sm font-medium text-on-surface mb-1"
                    >
                      Project Title
                    </label>
                    <input
                      id="promo-title"
                      name="title"
                      type="text"
                      defaultValue={selectedNoteForPromotion.title}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant text-on-surface font-sans text-body-sm focus:outline-none focus:ring-1 focus:ring-secondary"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="promo-priority"
                        className="block font-sans text-label-sm font-medium text-on-surface mb-1"
                      >
                        Priority
                      </label>
                      <select
                        id="promo-priority"
                        name="priority"
                        defaultValue="2"
                        className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant text-on-surface font-sans text-body-sm focus:outline-none focus:ring-1 focus:ring-secondary cursor-pointer"
                      >
                        <option value="1">High Priority (1)</option>
                        <option value="2">Medium Priority (2)</option>
                        <option value="3">Low Priority (3)</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="promo-budget"
                        className="block font-sans text-label-sm font-medium text-on-surface mb-1"
                      >
                        Budget (₹)
                      </label>
                      <input
                        id="promo-budget"
                        name="budget"
                        type="number"
                        defaultValue="0"
                        min="0"
                        step="100"
                        className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant font-mono text-body-sm text-on-surface tabular-nums focus:outline-none focus:ring-1 focus:ring-secondary"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-outline-variant/40">
                    <button
                      type="button"
                      onClick={() => setSelectedNoteForPromotion(null)}
                      className="px-4 py-2 rounded-xl bg-surface-container text-on-surface-variant font-sans text-body-sm hover:text-on-surface transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isPromoting}
                      className="px-4 py-2 rounded-full bg-primary text-on-primary font-sans text-body-sm font-medium hover:opacity-95 transition-opacity disabled:opacity-50 cursor-pointer"
                    >
                      {isPromoting ? 'Promoting...' : 'Confirm Project'}
                    </button>
                  </div>
                </form>
              )}
            </Modal>
          )}
        </div>
      </div>
    </div>
  );
}
