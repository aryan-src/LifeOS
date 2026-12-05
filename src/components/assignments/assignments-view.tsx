'use client';

import React, { useState, useOptimistic, useTransition, useMemo, useEffect } from 'react';
import type { AssignmentWithProject } from '@/lib/actions/assignments';
import type { AssignmentStatus } from '@/types/database.types';
import {
  createAssignment,
  updateAssignmentStatus,
  gradeAssignment,
  updateAssignment,
  deleteAssignment,
} from '@/lib/actions/assignments';
import { AssignmentCard } from './assignment-card';
import { AssignmentRow } from './assignment-row';
import { AssignmentModal } from './assignment-modal';
import { GradeModal } from './grade-modal';
import { AssignmentsSummaryCards } from './assignments-summary-cards';
import { formatEstimate } from '@/lib/time/estimate';
import { PageTitle } from '@/components/ui/page-title';
import {
  NavHeaderTabs,
  type NavHeaderTabItem,
} from '@/components/ui/nav-header-tabs';
import './assignments-viewport.css';
import {
  FOUR_COLUMNS,
  getAssignmentPriority,
  getSubjectBadgeStyle,
} from './assignment-helpers';
import {
  Columns3,
  List,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Calendar,
  AlertTriangle,
  Database,
  ExternalLink,
  ChevronDown,
  Award,
  Edit,
  Trash2,
} from 'lucide-react';
import {
  dueDateToCalendarDate,
  formatCalendarDate,
  APP_TIMEZONE,
} from '@/lib/utils/date';
import { daysBetweenDateStrings } from '@/lib/daily-loop/business-logic';

interface ProjectOption {
  id: string;
  title: string;
  slug: string;
}

interface AssignmentsViewProps {
  initialAssignments: AssignmentWithProject[];
  projects: ProjectOption[];
  initialError?: string | null;
  isSchemaMissing?: boolean;
  userTimezone?: string;
}

type OptimisticAction =
  | { type: 'status'; id: string; status: AssignmentStatus }
  | {
      type: 'grade';
      id: string;
      marks_achieved: number;
      total_marks: number;
    }
  | { type: 'delete'; id: string }
  | { type: 'create'; assignment: AssignmentWithProject }
  | { type: 'update'; assignment: AssignmentWithProject };

type SortOption = 'due_asc' | 'due_desc' | 'title_asc' | 'score_desc';
type AssignmentViewMode = 'due_date' | 'by_course' | 'kanban' | 'list';

const ASSIGNMENT_VIEW_TABS: readonly NavHeaderTabItem<AssignmentViewMode>[] = [
  { id: 'due_date', label: 'Due date' },
  { id: 'by_course', label: 'Course' },
  {
    id: 'kanban',
    label: 'Board',
    icon: <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 'list',
    label: 'List',
    icon: <List className="w-3.5 h-3.5" aria-hidden="true" />,
  },
];

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

function BentoAssignmentRow({
  assignment,
  today,
  timeZone,
  compact = false,
  onStatusChange,
  onGradeClick,
  onEditClick,
  onDeleteClick,
}: {
  assignment: AssignmentWithProject;
  today: string;
  timeZone: string;
  compact?: boolean;
  onStatusChange: (id: string, status: AssignmentStatus) => void;
  onGradeClick: (assignment: AssignmentWithProject) => void;
  onEditClick: (assignment: AssignmentWithProject) => void;
  onDeleteClick: (id: string) => void;
}) {
  const calendarDueDate = assignment.due_date
    ? dueDateToCalendarDate(assignment.due_date, timeZone)
    : null;
  const isOverdue =
    calendarDueDate !== null &&
    calendarDueDate < today &&
    assignment.status !== 'submitted' &&
    assignment.status !== 'graded';
  const isDueToday = calendarDueDate === today;
  const formattedEstimate = formatEstimate(assignment.estimated_minutes);

  const pct =
    assignment.marks_achieved !== null &&
    assignment.total_marks !== null &&
    assignment.total_marks > 0
      ? Math.round((assignment.marks_achieved / assignment.total_marks) * 100)
      : null;

  return (
    <div
      data-purpose="assignment-bento-row"
      className="flex flex-col gap-2 py-3 px-4 border-b border-outline-variant/40 last:border-b-0 hover:bg-surface-container-low/50 transition-colors"
    >
      <div className="flex items-start justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span
              className={`font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md border shrink-0 ${getSubjectBadgeStyle(
                assignment.subject
              )}`}
            >
              {assignment.subject}
            </span>
            {assignment.status === 'graded' && pct !== null && (
              <span
                className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md bg-secondary-container text-on-secondary-container border border-secondary/25"
                style={LINING_NUMS_STYLE}
              >
                {assignment.marks_achieved}/{assignment.total_marks} ({pct}%)
              </span>
            )}
          </div>

          <p className="font-sans text-[13.5px] font-medium text-on-surface leading-snug break-words">
            {assignment.title}
          </p>

          <div
            className="flex items-center gap-1.5 text-[11px] font-mono"
            style={LINING_NUMS_STYLE}
            suppressHydrationWarning
          >
            {isOverdue ? (
              <AlertTriangle size={12} className="text-error shrink-0" aria-hidden="true" />
            ) : isDueToday ? (
              <Clock size={12} className="text-on-tertiary-container shrink-0" aria-hidden="true" />
            ) : (
              <Calendar size={12} className="text-outline shrink-0" aria-hidden="true" />
            )}
            <span
              className={
                isOverdue
                  ? 'text-error font-medium'
                  : isDueToday
                  ? 'text-on-tertiary-container font-medium'
                  : 'text-on-surface-variant'
              }
            >
              {calendarDueDate ? formatCalendarDate(calendarDueDate, 'short') : 'No due date'}
              {isOverdue && ' (Overdue)'}
              {isDueToday && ' (Today)'}
            </span>
            {formattedEstimate && (
              <span
                data-purpose="assignment-estimate-badge"
                className="inline-flex items-center gap-1 rounded-md border border-outline-variant/60 bg-surface-container px-1.5 py-0.5 text-[10px] text-on-surface-variant shrink-0"
              >
                {formattedEstimate}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {assignment.status === 'submitted' ? (
            <button
              type="button"
              onClick={() => onGradeClick(assignment)}
              className="inline-flex items-center gap-1 rounded-lg bg-secondary-container px-2 py-1 font-sans text-[11px] font-medium text-on-secondary-container hover:opacity-90 cursor-pointer"
            >
              <Award size={11} aria-hidden="true" />
              <span>Grade</span>
            </button>
          ) : (
            <select
              aria-label={`Status for ${assignment.title}`}
              value={assignment.status}
              onChange={(e) =>
                onStatusChange(assignment.id, e.target.value as AssignmentStatus)
              }
              className={`rounded-lg border border-outline-variant bg-surface-container-low px-2 py-1 font-mono text-[11px] text-on-surface cursor-pointer focus:outline-none focus:border-secondary ${
                compact ? 'max-w-[116px]' : ''
              }`}
            >
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="submission_pending">Pending</option>
              <option value="submitted">Submitted</option>
              <option value="graded">Graded</option>
            </select>
          )}

          <button
            type="button"
            onClick={() => onEditClick(assignment)}
            title="Edit assignment"
            aria-label={`Edit ${assignment.title}`}
            className="p-1 text-outline hover:text-on-surface rounded transition-colors cursor-pointer"
          >
            <Edit size={13} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteClick(assignment.id)}
            title="Delete assignment"
            aria-label={`Delete ${assignment.title}`}
            className="p-1 text-outline hover:text-error rounded transition-colors cursor-pointer"
          >
            <Trash2 size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function AssignmentsView({
  initialAssignments,
  projects,
  initialError,
  isSchemaMissing = false,
  userTimezone,
}: AssignmentsViewProps) {
  const [viewMode, setViewMode] = useState<AssignmentViewMode>('due_date');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('due_asc');
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError || null);
  const [isRetrying, setIsRetrying] = useState(false);

  // Modal states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createDefaultStatus, setCreateDefaultStatus] = useState<AssignmentStatus>('not_started');
  const [createDefaultDueDate, setCreateDefaultDueDate] = useState<string | undefined>(undefined);
  const [editingAssignment, setEditingAssignment] = useState<AssignmentWithProject | null>(null);
  const [gradingAssignment, setGradingAssignment] = useState<AssignmentWithProject | null>(null);

  const [, startTransition] = useTransition();

  // Optimistic assignments state
  const [optimisticAssignments, setOptimisticAssignments] = useOptimistic(
    initialAssignments,
    (state: AssignmentWithProject[], action: OptimisticAction) => {
      switch (action.type) {
        case 'status':
          return state.map((item) =>
            item.id === action.id ? { ...item, status: action.status } : item
          );
        case 'grade':
          return state.map((item) =>
            item.id === action.id
              ? {
                  ...item,
                  status: 'graded' as AssignmentStatus,
                  marks_achieved: action.marks_achieved,
                  total_marks: action.total_marks,
                }
              : item
          );
        case 'delete':
          return state.filter((item) => item.id !== action.id);
        case 'create':
          return [action.assignment, ...state];
        case 'update':
          return state.map((item) =>
            item.id === action.assignment.id ? { ...action.assignment } : item
          );
        default:
          return state;
      }
    }
  );

  // Global keyboard shortcut for ⌘N / Ctrl+N
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n') {
        const target = e.target as HTMLElement;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
          return;
        }
        e.preventDefault();
        setEditingAssignment(null);
        setCreateDefaultStatus('not_started');
        setCreateDefaultDueDate(undefined);
        setIsCreateOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Distinct subjects for filter dropdown
  const subjects = useMemo(() => {
    const set = new Set<string>();
    optimisticAssignments.forEach((a) => {
      if (a.subject) set.add(a.subject);
    });
    return Array.from(set).sort();
  }, [optimisticAssignments]);

  const userTz =
    userTimezone ||
    (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : APP_TIMEZONE) ||
    APP_TIMEZONE;
  const today = dueDateToCalendarDate(new Date().toISOString(), userTz);

  // Filtered and Sorted assignments
  const filteredAssignments = useMemo(() => {
    const filtered = optimisticAssignments.filter((a) => {
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = a.title.toLowerCase().includes(query);
        const matchesSubject = a.subject.toLowerCase().includes(query);
        const matchesProject =
          a.project?.title?.toLowerCase().includes(query) ||
          a.project?.slug?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesSubject && !matchesProject) return false;
      }

      if (selectedSubject !== 'all' && a.subject !== selectedSubject) {
        return false;
      }

      if (selectedPriority !== 'all') {
        const p = getAssignmentPriority(a, today, userTz);
        if (p !== selectedPriority) return false;
      }

      if (selectedStatus !== 'all' && a.status !== selectedStatus) {
        return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'due_asc') {
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        const dateA = dueDateToCalendarDate(a.due_date, userTz);
        const dateB = dueDateToCalendarDate(b.due_date, userTz);
        return dateA.localeCompare(dateB);
      }
      if (sortBy === 'due_desc') {
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        const dateA = dueDateToCalendarDate(a.due_date, userTz);
        const dateB = dueDateToCalendarDate(b.due_date, userTz);
        return dateB.localeCompare(dateA);
      }
      if (sortBy === 'title_asc') {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'score_desc') {
        const aScore =
          a.marks_achieved !== null && a.total_marks
            ? a.marks_achieved / a.total_marks
            : -1;
        const bScore =
          b.marks_achieved !== null && b.total_marks
            ? b.marks_achieved / b.total_marks
            : -1;
        return bScore - aScore;
      }
      return 0;
    });
  }, [
    optimisticAssignments,
    searchQuery,
    selectedSubject,
    selectedPriority,
    selectedStatus,
    sortBy,
    today,
    userTz,
  ]);

  // Handlers
  const handleStatusChange = (id: string, status: AssignmentStatus) => {
    setErrorMessage(null);
    startTransition(async () => {
      setOptimisticAssignments({ type: 'status', id, status });
      const res = await updateAssignmentStatus(id, status);
      if (!res.success) {
        setErrorMessage(res.error || 'Failed to update assignment status');
      }
    });
  };

  const handleDelete = (id: string) => {
    setErrorMessage(null);
    startTransition(async () => {
      setOptimisticAssignments({ type: 'delete', id });
      const res = await deleteAssignment(id);
      if (!res.success) {
        setErrorMessage(res.error || 'Failed to delete assignment');
      }
    });
  };

  const handleGradeSubmit = async (
    id: string,
    marksAchieved: number,
    totalMarks: number
  ) => {
    setErrorMessage(null);
    startTransition(async () => {
      setOptimisticAssignments({
        type: 'grade',
        id,
        marks_achieved: marksAchieved,
        total_marks: totalMarks,
      });

      const res = await gradeAssignment(id, marksAchieved, totalMarks);
      if (!res.success) {
        setErrorMessage(res.error || 'Failed to save grade');
      }
    });
  };

  const handleSaveAssignment = async (
    data: import('@/lib/actions/assignments').CreateAssignmentInput,
    id?: string
  ) => {
    setErrorMessage(null);
    const targetProject = data.project_id
      ? projects.find((p) => p.id === data.project_id) || null
      : null;

    if (id) {
      const existing = optimisticAssignments.find((a) => a.id === id);
      if (existing) {
        const updated: AssignmentWithProject = {
          ...existing,
          ...data,
          due_date: data.due_date || null,
          status: data.status || existing.status,
          project_id: data.project_id || null,
          marks_achieved:
            data.marks_achieved !== undefined
              ? data.marks_achieved
              : existing.marks_achieved,
          total_marks:
            data.total_marks !== undefined ? data.total_marks : existing.total_marks,
          estimated_minutes:
            data.estimated_minutes !== undefined
              ? data.estimated_minutes
              : existing.estimated_minutes,
          project: targetProject
            ? {
                id: targetProject.id,
                title: targetProject.title,
                slug: targetProject.slug,
              }
            : null,
        };

        startTransition(async () => {
          setOptimisticAssignments({ type: 'update', assignment: updated });
          const res = await updateAssignment(id, data);
          if (!res.success) {
            setErrorMessage(res.error || 'Failed to update assignment');
          }
        });
      }
    } else {
      const tempId = `temp-${Date.now()}`;
      const newAssignment: AssignmentWithProject = {
        id: tempId,
        user_id: '',
        subject: data.subject,
        title: data.title,
        due_date: data.due_date || null,
        status: data.status || 'not_started',
        project_id: data.project_id || null,
        marks_achieved: data.marks_achieved || null,
        total_marks: data.total_marks || null,
        estimated_minutes: data.estimated_minutes ?? null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        project: targetProject
          ? {
              id: targetProject.id,
              title: targetProject.title,
              slug: targetProject.slug,
            }
          : null,
      };

      startTransition(async () => {
        setOptimisticAssignments({ type: 'create', assignment: newAssignment });
        const res = await createAssignment(data);
        if (!res.success) {
          setErrorMessage(res.error || 'Failed to create assignment');
        }
      });
    }
  };

  const openNewWithStatus = (status: AssignmentStatus, defaultDue?: string) => {
    setEditingAssignment(null);
    setCreateDefaultStatus(status);
    setCreateDefaultDueDate(defaultDue);
    setIsCreateOpen(true);
  };

  // Bento buckets (timezone-accurate)
  const overdueAssignments = useMemo(() => {
    return filteredAssignments.filter((a) => {
      if (a.status === 'submitted' || a.status === 'graded' || !a.due_date) return false;
      const dueDay = dueDateToCalendarDate(a.due_date, userTz);
      return dueDay < today;
    });
  }, [filteredAssignments, today, userTz]);

  const todaysAssignments = useMemo(() => {
    return filteredAssignments.filter((a) => {
      if (!a.due_date) return false;
      const dueDay = dueDateToCalendarDate(a.due_date, userTz);
      return dueDay === today;
    });
  }, [filteredAssignments, today, userTz]);

  const upcomingAssignments = useMemo(() => {
    return filteredAssignments.filter((a) => {
      if (!a.due_date) return true;
      const dueDay = dueDateToCalendarDate(a.due_date, userTz);
      return dueDay > today;
    });
  }, [filteredAssignments, today, userTz]);

  const thisWeekAssignments = useMemo(() => {
    return filteredAssignments.filter((a) => {
      if (!a.due_date) return false;
      const dueDay = dueDateToCalendarDate(a.due_date, userTz);
      if (dueDay < today) return false;
      const diff = daysBetweenDateStrings(today, dueDay);
      return diff >= 0 && diff <= 7;
    });
  }, [filteredAssignments, today, userTz]);

  const assignmentsByCourse = useMemo(() => {
    const map = new Map<string, AssignmentWithProject[]>();
    for (const a of filteredAssignments) {
      const subject = a.subject?.trim() || 'General';
      if (!map.has(subject)) map.set(subject, []);
      map.get(subject)!.push(a);
    }
    return Array.from(map.entries());
  }, [filteredAssignments]);

  const nextAssignment = useMemo(() => {
    const candidates = filteredAssignments
      .filter((a) => {
        if (a.status === 'graded' || a.status === 'submitted' || !a.due_date) return false;
        const dueDay = dueDateToCalendarDate(a.due_date, userTz);
        return dueDay >= today;
      })
      .sort((a, b) => {
        const dueDayA = dueDateToCalendarDate(a.due_date!, userTz);
        const dueDayB = dueDateToCalendarDate(b.due_date!, userTz);
        return dueDayA.localeCompare(dueDayB);
      });
    return candidates[0] || null;
  }, [filteredAssignments, today, userTz]);

  return (
    <div
      className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-start font-sans antialiased"
      data-purpose="assignments-stage"
    >
      <div
        className="flex w-full flex-1 flex-col px-4 py-3 md:px-6 md:py-4 transition-colors"
        data-purpose="assignments-viewport-container"
      >
        <div
          className="flex flex-1 flex-col gap-4 min-w-0 pb-0"
          data-purpose="assignments-workspace"
        >
          {/* Page Header Row */}
          <section
            data-purpose="assignments-header"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <PageTitle className="!text-[26px] !leading-[32px] lg:!text-[34px] lg:!leading-[42px] !font-bold !tracking-[-0.02em]">
              Assignments
            </PageTitle>

            <div className="flex flex-wrap items-center gap-3">
              {/* View Switcher Pill Tablist with sliding NavHeader cursor */}
              <NavHeaderTabs
                items={ASSIGNMENT_VIEW_TABS}
                value={viewMode}
                onChange={setViewMode}
                aria-label="Assignment views"
                data-purpose="assignments-view-tablist"
                activeTabDataPurpose="assignments-view-tab-active"
                cursorDataPurpose="assignments-view-cursor"
              />

              {/* New Assignment Primary Pill Button */}
              <button
                type="button"
                data-purpose="assignments-new-btn"
                onClick={() => openNewWithStatus('not_started')}
                className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full bg-primary text-on-primary font-sans text-[12px] leading-4 font-medium hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 transition-opacity cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>New assignment</span>
              </button>
            </div>
          </section>

          {/* Schema Missing Setup Banner */}
          {(isSchemaMissing ||
            (errorMessage &&
              errorMessage.includes('Database tables not found in schema'))) && (
            <div className="rounded-2xl border border-tertiary/40 bg-tertiary-container/40 p-5 flex flex-col gap-3 text-on-surface">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="p-2 rounded-xl bg-tertiary-container text-on-tertiary-container shrink-0 mt-0.5">
                    <Database size={18} />
                  </span>
                  <div>
                    <h3 className="font-sans font-semibold text-sm text-on-surface">
                      Database Table Setup Required
                    </h3>
                    <p className="font-sans text-xs text-on-surface-variant mt-1 leading-relaxed">
                      The{' '}
                      <code className="font-mono bg-surface-container-lowest/70 px-1 py-0.5 rounded text-[11px]">
                        assignments
                      </code>{' '}
                      table is not yet created in your Supabase schema. Apply the migration script to enable assignment tracking.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsRetrying(true);
                    window.location.reload();
                  }}
                  disabled={isRetrying}
                  className="font-sans text-xs font-medium px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container transition-colors shrink-0 cursor-pointer"
                >
                  {isRetrying ? 'Checking...' : 'Refresh Status'}
                </button>
              </div>

              <div className="pt-2.5 border-t border-outline-variant/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-sans text-xs text-on-surface-variant">
                <span>
                  Run{' '}
                  <code className="font-mono font-medium bg-surface-container-lowest/70 px-1.5 py-0.5 rounded text-[11px]">
                    supabase/apply_assignments_cloud.sql
                  </code>{' '}
                  in the Supabase SQL Editor, or{' '}
                  <code className="font-mono font-medium bg-surface-container-lowest/70 px-1.5 py-0.5 rounded text-[11px]">
                    npx supabase db reset
                  </code>{' '}
                  for local CLI.
                </span>
                <a
                  href="https://supabase.com/dashboard/project/xbxdpnrmsfkqmnodlwnm/sql/new"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium underline hover:text-on-surface whitespace-nowrap self-start sm:self-auto"
                >
                  <span>Open SQL Editor</span>
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>
          )}

          {/* Standard Error Banner */}
          {errorMessage &&
            !errorMessage.includes('Database tables not found in schema') &&
            !isSchemaMissing && (
              <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-error-container border border-error/30 font-sans text-xs text-on-error-container">
                <AlertTriangle size={14} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

          {/* Slim Summary Stat Strip */}
          <AssignmentsSummaryCards
            overdueCount={overdueAssignments.length}
            dueThisWeekCount={thisWeekAssignments.length}
            completedThisWeekCount={
              thisWeekAssignments.filter(
                (a) => a.status === 'submitted' || a.status === 'graded'
              ).length
            }
            nextAssignment={nextAssignment}
            timeZone={userTz}
          />

          {/* Filter Bar */}
          <section
            aria-label="Filter and search assignments"
            data-purpose="assignments-filter-bar"
            className="bg-surface border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm"
          >
            {/* Search Input Pill */}
            <div
              data-purpose="assignments-search-wrap"
              className="flex items-center gap-2 border rounded-full px-3 py-1 flex-1 min-w-[200px]"
            >
              <Search
                className="w-3.5 h-3.5 text-on-surface-variant shrink-0"
                aria-hidden="true"
              />
              <input
                type="text"
                data-purpose="assignments-search-input"
                aria-label="Search assignments by title, course code, or tag"
                placeholder="Search assignments by title, course code, or tag..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent border-none p-0 w-full font-sans text-[13px] leading-[18px] text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none"
              />
            </div>

            {/* Filter Controls Cluster */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 text-on-surface-variant pr-1">
                <Filter className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="font-sans text-[13px] leading-[18px]">Filters</span>
              </div>
              <span className="w-px h-5 bg-outline-variant/50 hidden sm:inline-block" aria-hidden="true" />

              {/* Subject Select */}
              <div className="relative inline-flex items-center shrink-0">
                <select
                  aria-label="Filter by subject"
                  data-purpose="assignments-filter-select"
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="appearance-none border rounded-full py-1 pl-3 pr-7 font-sans text-[12px] leading-4 font-medium hover:opacity-90 transition-opacity focus:outline-none cursor-pointer"
                >
                  <option value="all">All Subjects</option>
                  {subjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none w-3.5 h-3.5 text-on-surface-variant absolute right-2.5"
                  aria-hidden="true"
                />
              </div>

              {/* Priority Select */}
              <div className="relative inline-flex items-center shrink-0">
                <select
                  aria-label="Filter by priority"
                  data-purpose="assignments-filter-select"
                  value={selectedPriority}
                  onChange={(e) => setSelectedPriority(e.target.value)}
                  className="appearance-none border rounded-full py-1 pl-3 pr-7 font-sans text-[12px] leading-4 font-medium hover:opacity-90 transition-opacity focus:outline-none cursor-pointer"
                >
                  <option value="all">All Priorities</option>
                  <option value="HIGH">High Priority (P1)</option>
                  <option value="MED">Medium Priority (P2)</option>
                  <option value="LOW">Low Priority (P3)</option>
                </select>
                <ChevronDown
                  className="pointer-events-none w-3.5 h-3.5 text-on-surface-variant absolute right-2.5"
                  aria-hidden="true"
                />
              </div>

              {/* Status Select */}
              <div className="relative inline-flex items-center shrink-0">
                <select
                  aria-label="Filter by status"
                  data-purpose="assignments-filter-select"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="appearance-none border rounded-full py-1 pl-3 pr-7 font-sans text-[12px] leading-4 font-medium hover:opacity-90 transition-opacity focus:outline-none cursor-pointer"
                >
                  <option value="all">All Statuses</option>
                  <option value="not_started">Not Started</option>
                  <option value="in_progress">In Progress</option>
                  <option value="submission_pending">Submission Pending</option>
                  <option value="submitted">Submitted</option>
                  <option value="graded">Graded</option>
                </select>
                <ChevronDown
                  className="pointer-events-none w-3.5 h-3.5 text-on-surface-variant absolute right-2.5"
                  aria-hidden="true"
                />
              </div>

              {/* Sort Select */}
              <div className="relative inline-flex items-center shrink-0">
                <select
                  aria-label="Sort assignments"
                  data-purpose="assignments-filter-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="appearance-none border rounded-full py-1 pl-3 pr-7 font-sans text-[12px] leading-4 font-medium hover:opacity-90 transition-opacity focus:outline-none cursor-pointer"
                >
                  <option value="due_asc">Sort: Due Date (Earliest)</option>
                  <option value="due_desc">Sort: Due Date (Latest)</option>
                  <option value="title_asc">Sort: Title (A-Z)</option>
                  <option value="score_desc">Sort: Highest Score</option>
                </select>
                <ChevronDown
                  className="pointer-events-none w-3.5 h-3.5 text-on-surface-variant absolute right-2.5"
                  aria-hidden="true"
                />
              </div>
            </div>
          </section>

          {/* Main View Content */}
          {viewMode === 'due_date' ? (
            /* Assignments Bento Layout: Today's (Left 2 cols) + Upcoming & Overdue (Right col stack) */
            <section
              data-purpose="assignments-bento-layout"
              className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch flex-1"
            >
              {/* Left Large Block: Today's */}
              <div
                data-purpose="assignments-bento-card"
                className="lg:col-span-2 bg-surface border rounded-2xl shadow-sm flex flex-col overflow-hidden min-h-96"
              >
                <div
                  data-purpose="assignments-bento-header"
                  className="px-4 py-3 flex items-center justify-between gap-2 shrink-0"
                >
                  <div className="flex items-center gap-2">
                    <h2 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold">
                      Today&apos;s
                    </h2>
                    <span
                      data-purpose="assignments-bento-count"
                      className="rounded-full px-2 py-0.5 font-mono text-[11px] leading-4 font-medium tabular-nums"
                      style={LINING_NUMS_STYLE}
                    >
                      {todaysAssignments.length}{' '}
                      {todaysAssignments.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewWithStatus('not_started', today)}
                    className="font-sans text-[12px] leading-4 font-medium hover:underline cursor-pointer"
                  >
                    + Add assignment
                  </button>
                </div>

                {todaysAssignments.length === 0 ? (
                  <div className="p-4 flex-1 flex flex-col items-center justify-center gap-2 py-6 text-center">
                    <div
                      data-purpose="assignments-empty-icon-circle"
                      className="w-10 h-10 rounded-full flex items-center justify-center"
                    >
                      <Calendar className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <span className="font-sans text-[14px] leading-5 font-medium text-on-surface">
                      No assignments due today
                    </span>
                    <span className="font-sans text-[13px] leading-[18px] text-on-surface-variant">
                      Your daily coursework queue is clear.
                    </span>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col divide-y divide-outline-variant/40">
                    {todaysAssignments.map((assignment) => (
                      <BentoAssignmentRow
                        key={assignment.id}
                        assignment={assignment}
                        today={today}
                        timeZone={userTz}
                        onStatusChange={handleStatusChange}
                        onGradeClick={(a) => setGradingAssignment(a)}
                        onEditClick={(a) => {
                          setEditingAssignment(a);
                          setIsCreateOpen(true);
                        }}
                        onDeleteClick={handleDelete}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Upcoming (Top) + Overdue (Bottom) */}
              <div className="flex flex-col gap-3">
                {/* Top Right: Upcoming */}
                <div
                  data-purpose="assignments-bento-card"
                  className="flex-1 bg-surface border rounded-2xl shadow-sm flex flex-col overflow-hidden"
                >
                  <div
                    data-purpose="assignments-bento-header"
                    className="px-4 py-3 flex items-center justify-between gap-2 shrink-0"
                  >
                    <div className="flex items-center gap-2">
                      <h2 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold">
                        Upcoming
                      </h2>
                      <span
                        data-purpose="assignments-bento-count"
                        className="rounded-full px-2 py-0.5 font-mono text-[11px] leading-4 font-medium tabular-nums"
                        style={LINING_NUMS_STYLE}
                      >
                        {upcomingAssignments.length}
                      </span>
                    </div>
                  </div>

                  {upcomingAssignments.length === 0 ? (
                    <div className="p-4 flex-1 flex flex-col items-center justify-center gap-1 py-4 text-center">
                      <span className="font-sans text-[13px] leading-[18px] text-on-surface-variant">
                        No upcoming assignments scheduled.
                      </span>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col divide-y divide-outline-variant/40">
                      {upcomingAssignments.map((assignment) => (
                        <BentoAssignmentRow
                          key={assignment.id}
                          assignment={assignment}
                          today={today}
                          timeZone={userTz}
                          compact={true}
                          onStatusChange={handleStatusChange}
                          onGradeClick={(a) => setGradingAssignment(a)}
                          onEditClick={(a) => {
                            setEditingAssignment(a);
                            setIsCreateOpen(true);
                          }}
                          onDeleteClick={handleDelete}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Right: Overdue */}
                <div
                  data-purpose="assignments-bento-card"
                  className="flex-1 bg-surface border rounded-2xl shadow-sm flex flex-col overflow-hidden"
                >
                  <div
                    data-purpose="assignments-bento-header"
                    className="px-4 py-3 flex items-center gap-2 shrink-0"
                  >
                    <h2 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold">
                      Overdue
                    </h2>
                    <span
                      data-purpose="assignments-bento-count"
                      className="rounded-full px-2 py-0.5 font-mono text-[11px] leading-4 font-medium tabular-nums"
                      style={LINING_NUMS_STYLE}
                    >
                      {overdueAssignments.length}
                    </span>
                  </div>

                  {overdueAssignments.length === 0 ? (
                    <div className="p-4 flex-1 flex items-center gap-3">
                      <div
                        data-purpose="assignments-caught-up-icon"
                        className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-sans text-[14px] leading-5 font-medium text-on-surface">
                          No overdue assignments
                        </span>
                        <span className="font-sans text-[13px] leading-[18px] text-on-surface-variant">
                          You are fully caught up with all coursework and assignments.
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col divide-y divide-outline-variant/40">
                      {overdueAssignments.map((assignment) => (
                        <BentoAssignmentRow
                          key={assignment.id}
                          assignment={assignment}
                          today={today}
                          timeZone={userTz}
                          compact={true}
                          onStatusChange={handleStatusChange}
                          onGradeClick={(a) => setGradingAssignment(a)}
                          onEditClick={(a) => {
                            setEditingAssignment(a);
                            setIsCreateOpen(true);
                          }}
                          onDeleteClick={handleDelete}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          ) : viewMode === 'by_course' ? (
            /* By Course Mode */
            <div className="space-y-4" data-purpose="assignments-by-course-view">
              {assignmentsByCourse.length === 0 ? (
                <div
                  data-purpose="assignments-empty-surface"
                  className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant text-center"
                >
                  <p className="font-sans text-body-sm text-on-surface-variant">
                    No assignments recorded.
                  </p>
                </div>
              ) : (
                assignmentsByCourse.map(([subject, items]) => (
                  <div key={subject} className="space-y-3">
                    <div className="flex items-center justify-between px-1 border-b border-outline-variant/40 pb-2">
                      <span className="font-sans text-title-md font-semibold tracking-tight text-on-surface">
                        {subject}
                      </span>
                      <span
                        className="font-mono text-label-sm text-on-surface-variant"
                        style={LINING_NUMS_STYLE}
                      >
                        {items.length} {items.length === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                    <div
                      data-purpose="assignments-section-card"
                      className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest"
                    >
                      <div className="overflow-x-auto">
                        <table className="w-full text-left">
                          <tbody>
                            {items.map((assignment) => (
                              <AssignmentRow
                                key={assignment.id}
                                assignment={assignment}
                                onStatusChange={handleStatusChange}
                                onGradeClick={(a) => setGradingAssignment(a)}
                                onEditClick={(a) => {
                                  setEditingAssignment(a);
                                  setIsCreateOpen(true);
                                }}
                                onDeleteClick={handleDelete}
                                timeZone={userTz}
                              />
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : viewMode === 'kanban' ? (
            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
              {FOUR_COLUMNS.map((col) => {
                const columnItems = filteredAssignments.filter((a) =>
                  col.statuses.includes(a.status)
                );

                return (
                  <div
                    key={col.id}
                    data-purpose="assignments-kanban-column"
                    data-highlighted={col.isHighlighted ? 'true' : undefined}
                    className={`flex flex-col rounded-2xl p-3.5 min-h-[540px] ${col.containerClass}`}
                  >
                    <div className="flex items-center justify-between px-1.5 py-1 mb-3">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${col.accentDot}`} />
                        <h2
                          className={`font-sans text-[14px] font-semibold tracking-tight ${
                            col.isHighlighted
                              ? 'text-on-tertiary-container'
                              : 'text-on-surface'
                          }`}
                        >
                          {col.title}
                        </h2>
                        <span
                          className={`text-[11px] font-mono px-2 py-0.5 rounded-full ${col.badgeClass}`}
                          style={LINING_NUMS_STYLE}
                        >
                          {columnItems.length}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => openNewWithStatus(col.defaultCreateStatus)}
                        className="flex h-[22px] w-[22px] items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-primary transition-colors hover:border-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
                        title={`Add assignment to ${col.title}`}
                        aria-label={`Add assignment to ${col.title}`}
                      >
                        <Plus className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="space-y-3 flex-1 flex flex-col">
                      {columnItems.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center rounded-xl border border-dashed border-outline-variant/60 text-on-surface-variant font-sans text-xs">
                          <p>No assignments in this column.</p>
                          <button
                            type="button"
                            onClick={() => openNewWithStatus(col.defaultCreateStatus)}
                            className="mt-2 font-sans text-xs font-medium text-on-surface hover:underline cursor-pointer"
                          >
                            + Add item
                          </button>
                        </div>
                      ) : (
                        columnItems.map((assignment) => (
                          <AssignmentCard
                            key={assignment.id}
                            assignment={assignment}
                            onStatusChange={handleStatusChange}
                            onGradeClick={(a) => setGradingAssignment(a)}
                            onEditClick={(a) => {
                              setEditingAssignment(a);
                              setIsCreateOpen(true);
                            }}
                            onDeleteClick={handleDelete}
                            timeZone={userTz}
                          />
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          ) : (
            /* High-Density List / Table View */
            <div
              data-purpose="assignments-list-surface"
              className="overflow-x-auto rounded-2xl border border-outline-variant bg-surface-container-lowest"
            >
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-container-low text-on-surface-variant text-[11px] font-sans font-semibold uppercase tracking-wider">
                    <th className="py-3 px-3 sm:px-4">Subject</th>
                    <th className="py-3 px-3 sm:px-4">Assignment</th>
                    <th className="py-3 px-3 sm:px-4">Due Date</th>
                    <th className="py-3 px-3 sm:px-4">Status</th>
                    <th className="py-3 px-3 sm:px-4">Marks</th>
                    <th className="py-3 px-3 sm:px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssignments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-12 text-center font-sans text-xs text-on-surface-variant"
                      >
                        <p className="font-medium text-on-surface text-sm">
                          No assignments found
                        </p>
                        <p className="mt-1 text-xs text-on-surface-variant max-w-sm mx-auto">
                          Keep track of coursework, project milestones, and exam submissions with grade calculation.
                        </p>
                        <button
                          type="button"
                          onClick={() => openNewWithStatus('not_started')}
                          className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-on-primary font-sans text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          + Add assignment
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredAssignments.map((assignment) => (
                      <AssignmentRow
                        key={assignment.id}
                        assignment={assignment}
                        onStatusChange={handleStatusChange}
                        onGradeClick={(a) => setGradingAssignment(a)}
                        onEditClick={(a) => {
                          setEditingAssignment(a);
                          setIsCreateOpen(true);
                        }}
                        onDeleteClick={handleDelete}
                        timeZone={userTz}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* New / Edit Assignment Modal */}
          <AssignmentModal
            isOpen={isCreateOpen}
            onClose={() => {
              setIsCreateOpen(false);
              setEditingAssignment(null);
              setCreateDefaultDueDate(undefined);
            }}
            initialAssignment={editingAssignment}
            defaultStatus={createDefaultStatus}
            defaultDueDate={createDefaultDueDate}
            projects={projects}
            onSubmit={handleSaveAssignment}
            timeZone={userTz}
          />

          {/* Grade Modal */}
          {gradingAssignment && (
            <GradeModal
              isOpen={Boolean(gradingAssignment)}
              onClose={() => setGradingAssignment(null)}
              assignment={gradingAssignment}
              onGrade={handleGradeSubmit}
            />
          )}
        </div>
      </div>
    </div>
  );
}
