import React from 'react';
import {
  LayoutGrid,
  Folder,
  ClipboardList,
  CheckCircle2,
  Wallet,
  FileText,
  Settings,
} from 'lucide-react';

export interface NavItem {
  title: string;
  icon: React.ReactNode;
  href: string;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  {
    title: 'Dashboard',
    icon: <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    href: '/dashboard',
  },
  {
    title: 'Projects',
    icon: <Folder className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    href: '/projects',
  },
  {
    title: 'Assignments',
    icon: <ClipboardList className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    href: '/assignments',
  },
  {
    title: 'Habits',
    icon: <CheckCircle2 className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    href: '/habits',
  },
  {
    title: 'Expenses',
    icon: <Wallet className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    href: '/finances',
  },
  {
    title: 'Notes',
    icon: <FileText className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    href: '/notes',
  },
];

export const ALL_DOCK_ITEMS: NavItem[] = [
  ...PRIMARY_NAV_ITEMS,
  {
    title: 'Settings',
    icon: <Settings className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    href: '/settings',
  },
];

export function isNavRouteActive(
  pathname: string | null | undefined,
  href: string
): boolean {
  if (!pathname) return false;
  if (href === '/' || href === '/dashboard') {
    return pathname === '/' || pathname === '/dashboard' || pathname.startsWith('/dashboard/');
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
