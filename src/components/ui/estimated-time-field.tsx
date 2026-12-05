'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { Clock, X } from 'lucide-react';
import {
  ESTIMATE_PRESET_MINUTES,
  formatEstimate,
  parseEstimateInput,
} from '@/lib/time/estimate';
import { cn } from '@/lib/utils';

export interface EstimatedTimeFieldProps {
  value: number | null;
  onChange: (minutes: number | null) => void;
  onValidityChange?: (isValid: boolean) => void;
  label?: string;
  compact?: boolean;
  id?: string;
  className?: string;
}

export function EstimatedTimeField({
  value,
  onChange,
  onValidityChange,
  label = 'Estimated time',
  compact = false,
  id,
  className,
}: EstimatedTimeFieldProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const [rawText, setRawText] = useState<string>(() =>
    value != null ? formatEstimate(value) : ''
  );
  const [touched, setTouched] = useState(false);
  const isFocusedRef = useRef(false);

  // Keep visible text synced when `value` changes from outside (presets, modal reset, clear)
  useEffect(() => {
    if (isFocusedRef.current) return;
    setRawText(value != null ? formatEstimate(value) : '');
    setTouched(false);
    onValidityChange?.(true);
  }, [value, onValidityChange]);

  const trimmed = rawText.trim();
  const parsedValue = trimmed === '' ? null : parseEstimateInput(trimmed);
  const hasInvalidText = trimmed !== '' && parsedValue === null;

  const handleChipClick = (preset: number) => {
    if (value === preset) {
      setRawText('');
      setTouched(false);
      onChange(null);
      onValidityChange?.(true);
      return;
    }
    setRawText(formatEstimate(preset));
    setTouched(false);
    onChange(preset);
    onValidityChange?.(true);
  };

  const handleTextChange = (next: string) => {
    setRawText(next);
    const nextTrimmed = next.trim();
    if (nextTrimmed === '') {
      onChange(null);
      onValidityChange?.(true);
      return;
    }
    const parsed = parseEstimateInput(nextTrimmed);
    if (parsed !== null) {
      onChange(parsed);
      onValidityChange?.(true);
    } else {
      onChange(null);
      onValidityChange?.(false);
    }
  };

  const handleBlur = () => {
    isFocusedRef.current = false;
    setTouched(true);
    if (trimmed === '') {
      onChange(null);
      onValidityChange?.(true);
      return;
    }
    const parsed = parseEstimateInput(trimmed);
    if (parsed !== null) {
      setRawText(formatEstimate(parsed));
      onChange(parsed);
      onValidityChange?.(true);
    } else {
      onValidityChange?.(false);
    }
  };

  const handleClear = () => {
    setRawText('');
    setTouched(false);
    onChange(null);
    onValidityChange?.(true);
  };

  return (
    <div
      data-no-refocus="true"
      className={cn('flex flex-col gap-1.5 min-w-0', className)}
    >
      <div className="flex items-center justify-between gap-2 min-w-0">
        <label
          htmlFor={inputId}
          className={cn(
            'inline-flex items-center gap-1.5 font-sans font-semibold text-on-surface tracking-wide',
            compact ? 'text-[11px] text-on-surface-variant' : 'text-xs'
          )}
        >
          <Clock className="h-3.5 w-3.5 text-outline shrink-0" aria-hidden="true" />
          <span>{label}</span>
          {!compact && (
            <span className="font-normal text-on-surface-variant">(Optional)</span>
          )}
        </label>
        {(value !== null || rawText !== '') && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleClear}
            className="inline-flex items-center gap-0.5 text-[11px] font-mono text-on-surface-variant hover:text-error transition-colors cursor-pointer shrink-0"
            aria-label="Clear estimated time"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
        {ESTIMATE_PRESET_MINUTES.map((preset) => {
          const labelStr = formatEstimate(preset);
          const isSelected = value === preset;
          return (
            <button
              key={preset}
              type="button"
              aria-pressed={isSelected}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleChipClick(preset)}
              className={cn(
                'rounded-full border font-mono tabular-nums transition-colors cursor-pointer shrink-0',
                compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
                isSelected
                  ? 'bg-secondary-container text-on-secondary-container border-secondary/40 font-semibold'
                  : 'bg-surface-container text-on-surface-variant border-outline-variant/60 hover:bg-surface-container-high hover:text-on-surface'
              )}
            >
              {labelStr}
            </button>
          );
        })}

        <input
          id={inputId}
          type="text"
          value={rawText}
          aria-label={label}
          placeholder="e.g. 45m, 1.5h, 3 ghante"
          onFocus={() => {
            isFocusedRef.current = true;
          }}
          onChange={(e) => handleTextChange(e.target.value)}
          onBlur={handleBlur}
          className={cn(
            'min-w-[130px] flex-1 rounded-xl border bg-surface-container-low font-mono text-on-surface placeholder:font-sans placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest transition-colors',
            compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
            touched && hasInvalidText
              ? 'border-error focus:border-error'
              : 'border-outline-variant focus:border-secondary'
          )}
        />
      </div>

      {touched && hasInvalidText && (
        <p className="font-sans text-[11px] text-error leading-snug">
          Enter 5m–24h (e.g. 45m, 1.5h, 2h 30m, 3 ghante).
        </p>
      )}
    </div>
  );
}
