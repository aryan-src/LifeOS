'use client';

import React from 'react';
import Link from 'next/link';
import {
  IoHomeOutline,
  IoVideocamOutline,
  IoCameraOutline,
  IoShareSocialOutline,
  IoHeartOutline,
} from 'react-icons/io5';
import { cn } from '@/lib/utils';

export interface GradientMenuItem {
  title: string;
  icon: React.ReactNode;
  gradientFrom: string;
  gradientTo: string;
  href?: string;
}

const DEFAULT_MENU_ITEMS: GradientMenuItem[] = [
  { title: 'Home', icon: <IoHomeOutline />, gradientFrom: '#a955ff', gradientTo: '#ea51ff' },
  { title: 'Video', icon: <IoVideocamOutline />, gradientFrom: '#56CCF2', gradientTo: '#2F80ED' },
  { title: 'Photo', icon: <IoCameraOutline />, gradientFrom: '#FF9966', gradientTo: '#FF5E62' },
  { title: 'Share', icon: <IoShareSocialOutline />, gradientFrom: '#80FF72', gradientTo: '#7EE8FA' },
  { title: 'Tym', icon: <IoHeartOutline />, gradientFrom: '#ffa9c6', gradientTo: '#f434e2' },
];

export interface GradientMenuProps {
  items?: GradientMenuItem[];
  activeHref?: string;
  compact?: boolean;
  className?: string;
}

export default function GradientMenu({
  items = DEFAULT_MENU_ITEMS,
  activeHref,
  compact = false,
  className,
}: GradientMenuProps) {
  return (
    <ul className={cn('flex items-center', compact ? 'gap-2' : 'gap-6', className)}>
      {items.map(({ title, icon, gradientFrom, gradientTo, href }, idx) => {
        const isActive =
          Boolean(href && activeHref) &&
          (href === '/dashboard'
            ? activeHref === '/' || activeHref === '/dashboard' || activeHref?.startsWith('/dashboard/')
            : activeHref === href || activeHref?.startsWith(`${href}/`));

        const pillSize = compact
          ? 'w-11 h-11 hover:w-[136px]'
          : 'w-[60px] h-[60px] hover:w-[180px]';

        const innerContent = (
          <>
            {/* Gradient background on hover / active */}
            <span
              className={cn(
                'absolute inset-0 rounded-full bg-[linear-gradient(45deg,var(--gradient-from),var(--gradient-to))] transition-all duration-500 motion-reduce:transition-none',
                isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              )}
            />
            {/* Blur glow */}
            <span
              className={cn(
                'absolute top-[8px] inset-x-0 h-full rounded-full bg-[linear-gradient(45deg,var(--gradient-from),var(--gradient-to))] blur-[14px] -z-10 transition-all duration-500 motion-reduce:transition-none',
                isActive ? 'opacity-45' : 'opacity-0 group-hover:opacity-50'
              )}
            />

            {/* Icon */}
            <span
              className={cn(
                'relative z-10 transition-all duration-500 motion-reduce:transition-none delay-0',
                'group-hover:scale-0',
                isActive ? 'text-white' : 'text-on-surface-variant'
              )}
            >
              <span className={compact ? 'text-lg flex items-center' : 'text-2xl flex items-center'}>
                {icon}
              </span>
            </span>

            {/* Title */}
            <span className="absolute z-10 text-white uppercase tracking-wide text-xs font-semibold transition-all duration-500 motion-reduce:transition-none scale-0 group-hover:scale-100 delay-150 whitespace-nowrap">
              {title}
            </span>
          </>
        );

        const itemStyle = {
          '--gradient-from': gradientFrom,
          '--gradient-to': gradientTo,
        } as React.CSSProperties;

        return (
          <li key={href ?? idx} style={itemStyle} className="list-none">
            {href ? (
              <Link
                href={href}
                prefetch={true}
                aria-label={title}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative bg-surface-container-lowest border border-outline-variant/60 shadow-sm rounded-full flex items-center justify-center transition-all duration-500 motion-reduce:transition-none hover:shadow-none group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50',
                  pillSize
                )}
              >
                {innerContent}
              </Link>
            ) : (
              <div
                className={cn(
                  'relative bg-white shadow-lg rounded-full flex items-center justify-center transition-all duration-500 motion-reduce:transition-none hover:shadow-none group cursor-pointer',
                  pillSize
                )}
              >
                {innerContent}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
