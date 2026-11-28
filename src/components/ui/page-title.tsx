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

export interface PageHeaderProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'div' | 'header';
  children: React.ReactNode;
}

/**
 * PageHeader provides the standard hairline divider and ~32px bottom spacing
 * below page titles. Renders a transparent container (`div` by default) so
 * theme navbar `<header>` styles never create a separate band over the page.
 */
export function PageHeader({
  as: Component = 'div',
  className = '',
  children,
  ...props
}: PageHeaderProps) {
  return (
    <Component
      className={cn(
        'flex w-full shrink-0 flex-col justify-between gap-4 border-b border-outline-variant/40 pb-5 mb-8 sm:flex-row sm:items-end',
        className
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
