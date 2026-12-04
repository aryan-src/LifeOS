'use client';

import React, {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface NavHeaderTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

export interface NavHeaderTabsProps<T extends string = string> {
  items: readonly NavHeaderTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  'aria-label': string;
  'data-purpose'?: string;
  activeTabDataPurpose?: string;
  cursorDataPurpose?: string;
  className?: string;
  tabClassName?: string;
  cursorClassName?: string;
}

interface CursorPosition {
  left: number;
  width: number;
  opacity: number;
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Interactive pill tablist with a spring-animated sliding cursor background
 * and `mix-blend-difference` text inversion (inspired by @abdulali254's NavHeader).
 */
export function NavHeaderTabs<T extends string>({
  items,
  value,
  onChange,
  'aria-label': ariaLabel,
  'data-purpose': dataPurpose,
  activeTabDataPurpose,
  cursorDataPurpose,
  className,
  tabClassName,
  cursorClassName,
}: NavHeaderTabsProps<T>) {
  const prefersReducedMotion = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Map<T, HTMLButtonElement | null>>(new Map());
  const hoveredIdRef = useRef<T | null>(null);

  const [position, setPosition] = useState<CursorPosition>({
    left: 0,
    width: 0,
    opacity: 0,
  });

  const moveCursorTo = useCallback((id: T) => {
    const el = tabRefs.current.get(id);
    if (!el) return;
    const next: CursorPosition = {
      left: el.offsetLeft,
      width: el.offsetWidth,
      opacity: 1,
    };
    setPosition((prev) =>
      prev.left === next.left &&
      prev.width === next.width &&
      prev.opacity === next.opacity
        ? prev
        : next
    );
  }, []);

  const snapToActive = useCallback(() => {
    hoveredIdRef.current = null;
    moveCursorTo(value);
  }, [moveCursorTo, value]);

  useIsomorphicLayoutEffect(() => {
    moveCursorTo(hoveredIdRef.current ?? value);
  }, [value, items, moveCursorTo]);

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;

    const resync = () => moveCursorTo(hoveredIdRef.current ?? value);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(resync);
      observer.observe(container);
      tabRefs.current.forEach((btn) => {
        if (btn) observer?.observe(btn);
      });
    }

    let cancelled = false;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        if (!cancelled) resync();
      });
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [value, items, moveCursorTo]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (items.length === 0) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % items.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + items.length) % items.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = items.length - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    const targetItem = items[nextIndex];
    if (!targetItem) return;

    onChange(targetItem.id);
    tabRefs.current.get(targetItem.id)?.focus();
    moveCursorTo(targetItem.id);
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      data-purpose={dataPurpose}
      onMouseLeave={snapToActive}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          snapToActive();
        }
      }}
      className={cn(
        'relative isolate inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-outline-variant/60 bg-surface-container-lowest p-1 shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        className
      )}
    >
      {position.width > 0 && (
        <motion.span
          aria-hidden="true"
          data-purpose={cursorDataPurpose}
          initial={false}
          animate={{
            x: position.left,
            width: position.width,
            opacity: position.opacity,
          }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : {
                  type: 'spring',
                  stiffness: 440,
                  damping: 32,
                  mass: 0.75,
                }
          }
          className={cn(
            'pointer-events-none absolute top-1 bottom-1 left-0 z-0 rounded-full bg-zinc-950 dark:bg-white',
            cursorClassName
          )}
        />
      )}

      {items.map((item, idx) => {
        const isActive = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              if (el) {
                tabRefs.current.set(item.id, el);
              } else {
                tabRefs.current.delete(item.id);
              }
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            data-purpose={isActive ? activeTabDataPurpose : undefined}
            onClick={() => {
              hoveredIdRef.current = null;
              onChange(item.id);
            }}
            onMouseEnter={() => {
              hoveredIdRef.current = item.id;
              moveCursorTo(item.id);
            }}
            onFocus={() => moveCursorTo(item.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              'relative z-10 inline-flex shrink-0 cursor-pointer select-none items-center gap-1.5 rounded-full px-3.5 py-1.5 font-sans text-[12px] leading-4 font-medium text-white mix-blend-difference outline-none focus-visible:ring-2 focus-visible:ring-primary/60',
              tabClassName
            )}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
