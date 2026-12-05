export type NoteSaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface NoteDraftSnapshot {
  id: string | null;
  title: string;
  content: string;
  tags: string[];
}

export interface NoteSaveResult {
  success: boolean;
  noteId?: string;
  error?: string;
}

export interface NoteAutosaveDeps {
  createNote: (snapshot: NoteDraftSnapshot) => Promise<NoteSaveResult>;
  updateNote: (
    noteId: string,
    snapshot: NoteDraftSnapshot
  ) => Promise<NoteSaveResult>;
  onStatusChange?: (status: NoteSaveStatus, error?: string | null) => void;
  debounceMs?: number;
  backoffScheduleMs?: number[];
}

export function isDraftMeaningfullyEmpty(snapshot: NoteDraftSnapshot): boolean {
  return snapshot.title.trim().length === 0 && snapshot.content.trim().length === 0;
}

function snapshotsEqual(a: NoteDraftSnapshot, b: NoteDraftSnapshot): boolean {
  if (a.id !== b.id) return false;
  if (a.title !== b.title) return false;
  if (a.content !== b.content) return false;
  if (a.tags.length !== b.tags.length) return false;
  return a.tags.every((tag, idx) => tag === b.tags[idx]);
}

/**
 * Race-free debounced autosave controller for inline note editing:
 * - Guards initial createNote with an in-flight mutex so fast keystrokes never create duplicates.
 * - Never persists an empty untitled draft.
 * - Flushes immediately on note switch, visibilitychange, pagehide, or unmount.
 * - Retries failed writes automatically with exponential backoff while keeping editor text intact.
 */
export class NoteAutosaveController {
  private readonly deps: NoteAutosaveDeps;
  private readonly debounceMs: number;
  private readonly backoffScheduleMs: number[];

  private noteId: string | null;
  private latestSnapshot: NoteDraftSnapshot;
  private lastSavedSnapshot: NoteDraftSnapshot;
  private dirtyVersion = 0;
  private savedVersion = 0;
  private status: NoteSaveStatus;

  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retryAttempt = 0;
  private inFlightPromise: Promise<NoteSaveResult> | null = null;
  private disposed = false;

  constructor(initialSnapshot: NoteDraftSnapshot, deps: NoteAutosaveDeps) {
    this.deps = deps;
    this.debounceMs = deps.debounceMs ?? 800;
    this.backoffScheduleMs = deps.backoffScheduleMs ?? [1500, 3000, 6000];
    this.noteId = initialSnapshot.id;
    this.latestSnapshot = {
      ...initialSnapshot,
      tags: [...initialSnapshot.tags],
    };
    this.lastSavedSnapshot = {
      ...initialSnapshot,
      tags: [...initialSnapshot.tags],
    };
    this.status = initialSnapshot.id ? 'saved' : 'idle';
  }

  getNoteId(): string | null {
    return this.noteId;
  }

  getStatus(): NoteSaveStatus {
    return this.status;
  }

  private setStatus(status: NoteSaveStatus, error?: string | null) {
    this.status = status;
    this.deps.onStatusChange?.(status, error ?? null);
  }

  private clearTimers() {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  updateDraft(nextSnapshot: Omit<NoteDraftSnapshot, 'id'> | NoteDraftSnapshot) {
    if (this.disposed) return;

    const normalized: NoteDraftSnapshot = {
      ...nextSnapshot,
      id: this.noteId,
      tags: [...nextSnapshot.tags],
    };

    if (snapshotsEqual(normalized, this.latestSnapshot)) {
      return;
    }

    this.latestSnapshot = normalized;
    this.dirtyVersion++;
    this.retryAttempt = 0;

    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }

    if (!this.noteId && isDraftMeaningfullyEmpty(normalized)) {
      if (this.debounceTimer) {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = null;
      }
      this.savedVersion = this.dirtyVersion;
      this.setStatus('idle');
      return;
    }

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      void this.commitNow();
    }, this.debounceMs);
  }

  async flush(): Promise<{ discarded: boolean; saved: boolean; noteId: string | null }> {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }

    if (this.inFlightPromise) {
      await this.inFlightPromise;
    }

    if (!this.noteId && isDraftMeaningfullyEmpty(this.latestSnapshot)) {
      this.setStatus('idle');
      return { discarded: true, saved: false, noteId: null };
    }

    if (this.dirtyVersion === this.savedVersion && this.status !== 'error') {
      return { discarded: false, saved: Boolean(this.noteId), noteId: this.noteId };
    }

    const res = await this.commitNow();
    return {
      discarded: false,
      saved: res.success,
      noteId: this.noteId,
    };
  }

  async retry(): Promise<NoteSaveResult> {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.retryAttempt = 0;
    return this.commitNow();
  }

  private async commitNow(): Promise<NoteSaveResult> {
    if (this.inFlightPromise) {
      return this.inFlightPromise;
    }

    if (!this.noteId && isDraftMeaningfullyEmpty(this.latestSnapshot)) {
      this.savedVersion = this.dirtyVersion;
      this.setStatus('idle');
      return { success: true };
    }

    if (
      this.noteId &&
      snapshotsEqual(this.latestSnapshot, this.lastSavedSnapshot) &&
      this.dirtyVersion === this.savedVersion &&
      this.status === 'saved'
    ) {
      return { success: true, noteId: this.noteId };
    }

    const run = async (): Promise<NoteSaveResult> => {
      let lastRes: NoteSaveResult = { success: true, noteId: this.noteId ?? undefined };

      while (!this.disposed) {
        const versionAtStart = this.dirtyVersion;
        const snapshotToSave: NoteDraftSnapshot = {
          ...this.latestSnapshot,
          id: this.noteId,
          tags: [...this.latestSnapshot.tags],
        };

        if (!this.noteId && isDraftMeaningfullyEmpty(snapshotToSave)) {
          this.savedVersion = versionAtStart;
          this.setStatus('idle');
          return { success: true };
        }

        this.setStatus('saving');

        try {
          if (!this.noteId) {
            const createRes = await this.deps.createNote(snapshotToSave);
            if (!createRes.success || !createRes.noteId) {
              lastRes = {
                success: false,
                error: createRes.error || "Couldn't save",
              };
              this.handleFailure(lastRes.error);
              return lastRes;
            }
            this.noteId = createRes.noteId;
            this.lastSavedSnapshot = { ...snapshotToSave, id: this.noteId };
            this.savedVersion = versionAtStart;
            lastRes = { success: true, noteId: this.noteId };
          } else {
            const updateRes = await this.deps.updateNote(this.noteId, snapshotToSave);
            if (!updateRes.success) {
              lastRes = {
                success: false,
                error: updateRes.error || "Couldn't save",
              };
              this.handleFailure(lastRes.error);
              return lastRes;
            }
            this.lastSavedSnapshot = { ...snapshotToSave, id: this.noteId };
            this.savedVersion = versionAtStart;
            lastRes = { success: true, noteId: this.noteId };
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Couldn't save";
          lastRes = { success: false, error: msg };
          this.handleFailure(msg);
          return lastRes;
        }

        if (this.dirtyVersion === this.savedVersion) {
          this.retryAttempt = 0;
          this.setStatus('saved');
          return lastRes;
        }
      }

      return lastRes;
    };

    const promise = run().finally(() => {
      this.inFlightPromise = null;
    });
    this.inFlightPromise = promise;
    return promise;
  }

  private handleFailure(message?: string) {
    this.setStatus('error', message || "Couldn't save");
    if (this.disposed) return;

    const delay =
      this.backoffScheduleMs[this.retryAttempt] ??
      this.backoffScheduleMs[this.backoffScheduleMs.length - 1];
    if (this.retryAttempt < this.backoffScheduleMs.length && typeof delay === 'number') {
      this.retryAttempt++;
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null;
        if (!this.disposed) {
          void this.commitNow();
        }
      }, delay);
    }
  }

  dispose() {
    this.disposed = true;
    this.clearTimers();
  }
}
