'use client';

import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
} from 'react';
import { createPortal } from 'react-dom';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  CornerDownLeft,
  Loader2,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  commitSmartIntents,
  getSmartInputClientContext,
  undoSmartIntents,
} from '@/lib/actions/smart-input';
import { SMART_INPUT_MAX_LENGTH } from '@/lib/smart-input/schema';
import {
  SMART_INPUT_HINT,
  SMART_NAVIGATE_ROUTES,
  type SmartInputApiResponse,
  type SmartInputClientContext,
  type SmartInputFailureReason,
  type SmartIntent,
  type SmartNavigateTarget,
  type SmartUndoToken,
} from '@/lib/smart-input/types';
import { getTodayDate } from '@/lib/utils/date';
import { useUIStore } from '@/lib/store/use-ui-store';
import { SmartInputRow } from './smart-input-row';
import { isSmartQueryEnabled } from '@/lib/feature-flags';
import { BorderBeam } from '@/components/ui/border-beam-search';
import { cn } from '@/lib/utils';

const HISTORY_LIMIT = 10;
const UNDO_DURATION_MS = 6000;

interface ToastState {
  type: 'success' | 'error';
  message: string;
  undoTokens?: SmartUndoToken[];
}

export interface SmartInputBarProps {
  onNavigate?: (route: string) => void;
  onRefresh?: () => void;
}

export function SmartInputBar({ onNavigate, onRefresh }: SmartInputBarProps = {}) {
  const router = useContext(AppRouterContext);
  const prefersReducedMotion = useReducedMotion();
  const [, startRefreshTransition] = useTransition();

  const smartInputTrigger = useUIStore((s) => s.smartInputTrigger);

  const [isExpanded, setIsExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [lastParsedInput, setLastParsedInput] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parseFailureReason, setParseFailureReason] =
    useState<SmartInputFailureReason | null>(null);
  const [previewIntents, setPreviewIntents] = useState<SmartIntent[] | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const [context, setContext] = useState<SmartInputClientContext>(() => ({
    todayDate: getTodayDate(),
    categories: [],
    habits: [],
    projects: [],
    assignments: [],
    tasks: [],
  }));

  // In-memory recall history (last 10 inputs, never persisted to disk)
  const historyRef = useRef<string[]>([]);
  const historyCursorRef = useRef<number>(-1);
  const draftBeforeHistoryRef = useRef<string>('');

  const containerRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const clearToastTimer = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearToastTimer(), [clearToastTimer]);

  const showToast = useCallback(
    (nextToast: ToastState, durationMs: number = UNDO_DURATION_MS) => {
      clearToastTimer();
      setToast(nextToast);
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, durationMs);
    },
    [clearToastTimer]
  );

  const loadContext = useCallback(async () => {
    try {
      const ctx = await getSmartInputClientContext();
      if (ctx) setContext(ctx);
    } catch {
      // Non-fatal in preview or offline states
    }
  }, []);

  const expandAndFocus = useCallback(
    (prefill?: string) => {
      setIsExpanded(true);
      setParseError(null);
      setParseFailureReason(null);
      if (typeof prefill === 'string' && prefill.length > 0) {
        setInput(prefill);
        setPreviewIntents(null);
      }
      loadContext();
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        if (prefill && inputRef.current) {
          const len = inputRef.current.value.length;
          inputRef.current.setSelectionRange(len, len);
        }
      });
    },
    [loadContext]
  );

  const collapseBar = useCallback((clearText = false) => {
    setIsExpanded(false);
    setPreviewIntents(null);
    setParseError(null);
    setParseFailureReason(null);
    historyCursorRef.current = -1;
    if (clearText) {
      setInput('');
      setLastParsedInput('');
    }
    inputRef.current?.blur();
  }, []);

  // Respond to card "+" actions via Zustand trigger
  useEffect(() => {
    if (!smartInputTrigger) return;
    expandAndFocus(smartInputTrigger.prefill);
  }, [smartInputTrigger, expandAndFocus]);

  // Listen for custom DOM trigger event ('open-smart-input')
  useEffect(() => {
    const handleOpenEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ prefill?: string }>).detail;
      expandAndFocus(detail?.prefill);
    };
    window.addEventListener('open-smart-input', handleOpenEvent);
    return () => window.removeEventListener('open-smart-input', handleOpenEvent);
  }, [expandAndFocus]);

  // Global keyboard shortcut: Cmd/Ctrl + K focuses & expands bar; Escape collapses
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        expandAndFocus();
        return;
      }
      if (e.key === 'Escape' && isExpanded) {
        e.preventDefault();
        collapseBar(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [expandAndFocus, collapseBar, isExpanded]);

  // Click outside collapses expanded bar (unless interacting with preview calendar/rows inside container or portaled sheet)
  useEffect(() => {
    if (!isExpanded) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inContainer = containerRef.current?.contains(target);
      const inPreview = previewRef.current?.contains(target);
      if (!inContainer && !inPreview) {
        collapseBar(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isExpanded, collapseBar]);

  const recordHistory = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const next = [clean, ...historyRef.current.filter((item) => item !== clean)].slice(
      0,
      HISTORY_LIMIT
    );
    historyRef.current = next;
    historyCursorRef.current = -1;
  };

  const navigateImmediately = useCallback(
    (target: SmartNavigateTarget) => {
      const route = SMART_NAVIGATE_ROUTES[target];
      if (!route) return;
      collapseBar(true);
      if (onNavigate) {
        onNavigate(route);
      } else {
        router?.push(route);
      }
    },
    [collapseBar, onNavigate, router]
  );

  const queryEnabled = isSmartQueryEnabled();
  const queryIntents = queryEnabled
    ? (previewIntents || []).filter((item) => item.type === 'query')
    : [];
  const writeOrNavIntents = (previewIntents || []).filter(
    (item) => item.type !== 'query'
  );

  const actionableIntents = writeOrNavIntents.filter(
    (item) => item.type !== 'unknown' && item.type !== 'navigate'
  );
  const hasUnknownOnly =
    Boolean(previewIntents?.length) &&
    (previewIntents || []).every(
      (item) => item.type === 'unknown' || item.type === 'query'
    );
  const hasMissingRequired = writeOrNavIntents.some(
    (item) => item.type !== 'unknown' && item.missing.length > 0
  );
  const canConfirmAll =
    Boolean(previewIntents?.length) &&
    actionableIntents.length > 0 &&
    !hasMissingRequired &&
    !isSaving;

  const commitAndRefresh = useCallback(
    async (intentsToCommit: SmartIntent[]) => {
      if (isSaving || intentsToCommit.length === 0) return;
      setIsSaving(true);
      setParseError(null);

      try {
        const result = await commitSmartIntents(intentsToCommit);
        if (!result.success) {
          setParseError(result.error || 'Could not save action.');
          setIsSaving(false);
          return;
        }

        recordHistory(input);
        collapseBar(true);
        setIsSaving(false);

        showToast({
          type: 'success',
          message: 'Saved.',
          undoTokens: result.undoTokens,
        });

        loadContext();
        startRefreshTransition(() => {
          onRefresh?.();
          router?.refresh();
        });
        window.dispatchEvent(
          new CustomEvent('lifeos:smart-input-committed', {
            detail: { modules: result.affectedModules },
          })
        );
      } catch {
        setIsSaving(false);
        setParseError('Failed to save changes. Please try again.');
      }
    },
    [isSaving, input, collapseBar, showToast, loadContext, onRefresh, router]
  );

  const handleConfirmAll = useCallback(async () => {
    if (!previewIntents || !canConfirmAll) return;
    await commitAndRefresh(actionableIntents);
  }, [previewIntents, canConfirmAll, commitAndRefresh, actionableIntents]);

  const handleUndo = async () => {
    if (!toast?.undoTokens?.length) return;
    const tokens = toast.undoTokens;
    clearToastTimer();
    setToast({ type: 'success', message: 'Undoing…' });

    try {
      const res = await undoSmartIntents(tokens);
      if (res.success) {
        showToast({ type: 'success', message: 'Undone.' }, 2500);
        loadContext();
        startRefreshTransition(() => {
          onRefresh?.();
          router?.refresh();
        });
      } else {
        showToast({ type: 'error', message: res.error || 'Failed to undo.' }, 4000);
      }
    } catch {
      showToast({ type: 'error', message: 'Failed to undo.' }, 4000);
    }
  };

  const handleParseSubmit = async (forceReparse = false) => {
    const trimmed = input.trim();
    if (!trimmed || isParsing || isSaving) return;

    // Second Enter confirms all ready rows when input hasn't changed
    if (!forceReparse && previewIntents && trimmed === lastParsedInput) {
      if (canConfirmAll) {
        await handleConfirmAll();
      }
      return;
    }

    setIsParsing(true);
    setParseError(null);
    setParseFailureReason(null);

    try {
      const res = await fetch('/api/smart-input', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: trimmed }),
      });

      const data = (await res.json()) as Partial<SmartInputApiResponse>;

      if (!res.ok || data.reason) {
        setIsParsing(false);
        setPreviewIntents(null);
        setParseFailureReason(data.reason || 'model_error');
        return;
      }

      const parsedIntents = Array.isArray(data.intents) ? data.intents : null;
      if (!parsedIntents || parsedIntents.length === 0) {
        setIsParsing(false);
        setPreviewIntents(null);
        setParseFailureReason('schema_invalid');
        return;
      }

      recordHistory(trimmed);
      setLastParsedInput(trimmed);
      setIsParsing(false);

      if (
        parsedIntents.length === 1 &&
        parsedIntents[0].type === 'navigate' &&
        parsedIntents[0].fields.target &&
        parsedIntents[0].fields.target in SMART_NAVIGATE_ROUTES
      ) {
        navigateImmediately(parsedIntents[0].fields.target as SmartNavigateTarget);
        return;
      }

      setPreviewIntents(parsedIntents);
    } catch {
      setIsParsing(false);
      setPreviewIntents(null);
      setParseFailureReason('model_error');
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleParseSubmit();
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      collapseBar(false);
      return;
    }

    if (e.key === 'ArrowUp' && !previewIntents) {
      const history = historyRef.current;
      if (history.length === 0) return;
      e.preventDefault();
      if (historyCursorRef.current === -1) {
        draftBeforeHistoryRef.current = input;
      }
      const nextCursor = Math.min(history.length - 1, historyCursorRef.current + 1);
      historyCursorRef.current = nextCursor;
      setInput(history[nextCursor]);
      return;
    }

    if (e.key === 'ArrowDown' && !previewIntents && historyCursorRef.current >= 0) {
      e.preventDefault();
      const nextCursor = historyCursorRef.current - 1;
      historyCursorRef.current = nextCursor;
      setInput(
        nextCursor === -1 ? draftBeforeHistoryRef.current : historyRef.current[nextCursor]
      );
    }
  };

  const handleRowUpdate = (id: string, updater: (prev: SmartIntent) => SmartIntent) => {
    setPreviewIntents((prev) =>
      prev ? prev.map((row) => (row.id === id ? updater(row) : row)) : prev
    );
  };

  const handleRowRemove = (id: string) => {
    setPreviewIntents((prev) => {
      if (!prev) return null;
      const filtered = prev.filter((row) => row.id !== id);
      return filtered.length > 0 ? filtered : null;
    });
  };

  const handleSaveUnknownAs = async (
    id: string,
    kind: 'task' | 'idea' | 'note'
  ) => {
    const targetRow = previewIntents?.find((r) => r.id === id);
    const rawText = targetRow?.fields.text?.trim() || input.trim();
    if (!rawText) return;

    const syntheticIntent: SmartIntent =
      kind === 'task'
        ? {
            id,
            type: 'task',
            confidence: 1,
            fields: { title: rawText, date: null },
            missing: [],
          }
        : kind === 'idea'
        ? {
            id,
            type: 'idea',
            confidence: 1,
            fields: { text: rawText, note: 'idea' },
            missing: [],
          }
        : {
            id,
            type: 'idea',
            confidence: 1,
            fields: { text: rawText, note: 'note' },
            missing: [],
          };

    await commitAndRefresh([syntheticIntent]);
  };

  const previewNode =
    isExpanded && (previewIntents || parseFailureReason || parseError) ? (
      <motion.div
        ref={previewRef}
        data-purpose="smart-input-preview"
        initial={prefersReducedMotion ? false : { opacity: 0.96, y: isMobileViewport ? 12 : 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={prefersReducedMotion ? undefined : { opacity: 0, y: isMobileViewport ? 12 : 4 }}
        transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.1 }}
        className={cn(
          'border border-outline-variant/60 bg-surface-container-lowest dark:bg-surface-container-low text-on-surface shadow-2xl',
          isMobileViewport
            ? 'fixed inset-x-0 bottom-0 z-[80] rounded-t-2xl border-x-0 border-b-0 p-4 pb-6 max-h-[75vh] overflow-y-auto'
            : 'md:absolute md:left-0 md:right-0 md:top-[calc(100%+8px)] md:z-50 md:rounded-2xl md:p-3'
        )}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && canConfirmAll) {
            const tag = (e.target as HTMLElement)?.tagName;
            if (tag !== 'BUTTON' && tag !== 'SELECT') {
              e.preventDefault();
              handleConfirmAll();
            }
          }
        }}
      >
        {/* Mobile Bottom Sheet Handle */}
        <div
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-outline-variant/60 md:hidden"
          aria-hidden="true"
        />

        {parseFailureReason && (
          <div
            role="alert"
            data-testid="smart-input-unavailable"
            data-reason={parseFailureReason}
            className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-error/30 bg-error-container/70 px-3 py-2.5 text-xs text-on-error-container"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="font-medium">Smart input is unavailable right now</span>
            </div>
            <button
              type="button"
              onClick={() => handleParseSubmit(true)}
              disabled={isParsing}
              data-testid="smart-input-retry-btn"
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-current/25 bg-surface-container-lowest/90 dark:bg-zinc-900 px-2.5 py-1 font-mono text-[11px] font-semibold text-on-surface dark:text-zinc-100 hover:bg-surface-container transition-colors cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {parseError && (
          <div
            role="alert"
            className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-error/30 bg-error-container/70 px-3 py-2 text-xs text-on-error-container"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{parseError}</span>
            </div>
          </div>
        )}

        {previewIntents && previewIntents.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between px-0.5 font-mono text-[10px] uppercase tracking-wider text-on-surface-variant">
              <span>
                {previewIntents.length === 1
                  ? '1 parsed action'
                  : `${previewIntents.length} parsed actions`}
              </span>
              <span>Esc cancels · Click any pill to edit</span>
            </div>

            {queryIntents.length > 0 && (
              <div className="flex flex-col gap-1.5" data-purpose="smart-input-query-answers">
                {queryIntents.map((q) => (
                  <div
                    key={q.id}
                    data-purpose="smart-input-query-answer"
                    className="rounded-xl border border-secondary/30 bg-secondary-container/40 px-3 py-2 text-[13px] text-on-surface"
                  >
                    <span className="font-mono text-[10px] uppercase tracking-wider text-secondary block mb-0.5">
                      {q.fields.queryFn || 'Answer'}
                    </span>
                    <p className="font-sans leading-snug">
                      {q.fields.queryAnswer || 'No answer available.'}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              {writeOrNavIntents.map((intent) => (
                <SmartInputRow
                  key={intent.id}
                  intent={intent}
                  context={context}
                  rawInput={input}
                  onUpdate={handleRowUpdate}
                  onRemove={handleRowRemove}
                  onSaveUnknownAs={handleSaveUnknownAs}
                  onNavigateNow={navigateImmediately}
                />
              ))}
            </div>

            {!hasUnknownOnly && (
              <div className="mt-1 flex items-center justify-between gap-2 border-t border-outline-variant/30 pt-2">
                <span className="font-mono text-[11px] text-on-surface-variant">
                  {hasMissingRequired
                    ? 'Fill highlighted field(s) to confirm'
                    : 'Press Enter to save all'}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => collapseBar(false)}
                    className="rounded-full border border-outline-variant/50 px-3 py-1 font-sans text-[12px] font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!canConfirmAll}
                    onClick={handleConfirmAll}
                    data-testid="smart-input-confirm-btn"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#315c4c] px-3.5 py-1 font-sans text-[12px] font-medium text-white shadow-xs hover:bg-[#274b3e] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    {isSaving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {isSaving
                        ? 'Saving…'
                        : actionableIntents.length > 1
                        ? `Save all (${actionableIntents.length})`
                        : 'Save'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </motion.div>
    ) : null;

  const mobileBackdropNode =
    isMounted && isExpanded && isMobileViewport
      ? createPortal(
          <div
            aria-hidden="true"
            onClick={() => collapseBar(false)}
            className="fixed inset-0 z-[38] bg-black/35 backdrop-blur-[1px] md:hidden"
          />,
          document.body
        )
      : null;

  const toastNode = isMounted
    ? createPortal(
        <AnimatePresence>
          {toast && (
            <motion.div
              data-testid="smart-input-toast"
              role="status"
              initial={prefersReducedMotion ? false : { opacity: 0.96, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: 8 }}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.12 }}
              className={cn(
                'fixed bottom-[calc(var(--bottom-nav-h,76px)+12px)] right-4 z-[90] md:right-6 flex items-center gap-3 rounded-full border px-4 py-2 text-xs font-medium shadow-xl',
                toast.type === 'success'
                  ? 'border-[#315c4c]/35 bg-surface-container-lowest text-on-surface dark:border-emerald-700/50 dark:bg-surface-container-low dark:text-on-surface'
                  : 'border-error/40 bg-error-container text-on-error-container'
              )}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-[#315c4c] dark:text-emerald-400 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{toast.message}</span>
              {toast.undoTokens && toast.undoTokens.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndo}
                  data-testid="smart-input-undo-btn"
                  className="inline-flex items-center gap-1 rounded-full bg-[#315c4c] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white hover:bg-[#274b3e] transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Undo</span>
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )
    : null;

  return (
    <>
      {mobileBackdropNode}

      <div
        ref={containerRef}
        data-purpose="smart-input-container"
        className={cn(
          'relative flex items-center transition-all duration-200',
          isExpanded
            ? 'max-md:fixed max-md:inset-x-0 max-md:top-0 max-md:z-[75] max-md:h-12 max-md:bg-surface/95 max-md:px-3 max-md:backdrop-blur-md md:flex-1 md:max-w-xl lg:max-w-2xl md:mx-auto'
            : 'md:flex-1 md:max-w-md md:mx-auto'
        )}
      >
        {/* Compact mobile trigger button when collapsed */}
        {!isExpanded && (
          <button
            type="button"
            onClick={() => expandAndFocus()}
            aria-label="Open smart input (⌘K)"
            title="Smart Input (⌘K)"
            data-purpose="smart-input-mobile-trigger"
            className="flex md:hidden h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315c4c]/50"
          >
            <Sparkles className="h-4 w-4 text-[#315c4c] dark:text-emerald-400" aria-hidden="true" />
          </button>
        )}

        {/* Main expandable bar (always shown on md+, full-width on mobile when expanded) */}
        <BorderBeam
          size="line"
          colorVariant="colorful"
          duration={3.1}
          borderRadius={9999}
          className={cn('w-full', isExpanded ? 'block' : 'hidden md:block')}
        >
          <div
            className={cn(
              'w-full flex items-center gap-2 rounded-full border px-3 py-1 transition-all',
              isExpanded
                ? 'border-[#315c4c]/60 bg-surface-container-lowest dark:bg-zinc-900 shadow-sm ring-2 ring-[#315c4c]/15'
                : 'border-outline-variant/50 bg-surface-container-low/90 hover:border-outline-variant hover:bg-surface-container-lowest dark:bg-zinc-900/70'
            )}
          >
          {isParsing ? (
            <Loader2
              data-testid="smart-input-spinner"
              className="h-3.5 w-3.5 shrink-0 animate-spin text-[#315c4c] dark:text-emerald-400"
              aria-hidden="true"
            />
          ) : (
            <Sparkles
              className="h-3.5 w-3.5 shrink-0 text-[#315c4c] dark:text-emerald-400"
              aria-hidden="true"
            />
          )}

          <input
            ref={inputRef}
            type="text"
            value={input}
            maxLength={SMART_INPUT_MAX_LENGTH}
            onFocus={() => {
              if (!isExpanded) expandAndFocus();
            }}
            onChange={(e) => {
              setInput(e.target.value);
              setParseError(null);
              setParseFailureReason(null);
              if (previewIntents && e.target.value.trim() !== lastParsedInput) {
                setPreviewIntents(null);
              }
            }}
            onKeyDown={handleInputKeyDown}
            placeholder={SMART_INPUT_HINT}
            aria-label="Universal smart input"
            data-purpose="smart-input-field"
            className="smart-input-unstyled min-w-0 flex-1 bg-transparent border-0 p-0 shadow-none font-sans text-[13px] leading-5 text-on-surface dark:text-zinc-100 placeholder:text-on-surface-variant/75 dark:placeholder:text-zinc-400 outline-none focus:outline-none focus:ring-0"
          />

          {input.length > 240 && (
            <span className="shrink-0 font-mono text-[10px] tabular-nums text-on-surface-variant">
              {input.length}/{SMART_INPUT_MAX_LENGTH}
            </span>
          )}

          {isExpanded && input.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setInput('');
                setPreviewIntents(null);
                setParseError(null);
                setParseFailureReason(null);
                inputRef.current?.focus();
              }}
              aria-label="Clear smart input"
              className="shrink-0 rounded-full p-0.5 text-on-surface-variant hover:bg-surface-container hover:text-on-surface cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          {!isExpanded ? (
            <kbd className="hidden md:inline-block shrink-0 rounded-md border border-outline-variant/50 bg-surface-container px-1.5 py-0.5 font-mono text-[10px] text-on-surface-variant">
              ⌘K
            </kbd>
          ) : (
            <button
              type="button"
              disabled={isParsing || !input.trim()}
              onClick={() => handleParseSubmit(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#315c4c] px-2.5 py-0.5 font-mono text-[11px] font-medium text-white hover:bg-[#274b3e] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <span>{previewIntents ? 'Parse' : 'Go'}</span>
              <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
          </div>
        </BorderBeam>

        {/* Preview Card (Desktop dropdown inline; Mobile bottom-sheet portaled outside backdrop-blur header) */}
        {!isMobileViewport && <AnimatePresence>{previewNode}</AnimatePresence>}
        {isMounted && isMobileViewport
          ? createPortal(<AnimatePresence>{previewNode}</AnimatePresence>, document.body)
          : null}
      </div>

      {toastNode}
    </>
  );
}
