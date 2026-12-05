'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Folder,
  FileText,
  Hash,
  Pin,
  Plus,
  Rocket,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { PageTitle } from '@/components/ui/page-title';
import './notes-viewport.css';
import {
  deleteNote,
  promoteNoteToProject,
  saveNoteRecord,
  togglePinNote,
  updateNoteRecord,
  type NoteWithProject,
} from '@/lib/actions/notes';
import {
  NoteAutosaveController,
  isDraftMeaningfullyEmpty,
  type NoteDraftSnapshot,
  type NoteSaveStatus,
} from '@/lib/notes/autosave';
import {
  addTagToList,
  filterTagSuggestions,
  normalizeTag,
  normalizeTagList,
  removeLastTagOnBackspace,
} from '@/lib/notes/tags';
import { shouldDeselectOnPointerDown } from '@/lib/notes/deselect';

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

function getDisplayCardTitle(title: string, content: string): string {
  const trimmedTitle = title.trim();
  if (trimmedTitle) return trimmedTitle;
  const firstLine = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  return firstLine || 'Untitled';
}

function syncNoteQueryUrl(noteId: string | null) {
  if (typeof window === 'undefined') return;
  const nextUrl = noteId ? `/notes?note=${encodeURIComponent(noteId)}` : '/notes';
  const current = `${window.location.pathname}${window.location.search}`;
  if (current !== nextUrl) {
    window.history.replaceState(null, '', nextUrl);
  }
}

export function NotesGrid({ initialNotes }: NotesGridProps) {
  const prefersReducedMotion = useReducedMotion();

  const [notes, setNotes] = useState<NoteWithProject[]>(initialNotes);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    initialNotes.length > 0 ? initialNotes[0].id : null
  );
  const [isDraftMode, setIsDraftMode] = useState(false);
  const [editorSessionKey, setEditorSessionKey] = useState<string>(
    initialNotes.length > 0 ? `note-${initialNotes[0].id}` : 'empty'
  );

  // Live controlled values in the right-hand inline editor
  const firstNote = initialNotes[0] ?? null;
  const [editorTitle, setEditorTitle] = useState(firstNote?.title ?? '');
  const [editorContent, setEditorContent] = useState(firstNote?.content ?? '');
  const [editorTags, setEditorTags] = useState<string[]>(
    firstNote ? normalizeTagList(firstNote.tags) : []
  );
  const [saveStatus, setSaveStatus] = useState<NoteSaveStatus>(
    firstNote ? 'saved' : 'idle'
  );

  // Tag inline input + autocomplete
  const [tagInput, setTagInput] = useState('');
  const [tagMenuOpen, setTagMenuOpen] = useState(false);
  const [tagActiveIndex, setTagActiveIndex] = useState(0);
  const [tagNavigated, setTagNavigated] = useState(false);

  // Search, filter, mobile navigation
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [isMobileEditorOpen, setIsMobileEditorOpen] = useState(false);
  const [newlyCreatedIds, setNewlyCreatedIds] = useState<Set<string>>(() => new Set());

  // Delete + Undo toast (6 seconds)
  const [deletedToast, setDeletedToast] = useState<{
    note: NoteWithProject;
  } | null>(null);
  const deleteToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Promotion modal & error notice
  const [selectedNoteForPromotion, setSelectedNoteForPromotion] =
    useState<NoteWithProject | null>(null);
  const [isPromoting, setIsPromoting] = useState(false);
  const [promotionResult, setPromotionResult] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const listContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const titleInputRef = useRef<HTMLTextAreaElement>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const tagInputRef = useRef<HTMLInputElement>(null);
  const tagBoxRef = useRef<HTMLDivElement>(null);
  const didInitUrlRef = useRef(false);
  const [, startTransition] = useTransition();

  const draftRef = useRef<NoteDraftSnapshot>({
    id: firstNote?.id ?? null,
    title: firstNote?.title ?? '',
    content: firstNote?.content ?? '',
    tags: firstNote ? normalizeTagList(firstNote.tags) : [],
  });

  const controllerRef = useRef<NoteAutosaveController | null>(null);

  const createSessionController = useCallback(
    (snapshot: NoteDraftSnapshot) => {
      controllerRef.current?.dispose();
      const ctrl = new NoteAutosaveController(snapshot, {
        debounceMs: 800,
        backoffScheduleMs: [1500, 3000, 6000],
        onStatusChange: (status) => {
          setSaveStatus(status);
        },
        createNote: async (snap) => {
          const res = await saveNoteRecord({
            title: snap.title,
            content: snap.content,
            tags: snap.tags,
          });
          if (!res.success || !res.data) {
            return {
              success: false,
              error: res.error || "Couldn't save",
            };
          }
          const created = res.data;
          // Preserve any newer keystrokes typed while createNote was in flight
          const mergedNote: NoteWithProject = {
            ...created,
            title: draftRef.current.title,
            content: draftRef.current.content,
            tags: [...draftRef.current.tags],
          };
          draftRef.current = { ...draftRef.current, id: created.id };
          setNotes((prev) => {
            if (prev.some((n) => n.id === created.id)) return prev;
            return [mergedNote, ...prev];
          });
          setNewlyCreatedIds((prev) => {
            const next = new Set(prev);
            next.add(created.id);
            return next;
          });
          setSelectedNoteId(created.id);
          setIsDraftMode(false);
          syncNoteQueryUrl(created.id);
          return { success: true, noteId: created.id };
        },
        updateNote: async (noteId, snap) => {
          const res = await updateNoteRecord({
            id: noteId,
            title: snap.title,
            content: snap.content,
            tags: snap.tags,
          });
          if (!res.success || !res.data) {
            return {
              success: false,
              error: res.error || "Couldn't save",
            };
          }
          // Keep list order stable while editing; do not re-sort on update
          setNotes((prev) =>
            prev.map((n) =>
              n.id === noteId
                ? {
                    ...n,
                    updated_at: res.data!.updated_at,
                    project: res.data!.project ?? n.project,
                  }
                : n
            )
          );
          return { success: true, noteId };
        },
      });
      controllerRef.current = ctrl;
    },
    []
  );

  // Initialize controller for the initial note once on mount
  useEffect(() => {
    if (firstNote && !controllerRef.current) {
      createSessionController({
        id: firstNote.id,
        title: firstNote.title,
        content: firstNote.content,
        tags: normalizeTagList(firstNote.tags),
      });
    }
    return () => {
      const ctrl = controllerRef.current;
      controllerRef.current = null;
      if (ctrl) {
        void ctrl.flush().finally(() => ctrl.dispose());
      }
    };
    // Intentionally initialize once for initial mount
  }, []);

  // Auto-size borderless title & body textareas smoothly
  useEffect(() => {
    const titleEl = titleInputRef.current;
    if (titleEl) {
      titleEl.style.height = 'auto';
      titleEl.style.height = `${titleEl.scrollHeight}px`;
    }
  }, [editorTitle, editorSessionKey]);

  useEffect(() => {
    const bodyEl = bodyTextareaRef.current;
    if (bodyEl) {
      bodyEl.style.height = 'auto';
      bodyEl.style.height = `${Math.max(260, bodyEl.scrollHeight)}px`;
    }
  }, [editorContent, editorSessionKey]);

  // Flush pending saves when tab hides, closes, or navigates away
  useEffect(() => {
    const flushNow = () => {
      void controllerRef.current?.flush();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushNow();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', flushNow);
    window.addEventListener('popstate', flushNow);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', flushNow);
      window.removeEventListener('popstate', flushNow);
    };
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

  // Close tag autocomplete on outside click
  useEffect(() => {
    if (!tagMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!tagBoxRef.current?.contains(event.target as Node)) {
        setTagMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [tagMenuOpen]);

  useEffect(() => {
    return () => {
      if (deleteToastTimerRef.current) {
        clearTimeout(deleteToastTimerRef.current);
      }
    };
  }, []);

  const hydrateBlankDraft = useCallback(
    (focusTitle = true) => {
      const blankSnapshot: NoteDraftSnapshot = {
        id: null,
        title: '',
        content: '',
        tags: [],
      };
      draftRef.current = blankSnapshot;
      setIsDraftMode(true);
      setSelectedNoteId(null);
      setEditorTitle('');
      setEditorContent('');
      setEditorTags([]);
      setTagInput('');
      setTagMenuOpen(false);
      setSaveStatus('idle');
      setEditorSessionKey(`draft-${Date.now()}`);
      setIsMobileEditorOpen(true);
      createSessionController(blankSnapshot);
      syncNoteQueryUrl(null);
      if (focusTitle) {
        requestAnimationFrame(() => {
          titleInputRef.current?.focus();
        });
      }
    },
    [createSessionController]
  );

  const hydrateExistingNote = useCallback(
    (note: NoteWithProject, openMobile = true) => {
      const normalizedTags = normalizeTagList(note.tags);
      const snapshot: NoteDraftSnapshot = {
        id: note.id,
        title: note.title,
        content: note.content,
        tags: normalizedTags,
      };
      draftRef.current = snapshot;
      setIsDraftMode(false);
      setSelectedNoteId(note.id);
      setEditorTitle(note.title);
      setEditorContent(note.content);
      setEditorTags(normalizedTags);
      setTagInput('');
      setTagMenuOpen(false);
      setSaveStatus('saved');
      setEditorSessionKey(`note-${note.id}`);
      if (openMobile) {
        setIsMobileEditorOpen(true);
      }
      createSessionController(snapshot);
      syncNoteQueryUrl(note.id);
    },
    [createSessionController]
  );

  // Restore selection from ?note=<id>, ?edit=<id>, or open blank draft on ?new=...
  useEffect(() => {
    if (didInitUrlRef.current || typeof window === 'undefined') return;
    didInitUrlRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const newParam = params.get('new');
    const targetId = params.get('note') || params.get('edit');

    if (newParam) {
      hydrateBlankDraft(true);
      return;
    }

    if (targetId) {
      const match = initialNotes.find((n) => n.id === targetId);
      if (match) {
        hydrateExistingNote(match, false);
        return;
      }
    }

    if (initialNotes[0]) {
      syncNoteQueryUrl(initialNotes[0].id);
    }
  }, [hydrateBlankDraft, hydrateExistingNote, initialNotes]);

  const flushCurrentBeforeSwitch = useCallback(async () => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    if (!ctrl.getNoteId() && isDraftMeaningfullyEmpty(draftRef.current)) {
      ctrl.dispose();
      controllerRef.current = null;
      return;
    }
    await ctrl.flush();
  }, []);

  const handleDeselectNote = useCallback(async () => {
    if (!isDraftMode && !selectedNoteId) return;
    await flushCurrentBeforeSwitch();
    controllerRef.current?.dispose();
    controllerRef.current = null;
    draftRef.current = { id: null, title: '', content: '', tags: [] };
    setIsDraftMode(false);
    setSelectedNoteId(null);
    setEditorTitle('');
    setEditorContent('');
    setEditorTags([]);
    setTagInput('');
    setTagMenuOpen(false);
    setSaveStatus('idle');
    setEditorSessionKey('empty');
    syncNoteQueryUrl(null);
    requestAnimationFrame(() => {
      listContainerRef.current?.focus({ preventScroll: true });
    });
  }, [flushCurrentBeforeSwitch, isDraftMode, selectedNoteId]);

  // Desktop click-outside deselect (decided on pointerdown so text-selection drags never deselect)
  useEffect(() => {
    if (!isDraftMode && !selectedNoteId) return;

    const handleDocumentPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
      if (
        shouldDeselectOnPointerDown(
          event.target as Element | null,
          stageRef.current,
          isMobile
        )
      ) {
        void handleDeselectNote();
      }
    };

    document.addEventListener('pointerdown', handleDocumentPointerDown);
    return () => {
      document.removeEventListener('pointerdown', handleDocumentPointerDown);
    };
  }, [handleDeselectNote, isDraftMode, selectedNoteId]);

  // Pressing Esc when nothing is focused deselects on desktop
  useEffect(() => {
    if (!isDraftMode && !selectedNoteId) return;

    const handleEscapeDeselect = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (selectedNoteForPromotion || tagMenuOpen) return;
      if (typeof window !== 'undefined' && window.innerWidth < 768) return;

      const active = document.activeElement;
      const tagName = active?.tagName?.toLowerCase();
      const isEditableFocused =
        tagName === 'input' ||
        tagName === 'textarea' ||
        tagName === 'select' ||
        (active instanceof HTMLElement && active.isContentEditable);

      if (!isEditableFocused) {
        void handleDeselectNote();
      }
    };

    window.addEventListener('keydown', handleEscapeDeselect);
    return () => window.removeEventListener('keydown', handleEscapeDeselect);
  }, [
    handleDeselectNote,
    isDraftMode,
    selectedNoteForPromotion,
    selectedNoteId,
    tagMenuOpen,
  ]);

  const handleNewNoteClick = useCallback(async () => {
    if (
      isDraftMode &&
      !controllerRef.current?.getNoteId() &&
      isDraftMeaningfullyEmpty(draftRef.current)
    ) {
      setIsMobileEditorOpen(true);
      titleInputRef.current?.focus();
      return;
    }
    await flushCurrentBeforeSwitch();
    hydrateBlankDraft(true);
  }, [flushCurrentBeforeSwitch, hydrateBlankDraft, isDraftMode]);

  const handleSelectNote = useCallback(
    async (note: NoteWithProject) => {
      if (!isDraftMode && selectedNoteId === note.id) {
        setIsMobileEditorOpen(true);
        return;
      }
      await flushCurrentBeforeSwitch();
      hydrateExistingNote(note, true);
    },
    [flushCurrentBeforeSwitch, hydrateExistingNote, isDraftMode, selectedNoteId]
  );

  const pushDraftChange = useCallback(
    (patch: Partial<Pick<NoteDraftSnapshot, 'title' | 'content' | 'tags'>>) => {
      const next: NoteDraftSnapshot = {
        id: controllerRef.current?.getNoteId() ?? draftRef.current.id,
        title: patch.title ?? draftRef.current.title,
        content: patch.content ?? draftRef.current.content,
        tags: patch.tags ? [...patch.tags] : [...draftRef.current.tags],
      };
      draftRef.current = next;

      // Live optimistic update of the left list card without re-sorting mid-typing
      if (next.id) {
        setNotes((prev) =>
          prev.map((n) =>
            n.id === next.id
              ? {
                  ...n,
                  title: next.title,
                  content: next.content,
                  tags: next.tags,
                }
              : n
          )
        );
      }

      controllerRef.current?.updateDraft(next);
    },
    []
  );

  // Derived tag counts and workspace tag autocomplete list
  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const note of notes) {
      for (const tag of normalizeTagList(note.tags)) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [notes]);

  const availableWorkspaceTags = useMemo(
    () => tagCounts.map(([tag]) => tag),
    [tagCounts]
  );

  const tagSuggestions = useMemo(
    () => filterTagSuggestions(tagInput, availableWorkspaceTags, editorTags, 6),
    [availableWorkspaceTags, editorTags, tagInput]
  );

  useEffect(() => {
    setTagActiveIndex(0);
    setTagNavigated(false);
  }, [tagInput, tagMenuOpen]);

  const commitTags = useCallback(
    (rawValue: string) => {
      const { nextTags, added } = addTagToList(editorTags, rawValue);
      if (added.length > 0) {
        setEditorTags(nextTags);
        pushDraftChange({ tags: nextTags });
      }
      setTagInput('');
      setTagMenuOpen(false);
    },
    [editorTags, pushDraftChange]
  );

  const handleTagInputChange = useCallback(
    (value: string) => {
      if (value.includes(',')) {
        const parts = value.split(',');
        const trailing = parts.pop() ?? '';
        const completed = parts.join(',');
        const { nextTags, added } = addTagToList(editorTags, completed);
        if (added.length > 0) {
          setEditorTags(nextTags);
          pushDraftChange({ tags: nextTags });
        }
        setTagInput(trailing.trimStart());
      } else {
        setTagInput(value);
      }
      setTagMenuOpen(true);
    },
    [editorTags, pushDraftChange]
  );

  const handleTagKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'ArrowDown' && tagMenuOpen && tagSuggestions.length > 0) {
        event.preventDefault();
        setTagActiveIndex((prev) =>
          tagNavigated ? (prev + 1) % tagSuggestions.length : 0
        );
        setTagNavigated(true);
        return;
      }
      if (event.key === 'ArrowUp' && tagMenuOpen && tagSuggestions.length > 0) {
        event.preventDefault();
        setTagActiveIndex((prev) =>
          tagNavigated
            ? (prev - 1 + tagSuggestions.length) % tagSuggestions.length
            : tagSuggestions.length - 1
        );
        setTagNavigated(true);
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        const trimmed = normalizeTag(tagInput);
        if (
          tagMenuOpen &&
          tagSuggestions.length > 0 &&
          (tagNavigated || !trimmed) &&
          tagSuggestions[tagActiveIndex]
        ) {
          commitTags(tagSuggestions[tagActiveIndex]);
          return;
        }
        if (trimmed) {
          commitTags(tagInput);
        }
        return;
      }
      if (event.key === 'Escape') {
        setTagMenuOpen(false);
        event.currentTarget.blur();
        return;
      }
      if (event.key === 'Backspace' && tagInput.length === 0) {
        const { nextTags, removed } = removeLastTagOnBackspace(editorTags, tagInput);
        if (removed) {
          event.preventDefault();
          setEditorTags(nextTags);
          pushDraftChange({ tags: nextTags });
        }
      }
    },
    [
      commitTags,
      editorTags,
      pushDraftChange,
      tagActiveIndex,
      tagMenuOpen,
      tagInput,
      tagNavigated,
      tagSuggestions,
    ]
  );

  const handleRemoveTag = useCallback(
    (target: string) => {
      const nextTags = editorTags.filter((t) => t !== target);
      setEditorTags(nextTags);
      pushDraftChange({ tags: nextTags });
    },
    [editorTags, pushDraftChange]
  );

  // Filter notes cleanly (preserve stable order while editing)
  const filteredNotes = useMemo(() => {
    let result = [...notes];
    if (filterTag) {
      result = result.filter((n) => normalizeTagList(n.tags).includes(filterTag));
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          normalizeTagList(n.tags).some((t) => t.toLowerCase().includes(q))
      );
    }
    return result;
  }, [notes, filterTag, searchQuery]);

  const activeNote = useMemo(() => {
    if (isDraftMode || !selectedNoteId) return null;
    return notes.find((n) => n.id === selectedNoteId) ?? null;
  }, [isDraftMode, notes, selectedNoteId]);

  const handleTogglePin = async (id: string, isPinned: boolean) => {
    setErrorMessage(null);
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_pinned: isPinned } : n))
    );
    const res = await togglePinNote(id, isPinned);
    if (!res.success) {
      setErrorMessage(res.error || 'Failed to update note pin.');
      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_pinned: !isPinned } : n))
      );
    }
  };

  const handleDeleteNote = async (targetNote: NoteWithProject | null) => {
    if (!targetNote) {
      // Discarding an unsaved blank draft
      controllerRef.current?.dispose();
      controllerRef.current = null;
      setIsDraftMode(false);
      setSaveStatus('idle');
      const fallback = filteredNotes[0] ?? notes[0] ?? null;
      if (fallback) {
        hydrateExistingNote(fallback, false);
      } else {
        setSelectedNoteId(null);
        setEditorSessionKey('empty');
        setIsMobileEditorOpen(false);
        syncNoteQueryUrl(null);
      }
      return;
    }

    setErrorMessage(null);
    controllerRef.current?.dispose();
    controllerRef.current = null;

    const currentIdx = filteredNotes.findIndex((n) => n.id === targetNote.id);
    const remaining = notes.filter((n) => n.id !== targetNote.id);
    const remainingFiltered = filteredNotes.filter((n) => n.id !== targetNote.id);
    const nextNote =
      remainingFiltered[currentIdx] ??
      remainingFiltered[currentIdx - 1] ??
      remainingFiltered[0] ??
      remaining[0] ??
      null;

    setNotes(remaining);
    if (nextNote) {
      hydrateExistingNote(nextNote, false);
    } else {
      setIsDraftMode(false);
      setSelectedNoteId(null);
      setEditorTitle('');
      setEditorContent('');
      setEditorTags([]);
      setSaveStatus('idle');
      setEditorSessionKey('empty');
      setIsMobileEditorOpen(false);
      syncNoteQueryUrl(null);
    }

    if (deleteToastTimerRef.current) {
      clearTimeout(deleteToastTimerRef.current);
    }
    setDeletedToast({ note: targetNote });
    deleteToastTimerRef.current = setTimeout(() => {
      setDeletedToast(null);
      deleteToastTimerRef.current = null;
    }, 6000);

    const res = await deleteNote(targetNote.id);
    if (!res.success) {
      if (deleteToastTimerRef.current) {
        clearTimeout(deleteToastTimerRef.current);
        deleteToastTimerRef.current = null;
      }
      setDeletedToast(null);
      setErrorMessage(res.error || 'Failed to delete note.');
      setNotes((prev) => [targetNote, ...prev]);
      hydrateExistingNote(targetNote, false);
    }
  };

  const handleUndoDelete = async () => {
    if (!deletedToast) return;
    const { note } = deletedToast;
    if (deleteToastTimerRef.current) {
      clearTimeout(deleteToastTimerRef.current);
      deleteToastTimerRef.current = null;
    }
    setDeletedToast(null);

    const res = await saveNoteRecord({
      title: note.title,
      content: note.content,
      tags: normalizeTagList(note.tags),
      projectId: note.project_id,
    });

    if (res.success && res.data) {
      let restored: NoteWithProject = {
        ...res.data,
        project: note.project ?? res.data.project ?? null,
      };
      if (note.is_pinned) {
        await togglePinNote(restored.id, true);
        restored = { ...restored, is_pinned: true };
      }
      setNotes((prev) => [restored, ...prev]);
      hydrateExistingNote(restored, true);
    } else {
      setErrorMessage(res.error || 'Could not restore note.');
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

  const totalCount = notes.length;
  const showEditor = isDraftMode || activeNote !== null;
  const activeDateLabel = activeNote
    ? formatNoteDate(activeNote.updated_at || activeNote.created_at)
    : 'Today';

  return (
    <div
      ref={stageRef}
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

            <button
              type="button"
              data-purpose="notes-new-btn"
              data-keep-selection="true"
              onClick={() => void handleNewNoteClick()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-sans text-[12px] leading-4 font-medium hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-opacity cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New note</span>
            </button>
          </section>

          {/* Error Banner */}
          {errorMessage && (
            <div
              data-keep-selection="true"
              className="flex items-center justify-between rounded-2xl border border-error/30 bg-error-container px-4 py-3 text-on-error-container"
            >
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

          {/* Two-Column Notes Workspace (4 / 8 Split) */}
          <section
            aria-label="Notes workspace split view"
            className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch"
          >
            {/* Left Sidebar: Search, Filter Pills & Note List */}
            <aside
              aria-label="Notes list"
              className={`md:col-span-4 flex flex-col gap-3 min-w-0 ${
                isMobileEditorOpen ? 'hidden md:flex' : 'flex'
              }`}
            >
              {/* Search Notes Sage Pill Bar */}
              <div
                aria-label="Search notes"
                data-purpose="notes-search-bar"
                data-keep-selection="true"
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
                data-keep-selection="true"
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
                  ref={listContainerRef}
                  tabIndex={-1}
                  data-purpose="notes-empty-surface"
                  className="border rounded-2xl p-8 text-center flex flex-col items-center gap-3 shadow-sm md:hidden outline-none"
                >
                  <div
                    data-purpose="notes-empty-icon-circle"
                    className="w-16 h-16 rounded-full flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <FileText className="w-8 h-8 opacity-60" />
                  </div>
                  <p className="font-sans text-[14px] leading-5 text-on-surface-variant">
                    Select a note to view or edit
                  </p>
                </div>
              ) : filteredNotes.length === 0 ? (
                <div
                  ref={listContainerRef}
                  tabIndex={-1}
                  data-purpose="notes-empty-surface"
                  data-keep-selection="true"
                  className="border rounded-2xl p-6 text-center flex flex-col items-center gap-2.5 shadow-sm outline-none"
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
                <div
                  ref={listContainerRef}
                  tabIndex={-1}
                  data-purpose="notes-list-container"
                  className="flex flex-col outline-none"
                >
                  <AnimatePresence initial={false}>
                    {filteredNotes.map((note) => {
                      const isSelected = !isDraftMode && selectedNoteId === note.id;
                      const normalizedTags = normalizeTagList(note.tags);
                      const firstTag = normalizedTags[0] || 'general';
                      const extraTagCount = Math.max(0, normalizedTags.length - 1);
                      const cardTitle = getDisplayCardTitle(note.title, note.content);
                      const isNewCard = newlyCreatedIds.has(note.id);

                      return (
                        <motion.article
                          key={note.id}
                          layout={!prefersReducedMotion ? 'position' : false}
                          initial={
                            isNewCard && !prefersReducedMotion
                              ? { opacity: 0, height: 0, marginBottom: 0 }
                              : false
                          }
                          animate={{ opacity: 1, height: 'auto', marginBottom: 10 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0, transition: { duration: 0.1 } }
                              : {
                                  opacity: 0,
                                  height: 0,
                                  marginBottom: 0,
                                  transition: {
                                    duration: 0.2,
                                    ease: [0.22, 1, 0.36, 1],
                                  },
                                }
                          }
                          transition={{
                            duration: prefersReducedMotion ? 0.1 : 0.24,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          data-purpose="notes-stream-card"
                          data-note-card="true"
                          data-selected={isSelected ? 'true' : undefined}
                          className="relative overflow-hidden border rounded-2xl p-4 flex flex-col gap-2 shadow-sm"
                        >
                          {isSelected && !prefersReducedMotion && (
                            <motion.div
                              layoutId="notes-active-card-indicator"
                              data-purpose="notes-active-card-indicator"
                              aria-hidden="true"
                              transition={{
                                duration: 0.15,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className="pointer-events-none absolute inset-0 z-0"
                            />
                          )}
                          <div className="relative z-10 flex flex-col gap-1">
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                data-purpose="notes-card-trigger"
                                aria-pressed={isSelected}
                                onClick={() => void handleSelectNote(note)}
                                className="text-left flex-1 min-w-0 cursor-pointer"
                              >
                                <h2 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold line-clamp-1">
                                  {cardTitle}
                                </h2>
                              </button>
                              {note.is_pinned && (
                                <Pin
                                  className="w-3.5 h-3.5 text-secondary fill-secondary shrink-0 mt-0.5"
                                  aria-label="Pinned note"
                                />
                              )}
                            </div>
                            <p className="font-sans text-[13px] leading-[18px] text-on-surface-variant line-clamp-1 break-words">
                              {note.content}
                            </p>
                          </div>

                          <div className="relative z-10 flex flex-wrap items-center gap-2 pt-0.5">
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
                        </motion.article>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </aside>

            {/* Right Pane: Inline Note Editor or Calm Empty State */}
            <section
              aria-label="Note editor"
              className={`md:col-span-8 flex flex-col min-w-0 ${
                !isMobileEditorOpen ? 'hidden md:flex' : 'flex'
              }`}
            >
              <div
                data-purpose={showEditor ? 'notes-detail-card' : 'notes-empty-surface'}
                data-note-pane={showEditor ? 'true' : undefined}
                className="flex-1 md:min-h-[560px] border rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {showEditor ? (
                    <motion.div
                      key="editor-active"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: prefersReducedMotion ? 0.08 : 0.18 }}
                      className="flex-1 flex flex-col gap-4 min-h-0"
                    >
                      {/* Top Row: Mobile Back + Save Status (Left) and Pin / Promote / Delete Icon Pill (Right) */}
                      <div
                        data-purpose="notes-hairline"
                        className="flex items-center justify-between gap-3 pb-3 border-b"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              void flushCurrentBeforeSwitch();
                              setIsMobileEditorOpen(false);
                            }}
                            className="md:hidden inline-flex items-center gap-1.5 font-sans text-[12px] leading-4 font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>All notes</span>
                          </button>

                          <div
                            role="status"
                            aria-live="polite"
                            data-purpose="notes-save-status"
                            className="flex min-w-[82px] items-center text-xs font-mono"
                          >
                            <AnimatePresence mode="wait" initial={false}>
                              {saveStatus === 'saving' && (
                                <motion.span
                                  key="saving"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  transition={{ duration: 0.12 }}
                                  className="text-on-surface-variant"
                                >
                                  Saving…
                                </motion.span>
                              )}
                              {saveStatus === 'saved' && (
                                <motion.span
                                  key="saved"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  transition={{ duration: 0.12 }}
                                  className="inline-flex items-center gap-1.5 text-on-surface-variant"
                                >
                                  <span
                                    className="h-1.5 w-1.5 rounded-full bg-primary"
                                    aria-hidden="true"
                                  />
                                  <span>Saved</span>
                                </motion.span>
                              )}
                              {saveStatus === 'error' && (
                                <motion.button
                                  key="error"
                                  type="button"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  transition={{ duration: 0.12 }}
                                  onClick={() => void controllerRef.current?.retry()}
                                  className="font-medium text-error underline underline-offset-2 cursor-pointer"
                                >
                                  Couldn&apos;t save · Retry
                                </motion.button>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>

                        {/* Compact Action Pill: Pin · Promote · Delete */}
                        <div
                          data-purpose="notes-action-pill"
                          data-keep-selection="true"
                          className="border rounded-full px-2 py-1 flex items-center gap-1 shrink-0"
                        >
                          <button
                            type="button"
                            disabled={!activeNote}
                            aria-label={activeNote?.is_pinned ? 'Unpin note' : 'Pin note'}
                            title={activeNote?.is_pinned ? 'Unpin note' : 'Pin note'}
                            data-pinned={activeNote?.is_pinned ? 'true' : undefined}
                            onClick={() =>
                              activeNote &&
                              void handleTogglePin(activeNote.id, !activeNote.is_pinned)
                            }
                            className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            disabled={!activeNote}
                            aria-label="Promote to project"
                            title="Promote to project"
                            onClick={() =>
                              activeNote && setSelectedNoteForPromotion(activeNote)
                            }
                            className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Rocket className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            aria-label="Delete note"
                            title="Delete note"
                            data-delete="true"
                            onClick={() => void handleDeleteNote(activeNote)}
                            className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {/* Crossfade Editor Content on Note Switch */}
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                          key={editorSessionKey}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : editorSessionKey.startsWith('draft-')
                                ? { opacity: 0, scale: 0.99 }
                                : { opacity: 0, y: 6 }
                          }
                          animate={
                            prefersReducedMotion
                              ? { opacity: 1 }
                              : { opacity: 1, y: 0, scale: 1 }
                          }
                          exit={{
                            opacity: 0,
                            transition: { duration: prefersReducedMotion ? 0.06 : 0.12 },
                          }}
                          transition={{
                            duration: prefersReducedMotion ? 0.08 : 0.22,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="flex-1 flex flex-col gap-3 min-h-0"
                        >
                      {/* Borderless Editable Serif Title */}
                      <textarea
                        ref={titleInputRef}
                        rows={1}
                        value={editorTitle}
                        onChange={(e) => {
                          const nextTitle = e.target.value.replace(/\r?\n/g, ' ');
                          setEditorTitle(nextTitle);
                          pushDraftChange({ title: nextTitle });
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            bodyTextareaRef.current?.focus();
                            return;
                          }
                          if (e.key === 'Tab' && !e.shiftKey) {
                            e.preventDefault();
                            bodyTextareaRef.current?.focus();
                            return;
                          }
                          if (e.key === 'Escape') {
                            e.currentTarget.blur();
                          }
                        }}
                        placeholder="Untitled"
                        aria-label="Note title"
                        maxLength={255}
                        data-purpose="notes-inline-title"
                        className="notes-inline-clean notes-inline-title w-full px-0 py-0.5 text-[26px] sm:text-[32px] leading-[1.2] tracking-[-0.02em] font-bold"
                      />

                      {/* Mono Date + Inline Tag Chips + "+ tag" Input with Autocomplete */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="font-mono text-[11px] leading-4 font-medium text-on-surface-variant tabular-nums"
                          style={LINING_NUMS_STYLE}
                        >
                          {activeDateLabel}
                        </span>

                        {activeNote?.project && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-outline-variant px-1.5 py-0.5 font-mono text-[10px] leading-4 text-on-surface-variant">
                            <Folder className="w-3 h-3" aria-hidden="true" />
                            <span>#{activeNote.project.slug}</span>
                          </span>
                        )}

                        <div
                          ref={tagBoxRef}
                          className="relative flex flex-wrap items-center gap-1.5 min-w-0"
                        >
                          <Hash
                            className="w-3 h-3 text-on-surface-variant shrink-0"
                            aria-hidden="true"
                          />

                          <AnimatePresence mode="popLayout">
                            {editorTags.map((tag) => (
                              <motion.span
                                key={tag}
                                layout={!prefersReducedMotion}
                                initial={
                                  prefersReducedMotion
                                    ? { opacity: 1 }
                                    : { opacity: 0, scale: 0.88 }
                                }
                                animate={{ opacity: 1, scale: 1 }}
                                exit={
                                  prefersReducedMotion
                                    ? { opacity: 0 }
                                    : { opacity: 0, scale: 0.88 }
                                }
                                transition={{ duration: 0.14 }}
                                data-purpose="notes-peach-badge"
                                className="inline-flex items-center gap-1 border px-1.5 py-0.5 font-mono text-[11px] leading-3.5 font-medium"
                              >
                                <span>#{tag}</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveTag(tag)}
                                  aria-label={`Remove tag ${tag}`}
                                  className="rounded-full p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
                                >
                                  <X className="w-2.5 h-2.5" aria-hidden="true" />
                                </button>
                              </motion.span>
                            ))}
                          </AnimatePresence>

                          <input
                            ref={tagInputRef}
                            type="text"
                            value={tagInput}
                            onFocus={() => setTagMenuOpen(true)}
                            onChange={(e) => handleTagInputChange(e.target.value)}
                            onKeyDown={handleTagKeyDown}
                            placeholder="+ tag"
                            aria-label="Add tag"
                            data-purpose="notes-inline-tag-input"
                            className="notes-inline-clean w-24 px-1 py-0.5 font-mono text-[11px] leading-4"
                          />

                          <AnimatePresence>
                            {tagMenuOpen && tagSuggestions.length > 0 && (
                              <motion.div
                                role="listbox"
                                aria-label="Existing tags"
                                data-purpose="notes-tag-menu"
                                initial={
                                  prefersReducedMotion
                                    ? { opacity: 1 }
                                    : { opacity: 0, y: 4, scale: 0.97 }
                                }
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.12 }}
                                onMouseDown={(e) => e.preventDefault()}
                                className="absolute top-full left-0 z-30 mt-1.5 w-48 overflow-hidden rounded-xl border p-1 shadow-md"
                              >
                                {tagSuggestions.map((candidate, idx) => (
                                  <button
                                    key={candidate}
                                    type="button"
                                    role="option"
                                    aria-selected={idx === tagActiveIndex}
                                    onMouseEnter={() => setTagActiveIndex(idx)}
                                    onClick={() => commitTags(candidate)}
                                    className={`flex w-full items-center rounded-lg px-2.5 py-1.5 text-left font-mono text-[11px] transition-colors cursor-pointer ${
                                      idx === tagActiveIndex
                                        ? 'bg-primary/10 text-on-surface font-medium'
                                        : 'text-on-surface-variant hover:bg-primary/5'
                                    }`}
                                  >
                                    #{candidate}
                                  </button>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>

                      {/* Borderless Auto-Resizing Body Editor */}
                      <div className="mt-2 flex-1 flex flex-col max-w-[700px] w-full">
                        <textarea
                          ref={bodyTextareaRef}
                          value={editorContent}
                          onChange={(e) => {
                            const nextBody = e.target.value;
                            setEditorContent(nextBody);
                            pushDraftChange({ content: nextBody });
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              e.currentTarget.blur();
                            }
                          }}
                          placeholder="Start writing…"
                          aria-label="Note body"
                          data-purpose="notes-inline-body"
                          className="notes-inline-clean w-full flex-1 min-h-[260px] px-0 py-1 font-sans text-[15px] leading-[1.7] text-on-surface"
                        />
                      </div>
                        </motion.div>
                      </AnimatePresence>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="empty-state"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: prefersReducedMotion ? 0.08 : 0.18 }}
                      className="flex-1 flex flex-col items-center justify-center text-center gap-3.5 p-6"
                    >
                      <div
                        data-purpose="notes-empty-icon-circle"
                        className="w-16 h-16 rounded-full flex items-center justify-center"
                        aria-hidden="true"
                      >
                        <FileText className="w-8 h-8 opacity-60" />
                      </div>
                      <p className="font-sans text-[14px] leading-5 text-on-surface-variant">
                        Select a note to view or edit
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>
          </section>

          {/* Delete Undo Toast (6 seconds) */}
          <AnimatePresence>
            {deletedToast && (
              <motion.div
                role="status"
                aria-live="polite"
                data-purpose="notes-delete-toast"
                data-keep-selection="true"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                transition={{ duration: 0.16 }}
                className="fixed bottom-[calc(var(--bottom-nav-h,76px)+12px)] right-6 z-50 inline-flex items-center gap-3 rounded-full border border-outline-variant bg-surface px-4 py-2 text-xs font-medium text-on-surface shadow-md"
              >
                <span>Note deleted</span>
                <button
                  type="button"
                  onClick={() => void handleUndoDelete()}
                  className="font-semibold text-primary underline underline-offset-2 cursor-pointer"
                >
                  Undo
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Promotion Modal */}
          {selectedNoteForPromotion && (
            <Modal
              open={Boolean(selectedNoteForPromotion)}
              onClose={() => {
                setSelectedNoteForPromotion(null);
                setPromotionResult(null);
              }}
              title="Promote Note to Project"
              description={`Convert "${getDisplayCardTitle(
                selectedNoteForPromotion.title,
                selectedNoteForPromotion.content
              )}" into an active tracked project.`}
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
