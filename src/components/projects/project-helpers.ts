import type { ProjectStatus } from '@/types/database.types';
import { getTodayDate } from '@/lib/utils/date';

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const PRIORITY_CONFIG: Record<
  number,
  { label: string; shortLabel: string; badgeClass: string; pillClass: string }
> = {
  4: {
    label: 'P1 Urgent',
    shortLabel: 'P1',
    badgeClass:
      'bg-error-container text-on-error-container border border-error/30 font-medium',
    pillClass: 'projects-badge-red',
  },
  3: {
    label: 'P2 High',
    shortLabel: 'P2',
    badgeClass:
      'bg-tertiary-container/60 text-on-tertiary-container border border-tertiary/30 font-medium',
    pillClass: 'projects-badge-peach',
  },
  2: {
    label: 'P3 Medium',
    shortLabel: 'P3',
    badgeClass:
      'bg-surface-container-high text-on-surface-variant border border-outline-variant/60 font-medium',
    pillClass: 'projects-badge-peach',
  },
  1: {
    label: 'P4 Low',
    shortLabel: 'P4',
    badgeClass:
      'bg-surface-container text-outline border border-outline-variant/40 font-normal',
    pillClass: 'projects-badge-neutral',
  },
};

export const STATUS_CONFIG: Record<
  ProjectStatus,
  { title: string; dotClass: string; badgeClass: string }
> = {
  backlog: {
    title: 'Backlog',
    dotClass: 'bg-outline',
    badgeClass:
      'bg-surface-container text-on-surface-variant border border-outline-variant/60',
  },
  active: {
    title: 'Active',
    dotClass: 'bg-secondary',
    badgeClass:
      'bg-secondary-container text-on-secondary-container border border-secondary/25 font-medium',
  },
  paused: {
    title: 'Paused',
    dotClass: 'bg-tertiary',
    badgeClass:
      'bg-tertiary-container/60 text-on-tertiary-container border border-tertiary/30 font-medium',
  },
  completed: {
    title: 'Completed',
    dotClass: 'bg-secondary',
    badgeClass:
      'bg-secondary-container text-on-secondary-container border border-secondary/25 font-medium',
  },
};

export function getDaysRemaining(targetDateStr: string | null): {
  days: number | null;
  label: string;
  badgeClass: string;
} {
  if (!targetDateStr) {
    return {
      days: null,
      label: 'No deadline',
      badgeClass:
        'text-outline bg-surface-container border border-outline-variant/50',
    };
  }

  const today = getTodayDate();
  if (targetDateStr === today) {
    return {
      days: 0,
      label: 'Due today',
      badgeClass:
        'text-on-tertiary-container bg-tertiary-container/60 border border-tertiary/30 font-semibold',
    };
  }

  const [tY, tM, tD] = today.split('-').map(Number);
  const [dY, dM, dD] = targetDateStr.split('-').map(Number);

  const todayMs = Date.UTC(tY, tM - 1, tD);
  const targetMs = Date.UTC(dY, dM - 1, dD);
  const diffDays = Math.round((targetMs - todayMs) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays);
    return {
      days: diffDays,
      label: `Overdue by ${overdueDays}d`,
      badgeClass:
        'text-on-error-container bg-error-container border border-error/30 font-semibold',
    };
  }

  return {
    days: diffDays,
    label: `${diffDays}d left`,
    badgeClass:
      'text-on-surface-variant bg-surface-container border border-outline-variant/60 font-medium',
  };
}

export function getBoardDeadlineBadge(targetDateStr: string | null): {
  label: string;
  pillClass: string;
} {
  if (!targetDateStr) {
    return {
      label: 'No deadline',
      pillClass: 'projects-badge-neutral',
    };
  }

  const today = getTodayDate();
  if (targetDateStr === today) {
    return {
      label: 'Due today',
      pillClass: 'projects-badge-peach',
    };
  }

  const [tY, tM, tD] = today.split('-').map(Number);
  const [dY, dM, dD] = targetDateStr.split('-').map(Number);

  const todayMs = Date.UTC(tY, tM - 1, tD);
  const targetMs = Date.UTC(dY, dM - 1, dD);
  const diffDays = Math.round((targetMs - todayMs) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      label: `Overdue by ${Math.abs(diffDays)}d`,
      pillClass: 'projects-badge-red',
    };
  }

  const monthLabel = SHORT_MONTHS[(dM || 1) - 1] || '';
  const yearSuffix = dY !== tY ? `, ${dY}` : '';
  return {
    label: `Due ${monthLabel} ${dD}${yearSuffix}`,
    pillClass: 'projects-badge-teal',
  };
}
