'use client';

import React from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Card } from '@/components/ui/card';

export interface BottomCardShellProps {
  purpose: string;
  title: React.ReactNode;
  icon: React.ReactNode;
  actionHref?: string;
  onActionClick?: () => void;
  actionLabel: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const PLUS_BTN_CLASS =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60';

/**
 * Shared card frame for the bottom 4 dashboard cards: forest-green header,
 * surface body container, and muted sage inset panel.
 */
export function BottomCardShell({
  purpose,
  title,
  icon,
  actionHref,
  onActionClick,
  actionLabel,
  children,
  footer,
}: BottomCardShellProps) {
  return (
    <Card
      as="article"
      padding="none"
      surface="lowest"
      className="flex h-full min-h-[248px] flex-col overflow-hidden min-w-0 !border-outline-variant"
      data-purpose={purpose}
    >
      {/* Forest Green Header Strip */}
      <div
        className="px-4 py-2 flex shrink-0 items-center justify-between gap-2"
        data-purpose="bottom-card-header"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            data-purpose="dashboard-forest-header-icon"
            className="flex shrink-0 items-center justify-center"
            aria-hidden="true"
          >
            {icon}
          </span>
          <h2
            data-purpose="dashboard-forest-header-title"
            className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold truncate"
          >
            {title}
          </h2>
        </div>

        {actionHref ? (
          <Link
            href={actionHref}
            aria-label={actionLabel}
            title={actionLabel}
            data-purpose="bottom-card-plus-btn"
            className={PLUS_BTN_CLASS}
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={onActionClick}
            aria-label={actionLabel}
            title={actionLabel}
            data-purpose="bottom-card-plus-btn"
            className={PLUS_BTN_CLASS}
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Surface Body + Sage Inset Panel + Optional Footer */}
      <div
        className="flex flex-1 flex-col justify-between gap-2 p-3 min-w-0"
        data-purpose="bottom-body-zone"
      >
        <div
          className="flex flex-1 flex-col rounded-[12px] border p-4 min-w-0"
          data-purpose="bottom-inset-panel"
        >
          {children}
        </div>
        {footer}
      </div>
    </Card>
  );
}

export interface BottomInsetEmptyProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  ctaHref?: string;
  ctaLabel?: string;
}

/**
 * Shared centered empty state inside bottom-card sage inset panels.
 */
export function BottomInsetEmpty({
  icon,
  title,
  description,
  ctaHref,
  ctaLabel,
}: BottomInsetEmptyProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center gap-1.5 min-h-[156px]">
      {icon && (
        <span
          data-purpose="dash-icon-badge"
          className="mb-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border"
          aria-hidden="true"
        >
          {icon}
        </span>
      )}
      <p className="font-sans text-[14px] leading-5 font-medium text-on-surface">
        {title}
      </p>
      <p className="font-sans text-[13px] leading-[18px] dash-text-muted max-w-[26ch]">
        {description}
      </p>
      {ctaHref && ctaLabel && (
        <Link
          href={ctaHref}
          className="mt-0.5 font-sans text-[12px] leading-4 font-medium dash-text-link hover:underline"
        >
          {ctaLabel}
        </Link>
      )}
    </div>
  );
}
