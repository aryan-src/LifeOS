'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar as CalendarIcon,
  CheckSquare,
  ClipboardList,
  Clock,
  Compass,
  Flame,
  Folder,
  HelpCircle,
  IndianRupee,
  Lightbulb,
  Timer,
  X,
} from 'lucide-react';
import CalendarPopover from '@/components/ui/calendar-popover';
import { formatCalendarDate, getTodayDate, getTomorrowDate, getYesterdayDate } from '@/lib/utils/date';
import { formatEstimate, parseEstimateInput } from '@/lib/time/estimate';
import {
  DEFAULT_EXPENSE_CATEGORY_SUGGESTIONS,
  SMART_NAVIGATE_ROUTES,
  type SmartEditableField,
  type SmartInputClientContext,
  type SmartIntent,
  type SmartIntentType,
  type SmartNavigateTarget,
} from '@/lib/smart-input/types';
import { cn } from '@/lib/utils';

interface SmartInputRowProps {
  intent: SmartIntent;
  context: SmartInputClientContext;
  rawInput: string;
  onUpdate: (id: string, updater: (prev: SmartIntent) => SmartIntent) => void;
  onRemove: (id: string) => void;
  onSaveUnknownAs: (id: string, kind: 'task' | 'idea' | 'note') => void;
  onNavigateNow?: (target: SmartNavigateTarget) => void;
}

const INTENT_META: Record<
  SmartIntentType,
  { label: string; icon: React.ReactNode }
> = {
  expense: {
    label: 'Expense',
    icon: <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  task: {
    label: 'Task',
    icon: <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  assignment: {
    label: 'Assignment',
    icon: <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  habit_checkin: {
    label: 'Habit',
    icon: <Flame className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  focus_log: {
    label: 'Focus',
    icon: <Timer className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  project: {
    label: 'Project',
    icon: <Folder className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  idea: {
    label: 'Idea',
    icon: <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  navigate: {
    label: 'Go to',
    icon: <Compass className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  query: {
    label: 'Answer',
    icon: <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  unknown: {
    label: 'Unclear',
    icon: <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
};

function formatHumanDateLabel(isoDate?: string | null): string {
  if (!isoDate) return 'No date';
  const today = getTodayDate();
  if (isoDate === today) return 'Today';
  if (isoDate === getTomorrowDate()) return 'Tomorrow';
  if (isoDate === getYesterdayDate()) return 'Yesterday';
  return formatCalendarDate(isoDate, 'short') || isoDate;
}

export function SmartInputRow({
  intent,
  context,
  rawInput,
  onUpdate,
  onRemove,
  onSaveUnknownAs,
  onNavigateNow,
}: SmartInputRowProps) {
  const [editingField, setEditingField] = useState<SmartEditableField | null>(null);
  const [datePickerField, setDatePickerField] = useState<'date' | 'dueDate' | null>(null);
  const [customCategoryMode, setCustomCategoryMode] = useState(false);
  const [estimateDraft, setEstimateDraft] = useState<string>('');
  const dateContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!datePickerField) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        dateContainerRef.current &&
        !dateContainerRef.current.contains(e.target as Node)
      ) {
        setDatePickerField(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [datePickerField]);

  const meta = INTENT_META[intent.type];
  const isLowConfidence = intent.confidence < 0.8 && intent.type !== 'unknown';

  const setFieldValue = (
    field: SmartEditableField,
    value: string | number | null,
    extraPatch?: Partial<SmartIntent['fields']>,
    extraMatchedId?: string | null
  ) => {
    onUpdate(intent.id, (prev) => {
      const nextFields = {
        ...prev.fields,
        [field]: value,
        ...extraPatch,
      };

      const isFilled =
        typeof value === 'number'
          ? Number.isFinite(value) && value > 0
          : typeof value === 'string'
          ? value.trim().length > 0
          : false;

      const isOptional =
        field === 'estimated_minutes' ||
        (field === 'date' && intent.type === 'task') ||
        field === 'time';

      const nextMissing = isFilled || isOptional
        ? prev.missing.filter((m) => m !== field)
        : prev.missing.includes(field)
        ? prev.missing
        : [...prev.missing, field];

      return {
        ...prev,
        fields: nextFields,
        missing: nextMissing,
        matchedId: extraMatchedId !== undefined ? extraMatchedId : prev.matchedId,
      };
    });
  };

  if (intent.type === 'unknown') {
    return (
      <div
        data-testid="smart-input-unknown-row"
        className="flex flex-col gap-2.5 rounded-xl border border-outline-variant/40 bg-surface-container-low/70 dark:bg-zinc-900/70 p-3 text-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium text-on-surface dark:text-zinc-100">
            <HelpCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
            <span>Couldn&apos;t tell what this is</span>
          </div>
          <button
            type="button"
            onClick={() => onRemove(intent.id)}
            aria-label="Remove item"
            className="rounded-md p-1 text-on-surface-variant hover:bg-surface-container hover:text-on-surface dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        <p className="truncate font-mono text-[11px] text-on-surface-variant dark:text-zinc-400">
          &ldquo;{intent.fields.text || rawInput}&rdquo;
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSaveUnknownAs(intent.id, 'task')}
            className="inline-flex items-center gap-1 rounded-full border border-outline-variant/60 bg-surface-container-lowest dark:bg-zinc-800 px-3 py-1 text-[11px] font-medium text-on-surface dark:text-zinc-100 hover:border-[#315c4c] hover:text-[#315c4c] dark:hover:text-emerald-300 transition-colors cursor-pointer"
          >
            <CheckSquare className="h-3 w-3" aria-hidden="true" />
            <span>Save as task</span>
          </button>
          <button
            type="button"
            onClick={() => onSaveUnknownAs(intent.id, 'idea')}
            className="inline-flex items-center gap-1 rounded-full border border-outline-variant/60 bg-surface-container-lowest dark:bg-zinc-800 px-3 py-1 text-[11px] font-medium text-on-surface dark:text-zinc-100 hover:border-[#315c4c] hover:text-[#315c4c] dark:hover:text-emerald-300 transition-colors cursor-pointer"
          >
            <Lightbulb className="h-3 w-3" aria-hidden="true" />
            <span>Save as idea</span>
          </button>
          <button
            type="button"
            onClick={() => onSaveUnknownAs(intent.id, 'note')}
            className="inline-flex items-center gap-1 rounded-full border border-outline-variant/60 bg-surface-container-lowest dark:bg-zinc-800 px-3 py-1 text-[11px] font-medium text-on-surface dark:text-zinc-100 hover:border-[#315c4c] hover:text-[#315c4c] dark:hover:text-emerald-300 transition-colors cursor-pointer"
          >
            <span>Save as note</span>
          </button>
        </div>
      </div>
    );
  }

  const categoryChoices = Array.from(
    new Set([
      ...context.categories.map((c) => c.name),
      ...(intent.fields.category ? [intent.fields.category] : []),
      ...DEFAULT_EXPENSE_CATEGORY_SUGGESTIONS,
    ])
  );

  const renderDateButton = (field: 'date' | 'dueDate', value?: string | null, optional = false) => {
    const isMissing = intent.missing.includes(field);
    const label = value
      ? formatHumanDateLabel(value)
      : optional
      ? 'Add date'
      : 'Pick date';

    return (
      <div className="relative" ref={datePickerField === field ? dateContainerRef : undefined}>
        <button
          type="button"
          onClick={() => setDatePickerField((prev) => (prev === field ? null : field))}
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] tabular-nums transition-colors cursor-pointer',
            isMissing
              ? 'border-amber-500/60 bg-amber-500/10 text-amber-700 dark:text-amber-300'
              : 'border-outline-variant/50 bg-surface-container dark:bg-zinc-800/80 text-on-surface dark:text-zinc-200 hover:border-outline'
          )}
        >
          <CalendarIcon className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
          <span>{field === 'dueDate' && value ? `Due ${label}` : label}</span>
        </button>

        {datePickerField === field && (
          <div className="absolute left-0 top-full z-[95] mt-1.5 shadow-xl">
            <CalendarPopover
              selectedIsoDate={value || undefined}
              onSelectDate={(iso) => {
                setFieldValue(field, iso);
                setDatePickerField(null);
              }}
              onClear={() => {
                setFieldValue(field, null);
                setDatePickerField(null);
              }}
              onClose={() => setDatePickerField(null)}
            />
          </div>
        )}
      </div>
    );
  };

  const renderAmountControl = () => {
    const isMissing = intent.missing.includes('amount');
    const isEditing = editingField === 'amount' || isMissing;
    const amount = intent.fields.amount;

    if (isEditing) {
      return (
        <label className="inline-flex items-center gap-1 rounded-full border border-[#315c4c]/60 bg-surface-container-lowest dark:bg-zinc-900 px-2.5 py-0.5">
          <span className="font-mono text-[11px] text-on-surface-variant">₹</span>
          <input
            type="number"
            min="1"
            step="any"
            autoFocus={editingField === 'amount'}
            aria-label="Expense amount in INR"
            value={amount ?? ''}
            placeholder="Amount"
            onChange={(e) => {
              const raw = e.target.value;
              const num = raw === '' ? null : Number(raw);
              setFieldValue('amount', num && Number.isFinite(num) && num > 0 ? num : null);
            }}
            onBlur={() => {
              if (amount && amount > 0) setEditingField(null);
            }}
            className="smart-input-unstyled w-20 bg-transparent border-0 p-0 shadow-none font-mono text-[12px] tabular-nums text-on-surface dark:text-zinc-100 outline-none focus:outline-none focus:ring-0"
          />
        </label>
      );
    }

    return (
      <button
        type="button"
        onClick={() => setEditingField('amount')}
        className="inline-flex items-center rounded-full border border-outline-variant/50 bg-surface-container dark:bg-zinc-800/80 px-2.5 py-0.5 font-mono text-[12px] font-semibold tabular-nums text-on-surface dark:text-zinc-100 hover:border-[#315c4c] cursor-pointer"
        title="Click to edit amount"
      >
        ₹{Math.round(amount ?? 0).toLocaleString('en-IN')}
      </button>
    );
  };

  const renderCategoryControl = () => {
    const isMissing = intent.missing.includes('category');
    const isEditing = editingField === 'category' || isMissing;
    const category = intent.fields.category;

    if (customCategoryMode) {
      return (
        <input
          type="text"
          autoFocus
          aria-label="New category name"
          value={category || ''}
          placeholder="Category name"
          onChange={(e) =>
            setFieldValue('category', e.target.value, { categoryId: null }, null)
          }
          onBlur={() => {
            if (category?.trim()) {
              setCustomCategoryMode(false);
              setEditingField(null);
            }
          }}
          className="w-28 rounded-full border border-[#315c4c]/60 bg-surface-container-lowest dark:bg-zinc-900 px-2.5 py-0.5 text-[12px] text-on-surface dark:text-zinc-100 focus:outline-none"
        />
      );
    }

    if (isEditing) {
      return (
        <select
          aria-label="Select expense category"
          value={category || ''}
          onChange={(e) => {
            const val = e.target.value;
            if (val === '__custom__') {
              setCustomCategoryMode(true);
              return;
            }
            const matched = context.categories.find(
              (c) => c.name.toLowerCase() === val.toLowerCase()
            );
            setFieldValue(
              'category',
              val || null,
              { categoryId: matched?.id ?? null },
              matched?.id ?? null
            );
            if (val) setEditingField(null);
          }}
          className={cn(
            'rounded-full border px-2.5 py-0.5 text-[12px] font-medium focus:outline-none cursor-pointer',
            isMissing
              ? 'border-amber-500/60 bg-amber-500/10 text-amber-800 dark:text-amber-300'
              : 'border-outline-variant/60 bg-surface-container-lowest dark:bg-zinc-900 text-on-surface dark:text-zinc-100'
          )}
        >
          <option value="">Select category…</option>
          {categoryChoices.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
          <option value="__custom__">+ New category…</option>
        </select>
      );
    }

    return (
      <button
        type="button"
        onClick={() => setEditingField('category')}
        className="inline-flex items-center rounded-full border border-outline-variant/50 bg-surface-container dark:bg-zinc-800/80 px-2.5 py-0.5 text-[12px] font-medium text-on-surface dark:text-zinc-200 hover:border-[#315c4c] cursor-pointer"
        title="Click to change category"
      >
        {category || 'Other'}
      </button>
    );
  };

  const renderTextChip = (
    field: SmartEditableField,
    placeholder: string,
    fallbackDisplay?: string
  ) => {
    const val = intent.fields[field];
    const stringVal = typeof val === 'string' ? val : '';
    const isMissing = intent.missing.includes(field);
    const isEditing = editingField === field || isMissing;

    if (isEditing) {
      return (
        <input
          type="text"
          autoFocus={editingField === field}
          aria-label={placeholder}
          value={stringVal}
          placeholder={placeholder}
          onChange={(e) => setFieldValue(field, e.target.value)}
          onBlur={() => {
            if (stringVal.trim() || !isMissing) setEditingField(null);
          }}
          className={cn(
            'min-w-[110px] max-w-[200px] rounded-full border px-2.5 py-0.5 text-[12px] focus:outline-none',
            isMissing
              ? 'border-amber-500/60 bg-amber-500/10 text-on-surface dark:text-zinc-100'
              : 'border-[#315c4c]/60 bg-surface-container-lowest dark:bg-zinc-900 text-on-surface dark:text-zinc-100'
          )}
        />
      );
    }

    if (!stringVal && !fallbackDisplay) return null;

    return (
      <button
        type="button"
        onClick={() => setEditingField(field)}
        className="inline-flex max-w-[220px] items-center rounded-full border border-outline-variant/40 bg-surface-container-low dark:bg-zinc-800/60 px-2.5 py-0.5 text-[12px] text-on-surface dark:text-zinc-200 hover:border-[#315c4c] cursor-pointer"
        title={`Click to edit ${field}`}
      >
        <span className="truncate">{stringVal || fallbackDisplay}</span>
      </button>
    );
  };

  const renderEstimateChip = () => {
    const mins = intent.fields.estimated_minutes;
    const formatted = formatEstimate(mins);
    const isEditing = editingField === 'estimated_minutes';

    if (isEditing) {
      return (
        <input
          type="text"
          autoFocus
          aria-label="Estimated time"
          value={estimateDraft}
          placeholder="e.g. 90m, 1.5h"
          onChange={(e) => {
            const val = e.target.value;
            setEstimateDraft(val);
            if (val.trim() === '') {
              setFieldValue('estimated_minutes', null);
              return;
            }
            const parsed = parseEstimateInput(val);
            if (parsed !== null) {
              setFieldValue('estimated_minutes', parsed);
            }
          }}
          onBlur={() => {
            if (estimateDraft.trim() === '') {
              setFieldValue('estimated_minutes', null);
            } else {
              const parsed = parseEstimateInput(estimateDraft);
              if (parsed !== null) {
                setFieldValue('estimated_minutes', parsed);
              }
            }
            setEditingField(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              (e.currentTarget as HTMLInputElement).blur();
            }
          }}
          className="w-24 rounded-full border border-[#315c4c]/60 bg-surface-container-lowest dark:bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] text-on-surface dark:text-zinc-100 focus:outline-none"
        />
      );
    }

    if (!formatted) return null;

    return (
      <button
        type="button"
        data-testid="smart-estimate-chip"
        onClick={() => {
          setEstimateDraft(formatted);
          setEditingField('estimated_minutes');
        }}
        className="inline-flex items-center gap-1 rounded-full border border-outline-variant/50 bg-surface-container dark:bg-zinc-800/80 px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-on-surface dark:text-zinc-200 hover:border-[#315c4c] cursor-pointer"
        title="Click to edit estimated time"
      >
        <Timer className="h-3 w-3 opacity-75 shrink-0" aria-hidden="true" />
        <span>~{formatted}</span>
      </button>
    );
  };

  return (
    <div
      data-testid={`smart-input-row-${intent.type}`}
      className="flex items-start justify-between gap-2 rounded-xl border border-outline-variant/40 bg-surface-container-lowest dark:bg-zinc-900/90 px-3 py-2 text-xs shadow-2xs transition-colors"
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
        {/* Intent Type Badge */}
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#315c4c]/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#315c4c] dark:bg-emerald-500/15 dark:text-emerald-300">
          {meta.icon}
          <span>{meta.label}</span>
        </span>

        {/* Type-specific fields */}
        {intent.type === 'expense' && (
          <>
            {renderAmountControl()}
            {renderCategoryControl()}
            {renderTextChip('note', 'Add note')}
            {renderDateButton('date', intent.fields.date)}
          </>
        )}

        {intent.type === 'task' && (
          <>
            {renderTextChip('title', 'Task title')}
            {renderEstimateChip()}
            {renderDateButton('date', intent.fields.date, true)}
            {editingField === 'time' ? (
              <input
                type="time"
                autoFocus
                aria-label="Task time"
                value={intent.fields.time || ''}
                onChange={(e) => setFieldValue('time', e.target.value || null)}
                onBlur={() => setEditingField(null)}
                className="rounded-full border border-[#315c4c]/60 bg-surface-container-lowest dark:bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-on-surface dark:text-zinc-100 focus:outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditingField('time')}
                className="inline-flex items-center gap-1 rounded-full border border-outline-variant/50 bg-surface-container dark:bg-zinc-800/80 px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-on-surface-variant dark:text-zinc-300 hover:border-[#315c4c] cursor-pointer"
              >
                <Clock className="h-3 w-3" aria-hidden="true" />
                <span>{intent.fields.time || 'Time'}</span>
              </button>
            )}
          </>
        )}

        {intent.type === 'assignment' && (
          <>
            {renderTextChip('title', 'Assignment title')}
            {renderTextChip('course', 'Course', 'General')}
            {renderEstimateChip()}
            {renderDateButton('dueDate', intent.fields.dueDate ?? intent.fields.date)}
            {intent.matchedId && (
              <span className="rounded-full bg-secondary/10 px-2 py-0.5 font-mono text-[10px] text-secondary dark:text-emerald-300">
                Update
              </span>
            )}
          </>
        )}

        {intent.type === 'habit_checkin' && (
          <>
            {renderTextChip('habit', 'Habit name')}
            {renderDateButton('date', intent.fields.date)}
            {!intent.matchedId && intent.fields.habit && (
              <span className="rounded-full border border-outline-variant/50 px-2 py-0.5 font-mono text-[10px] text-on-surface-variant dark:text-zinc-400">
                New habit
              </span>
            )}
          </>
        )}

        {intent.type === 'focus_log' && (
          <>
            {editingField === 'minutes' || intent.missing.includes('minutes') ? (
              <label className="inline-flex items-center gap-1 rounded-full border border-[#315c4c]/60 bg-surface-container-lowest dark:bg-zinc-900 px-2.5 py-0.5">
                <input
                  type="number"
                  min="1"
                  max="720"
                  autoFocus={editingField === 'minutes'}
                  aria-label="Focus duration in minutes"
                  value={intent.fields.minutes ?? ''}
                  placeholder="Mins"
                  onChange={(e) => {
                    const num = e.target.value === '' ? null : Number(e.target.value);
                    setFieldValue(
                      'minutes',
                      num && Number.isFinite(num) && num > 0 ? Math.round(num) : null
                    );
                  }}
                  onBlur={() => {
                    if (intent.fields.minutes && intent.fields.minutes > 0) {
                      setEditingField(null);
                    }
                  }}
                  className="smart-input-unstyled w-16 bg-transparent border-0 p-0 shadow-none font-mono text-[12px] tabular-nums text-on-surface dark:text-zinc-100 outline-none focus:outline-none focus:ring-0"
                />
                <span className="font-mono text-[11px] text-on-surface-variant">m</span>
              </label>
            ) : (
              <button
                type="button"
                onClick={() => setEditingField('minutes')}
                className="inline-flex items-center rounded-full border border-outline-variant/50 bg-surface-container dark:bg-zinc-800/80 px-2.5 py-0.5 font-mono text-[12px] font-semibold tabular-nums text-on-surface dark:text-zinc-100 hover:border-[#315c4c] cursor-pointer"
              >
                {intent.fields.minutes}m
              </button>
            )}
            {renderTextChip('label', 'Focus label')}
            {renderDateButton('date', intent.fields.date)}
          </>
        )}

        {intent.type === 'project' && (
          <>
            {renderTextChip('name', 'Project name')}
            {intent.matchedId && (
              <span className="rounded-full bg-secondary/10 px-2 py-0.5 font-mono text-[10px] text-secondary dark:text-emerald-300">
                Update
              </span>
            )}
          </>
        )}

        {intent.type === 'idea' && renderTextChip('text', 'Idea or thought')}

        {intent.type === 'navigate' && (
          <button
            type="button"
            onClick={() => {
              const target = intent.fields.target as SmartNavigateTarget | undefined;
              if (target && target in SMART_NAVIGATE_ROUTES) {
                onNavigateNow?.(target);
              }
            }}
            className="inline-flex items-center gap-1 rounded-full border border-outline-variant/50 bg-surface-container px-2.5 py-0.5 text-[12px] font-medium capitalize text-on-surface dark:bg-zinc-800 dark:text-zinc-100 hover:border-[#315c4c] cursor-pointer"
          >
            <span>Open {intent.fields.target || 'page'}</span>
          </button>
        )}

        {isLowConfidence && (
          <span
            data-testid="low-confidence-badge"
            className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-700 dark:text-amber-300"
          >
            <AlertCircle className="h-3 w-3" aria-hidden="true" />
            <span>Check this</span>
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => onRemove(intent.id)}
        aria-label="Remove item"
        title="Remove"
        className="mt-0.5 shrink-0 rounded-md p-1 text-on-surface-variant hover:bg-surface-container hover:text-on-surface dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
