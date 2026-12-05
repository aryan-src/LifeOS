'use client';

import React, { useId } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

export type PageWindowItem = number | 'ellipsis';

/**
 * Computes a windowed page list of at most 7 slots.
 * Always includes page 1 and total, keeping the active page and its neighbors visible.
 */
export function getPageWindow(page: number, total: number): PageWindowItem[] {
  const safeTotal = Math.max(1, Math.floor(Number.isFinite(total) ? total : 1));
  if (safeTotal <= 7) {
    return Array.from({ length: safeTotal }, (_, i) => i + 1);
  }

  const safePage = Math.max(1, Math.min(safeTotal, Math.floor(Number.isFinite(page) ? page : 1)));

  if (safePage <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis', safeTotal];
  }

  if (safePage >= safeTotal - 3) {
    return [
      1,
      'ellipsis',
      safeTotal - 4,
      safeTotal - 3,
      safeTotal - 2,
      safeTotal - 1,
      safeTotal,
    ];
  }

  return [1, 'ellipsis', safePage - 1, safePage, safePage + 1, 'ellipsis', safeTotal];
}

export interface ContinuousPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
  shimmer?: boolean;
  activePageDataPurpose?: string;
}

export function ContinuousPagination({
  page,
  totalPages,
  onPageChange,
  className,
  shimmer = false,
  activePageDataPurpose,
}: ContinuousPaginationProps) {
  const uid = useId();
  const reducedMotion = useReducedMotion();
  const safeTotal = Math.max(1, Math.floor(Number.isFinite(totalPages) ? totalPages : 1));
  const safePage = Math.max(1, Math.min(safeTotal, Math.floor(Number.isFinite(page) ? page : 1)));
  const items = getPageWindow(safePage, safeTotal);

  const isFirst = safePage <= 1;
  const isLast = safePage >= safeTotal;

  const baseButtonClass =
    'relative inline-flex h-9 w-9 max-[400px]:h-8 max-[400px]:w-8 items-center justify-center rounded-[8px] border border-outline-variant bg-surface-container-lowest font-mono text-xs font-medium text-on-surface transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 select-none';

  return (
    <nav
      aria-label="Pagination"
      className={cn('inline-flex items-center gap-[6px]', className)}
    >
      <motion.button
        type="button"
        aria-label="Previous page"
        aria-disabled={isFirst}
        disabled={isFirst}
        whileHover={reducedMotion || isFirst ? undefined : { y: -2 }}
        whileTap={reducedMotion || isFirst ? undefined : { scale: 0.96 }}
        transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 450, damping: 30 }}
        onClick={() => {
          if (!isFirst) onPageChange(safePage - 1);
        }}
        className={cn(
          baseButtonClass,
          isFirst ? 'opacity-40 cursor-not-allowed hover:bg-surface-container-lowest' : 'cursor-pointer'
        )}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </motion.button>

      {items.map((item, idx) => {
        if (item === 'ellipsis') {
          return (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="inline-flex h-9 w-9 max-[400px]:h-8 max-[400px]:w-8 items-center justify-center font-mono text-xs text-on-surface-variant select-none"
            >
              …
            </span>
          );
        }

        const isActive = item === safePage;

        return (
          <motion.button
            key={item}
            type="button"
            aria-label={`Page ${item}`}
            aria-current={isActive ? 'page' : undefined}
            data-purpose={isActive ? activePageDataPurpose : undefined}
            whileHover={reducedMotion || isActive ? undefined : { y: -2 }}
            whileTap={reducedMotion ? undefined : { scale: 0.96 }}
            transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 450, damping: 30 }}
            onClick={() => {
              if (!isActive) onPageChange(item);
            }}
            className={cn(
              baseButtonClass,
              'overflow-hidden cursor-pointer',
              isActive && 'border-transparent text-stone-50 dark:text-stone-900'
            )}
          >
            {isActive && (
              <motion.span
                layoutId={reducedMotion ? undefined : `pagination-pill-${uid}`}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 32 }
                }
                className="absolute inset-0 rounded-[8px] bg-gradient-to-tr from-stone-900 to-stone-700 dark:from-stone-100 dark:to-stone-300"
                aria-hidden="true"
              />
            )}
            {isActive && shimmer && !reducedMotion && (
              <motion.span
                aria-hidden="true"
                initial={{ x: '-100%' }}
                animate={{ x: '200%' }}
                transition={{ repeat: Infinity, duration: 2.2, ease: 'linear' }}
                className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent"
              />
            )}
            <span className="relative z-10 tabular-nums">{item}</span>
          </motion.button>
        );
      })}

      <motion.button
        type="button"
        aria-label="Next page"
        aria-disabled={isLast}
        disabled={isLast}
        whileHover={reducedMotion || isLast ? undefined : { y: -2 }}
        whileTap={reducedMotion || isLast ? undefined : { scale: 0.96 }}
        transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 450, damping: 30 }}
        onClick={() => {
          if (!isLast) onPageChange(safePage + 1);
        }}
        className={cn(
          baseButtonClass,
          isLast ? 'opacity-40 cursor-not-allowed hover:bg-surface-container-lowest' : 'cursor-pointer'
        )}
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </motion.button>
    </nav>
  );
}
