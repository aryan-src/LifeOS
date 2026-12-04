import React from 'react';
import { cn } from '@/lib/utils';

export interface PageTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  as?: 'h1' | 'h2' | 'h3';
  isDashboardGreeting?: boolean;
  children: React.ReactNode;
}

/**
 * PageTitle provides the unified responsive Playfair Display headline style
 * for page headers across LifeOS.
 *
 * Spec:
 * - Font: Playfair Display, semibold (600), no italics
 * - Size: ~44px on desktop (clamp 1.75rem - 2.75rem), ~36px tablet, ~28px mobile
 * - Dashboard Greeting: ~48px on desktop (clamp 1.875rem - 3rem)
 * - Line-height: ~1.1
 * - Letter-spacing: -0.01em
 * - Color: on-surface
 * - Clean wrapping on narrow screens (break-words)
 */
export function PageTitle({
  as: Component = 'h1',
  isDashboardGreeting = false,
  className = '',
  children,
  ...props
}: PageTitleProps) {
  return (
    <Component
      className={`break-words font-serif text-page-title ${
        isDashboardGreeting ? 'text-dashboard-greeting' : ''
      } font-semibold tracking-tight text-on-surface ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}

export interface PageHeaderProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** Page heading string (auto-wrapped in PageTitle) or custom heading node (e.g. with back button). */
  title?: React.ReactNode;
  /** Optional subtitle / right-hand metadata (e.g. Dashboard date line). */
  subtitle?: React.ReactNode;
  /** Optional right-hand action controls group (wraps cleanly on narrow screens). */
  actions?: React.ReactNode;
  /** Uses the larger Dashboard greeting scale on PageTitle when title is a string. */
  isDashboardGreeting?: boolean;
  /** Vertical alignment between left heading and right slot ('center' for controls, 'baseline' for Dashboard date). */
  align?: 'center' | 'baseline';
  /** Optional raw children fallback; rendered directly inside the header container when provided. */
  children?: React.ReactNode;
}

/**
 * PageHeader provides the shared transparent page header matching Dashboard:
 * - Renders a `<div>` so theme navbar `<header>` overrides never paint a band box.
 * - Includes the container-width hairline `border-b`, `pb-4`, and `mb-2` (32px below
 *   divider inside standard `gap-6` workspace columns).
 */
export function PageHeader({
  title,
  subtitle,
  actions,
  isDashboardGreeting = false,
  align = 'center',
  className = '',
  children,
  ...props
}: PageHeaderProps) {
  const alignmentClasses =
    align === 'baseline'
      ? 'gap-2 sm:flex-row sm:items-baseline'
      : 'gap-4 md:flex-row md:items-center';

  return (
    <div
      className={cn(
        'flex w-full shrink-0 flex-col justify-between border-b border-outline-variant/40 pb-4 mb-2',
        alignmentClasses,
        className
      )}
      {...props}
    >
      {children ?? (
        <>
          <div className="min-w-0">
            {typeof title === 'string' || typeof title === 'number' ? (
              <PageTitle isDashboardGreeting={isDashboardGreeting}>{title}</PageTitle>
            ) : (
              title
            )}
          </div>

          {(actions || subtitle) && (
            <div className="flex flex-wrap items-center gap-2.5 md:justify-end">
              {actions}
              {subtitle && (
                <div className="font-mono text-label-sm text-on-surface-variant">
                  {subtitle}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
