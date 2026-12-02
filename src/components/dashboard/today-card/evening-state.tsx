'use client';

import React, { useState, useEffect } from 'react';
import { Check, Moon } from 'lucide-react';
import type { DailyCheckIn, MoodRating, StreakState } from '@/lib/daily-loop/types';
import { upsertDailyCheckIn } from '@/lib/actions/daily-loop';
import { EmptyState } from '@/components/ui/empty-state';

export interface FinishedTodayItem {
  id: string;
  title: string;
  meta: string;
}

export interface EveningStateProps {
  initialCheckIn: DailyCheckIn | null;
  finishedItems: FinishedTodayItem[];
  streakState: StreakState;
  isDevMockActive?: boolean;
  onCheckInSaved?: (saved: DailyCheckIn) => void;
}

interface MoodOption {
  value: MoodRating;
  label: string;
  emoji: string;
}

const MOOD_OPTIONS: MoodOption[] = [
  { value: 'exhausted', label: 'Exhausted', emoji: '😫' },
  { value: 'tough', label: 'Tough', emoji: '😕' },
  { value: 'neutral', label: 'Neutral', emoji: '😐' },
  { value: 'good', label: 'Good', emoji: '🙂' },
  { value: 'great', label: 'Great', emoji: '🤩' },
];

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

export function EveningState({
  initialCheckIn,
  finishedItems,
  streakState,
  isDevMockActive = false,
  onCheckInSaved,
}: EveningStateProps) {
  const [savedCheckIn, setSavedCheckIn] = useState<DailyCheckIn | null>(initialCheckIn);
  const [selectedMood, setSelectedMood] = useState<MoodRating>(initialCheckIn?.mood ?? 'good');
  const [reflectionText, setReflectionText] = useState<string>(
    initialCheckIn?.reflection_text ?? ''
  );
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setSavedCheckIn(initialCheckIn);
    if (initialCheckIn) {
      setSelectedMood(initialCheckIn.mood);
      setReflectionText(initialCheckIn.reflection_text ?? '');
    }
  }, [initialCheckIn]);

  const hasUnsavedChanges =
    !savedCheckIn ||
    savedCheckIn.mood !== selectedMood ||
    (savedCheckIn.reflection_text ?? '') !== reflectionText.trim();

  const handleSaveCheckIn = async () => {
    if (isSaving) return;

    const trimmedReflection = reflectionText.trim();
    const finishedTitles = finishedItems.map((item) => item.title);

    if (isDevMockActive) {
      const mockSaved: DailyCheckIn = {
        id: savedCheckIn?.id || 'dev-mock-check-in',
        user_id: 'dev-mock',
        check_in_date: new Date().toISOString().slice(0, 10),
        mood: selectedMood,
        reflection_text: trimmedReflection || null,
        finished_task_titles: finishedTitles,
      };
      setSavedCheckIn(mockSaved);
      setStatusMessage({
        type: 'success',
        text: 'Preview saved locally (Dev Mock ON — no DB write).',
      });
      onCheckInSaved?.(mockSaved);
      return;
    }

    setIsSaving(true);
    setStatusMessage(null);

    try {
      const res = await upsertDailyCheckIn({
        mood: selectedMood,
        reflectionText: trimmedReflection || null,
        finishedTaskTitles: finishedTitles,
      });

      if (!res.success || !res.data) {
        setStatusMessage({
          type: 'error',
          text: res.error || 'Could not save check-in. Please try again.',
        });
        return;
      }

      setSavedCheckIn(res.data);
      setStatusMessage({
        type: 'success',
        text: savedCheckIn
          ? 'Evening check-in updated for today.'
          : 'Day closed and reflection saved.',
      });
      onCheckInSaved?.(res.data);
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Network error saving check-in.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void handleSaveCheckIn();
    }
  };

  const visibleFinished = finishedItems;
  const { currentStreak, isTodayQualified, streakPreview } = streakState;

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
      <div className="flex flex-1 min-h-0 flex-col gap-2.5 overflow-y-auto pr-0.5">
        {/* Heading Prompt */}
        <div className="flex shrink-0 flex-col gap-0.5">
          <h3 className="font-sans text-headline-sm sm:text-headline-md font-semibold tracking-tight text-on-surface">
            How was today?
          </h3>
          <p className="font-sans text-body-xs sm:text-body-sm text-on-surface-variant">
            Take a mindful pause to log your reflection
          </p>
        </div>

        {/* 5-Mood Selector */}
        <div
          className="flex shrink-0 items-center justify-between rounded-xl border border-outline-variant bg-surface-container px-2.5 py-1.5"
          role="radiogroup"
          aria-label="Today's mood rating"
          data-purpose="today-featured-block"
        >
          {MOOD_OPTIONS.map((option) => {
            const isSelected = selectedMood === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={option.label}
                title={option.label}
                onClick={() => {
                  setSelectedMood(option.value);
                  setStatusMessage(null);
                }}
                className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl text-xl sm:text-2xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 ${
                  isSelected
                    ? 'scale-105 border border-primary/50 bg-surface-container-lowest shadow-xs ring-2 ring-primary/20'
                    : 'opacity-80 hover:bg-background hover:opacity-100'
                }`}
              >
                {option.emoji}
              </button>
            );
          })}
        </div>

        {/* What You Finished Today */}
        <div className="flex flex-1 min-h-0 flex-col">
          <div className="mb-1.5 flex shrink-0 items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-outline">
              What you finished today
            </span>
            <span
              className="font-mono text-[11px] font-medium text-primary"
              style={LINING_NUMS_STYLE}
            >
              {finishedItems.length} done
            </span>
          </div>

          {visibleFinished.length === 0 ? (
            <EmptyState compact={true} title="No completed items logged yet today." />
          ) : (
            <div
              className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5"
              data-purpose="today-evening-finished-list"
            >
              {visibleFinished.map((item) => (
                <div
                  key={item.id}
                  data-purpose="today-task-row"
                  className="flex min-h-[38px] items-center justify-between gap-2.5 rounded-xl border border-outline-variant bg-background px-4 py-1.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
                      <Check className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden="true" />
                    </span>
                    <p className="truncate font-sans text-[13px] font-medium text-outline line-through">
                      {item.title}
                    </p>
                  </div>
                  <span
                    className="shrink-0 font-mono text-[11px] text-outline"
                    style={LINING_NUMS_STYLE}
                  >
                    {item.meta}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Reflection Input */}
        <div className="relative flex items-center">
          <input
            type="text"
            value={reflectionText}
            onChange={(e) => {
              setReflectionText(e.target.value);
              setStatusMessage(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Anything to remember?"
            aria-label="Daily reflection note"
            maxLength={1000}
            className="w-full rounded-xl border border-outline-variant bg-background px-3 py-1.5 pr-10 font-sans text-body-sm text-on-surface placeholder:text-outline transition-colors focus:border-primary focus:outline-none"
          />
          <kbd className="pointer-events-none absolute right-2.5 rounded border border-outline-variant bg-surface-container-lowest px-1 font-mono text-[10px] text-outline">
            ↵
          </kbd>
        </div>

        {statusMessage && (
          <p
            className={`font-sans text-label-sm ${
              statusMessage.type === 'success' ? 'text-primary' : 'text-error'
            }`}
          >
            {statusMessage.text}
          </p>
        )}
      </div>

      {/* Footer CTA & Streak Preview */}
      <div className="flex shrink-0 flex-col gap-1.5 border-t border-outline-variant/60 pt-2">
        <button
          type="button"
          onClick={() => void handleSaveCheckIn()}
          disabled={isSaving}
          data-purpose="today-start-focus-btn"
          className={`flex h-8 w-full items-center justify-center gap-2 rounded-lg font-sans text-[12px] font-medium transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 ${
            savedCheckIn && !hasUnsavedChanges
              ? 'border border-outline-variant bg-surface-container text-primary hover:bg-surface-container-high'
              : 'bg-primary text-on-primary hover:opacity-90'
          }`}
        >
          <Moon className="h-4 w-4" aria-hidden="true" />
          <span>
            {isSaving
              ? 'Saving...'
              : !savedCheckIn
              ? 'Close the day'
              : hasUnsavedChanges
              ? 'Update check-in'
              : 'Day closed ✓'}
          </span>
        </button>

        <div className="flex items-center justify-center gap-1.5 font-mono text-label-sm text-on-surface-variant">
          <span>Streak:</span>
          <span className="font-semibold text-on-surface" style={LINING_NUMS_STYLE}>
            {isTodayQualified
              ? `${currentStreak} ${currentStreak === 1 ? 'day' : 'days'}`
              : `${streakPreview.current} → ${streakPreview.next}`}
          </span>
        </div>
      </div>
    </div>
  );
}
