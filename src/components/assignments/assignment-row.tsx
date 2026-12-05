'use client';

import React from 'react';
import { formatCalendarDate, dueDateToCalendarDate, APP_TIMEZONE } from '@/lib/utils/date';
import type { AssignmentWithProject } from '@/lib/actions/assignments';
import type { AssignmentStatus } from '@/types/database.types';
import {
  Calendar,
  CheckCircle2,
  Award,
  Trash2,
  Edit,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { getSubjectBadgeStyle } from './assignment-helpers';
import { formatEstimate } from '@/lib/time/estimate';

interface AssignmentRowProps {
  assignment: AssignmentWithProject;
  onStatusChange: (id: string, status: AssignmentStatus) => void;
  onGradeClick: (assignment: AssignmentWithProject) => void;
  onEditClick: (assignment: AssignmentWithProject) => void;
  onDeleteClick: (id: string) => void;
  timeZone?: string;
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

export function AssignmentRow({
  assignment,
  onStatusChange,
  onGradeClick,
  onEditClick,
  onDeleteClick,
  timeZone,
}: AssignmentRowProps) {
  const tz =
    timeZone ||
    (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : APP_TIMEZONE) ||
    APP_TIMEZONE;
  const today = dueDateToCalendarDate(new Date().toISOString(), tz);
  const calendarDueDate = assignment.due_date ? dueDateToCalendarDate(assignment.due_date, tz) : null;

  const isOverdue =
    calendarDueDate !== null &&
    calendarDueDate < today &&
    assignment.status !== 'submitted' &&
    assignment.status !== 'graded';

  const isDueToday = calendarDueDate === today;
  const isPendingSubmission = assignment.status === 'submission_pending';
  const formattedEstimate = formatEstimate(assignment.estimated_minutes);

  const percentage =
    assignment.marks_achieved !== null &&
    assignment.total_marks !== null &&
    assignment.total_marks > 0
      ? Math.round((assignment.marks_achieved / assignment.total_marks) * 100)
      : null;

  return (
    <tr className="border-b border-outline-variant/40 last:border-b-0 hover:bg-surface-container-low/60 transition-colors group">
      {/* Subject */}
      <td className="py-3 px-3 sm:px-4 whitespace-nowrap">
        <span
          className={`font-mono text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md border ${getSubjectBadgeStyle(
            assignment.subject
          )}`}
        >
          {assignment.subject}
        </span>
      </td>

      {/* Title & Project */}
      <td className="py-3 px-3 sm:px-4">
        <div className="flex flex-col min-w-0 max-w-xs sm:max-w-md">
          <span className="font-sans text-sm font-medium text-on-surface truncate">
            {assignment.title}
          </span>
          {(assignment.project || formattedEstimate) && (
            <div className="flex flex-wrap items-center gap-2 mt-0.5 min-w-0">
              {assignment.project && (
                <span className="text-[11px] font-mono text-on-surface-variant truncate">
                  #{assignment.project.slug} • {assignment.project.title}
                </span>
              )}
              {formattedEstimate && (
                <span
                  data-purpose="assignment-estimate-badge"
                  className="inline-flex items-center gap-1 rounded-md border border-outline-variant/60 bg-surface-container px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-on-surface-variant shrink-0"
                >
                  <Clock size={10} className="text-outline shrink-0" aria-hidden="true" />
                  <span>{formattedEstimate}</span>
                </span>
              )}
            </div>
          )}
        </div>
      </td>

      {/* Due Date */}
      <td className="py-3 px-3 sm:px-4 whitespace-nowrap">
        {calendarDueDate ? (
          <div className="flex items-center gap-1.5 text-xs">
            {isOverdue ? (
              <AlertTriangle size={13} className="text-error shrink-0" />
            ) : isDueToday ? (
              <Clock size={13} className="text-on-tertiary-container shrink-0" />
            ) : (
              <Calendar size={13} className="text-outline shrink-0" />
            )}
            <span
              suppressHydrationWarning
              style={LINING_NUMS_STYLE}
              className={`font-mono text-xs ${
                isOverdue
                  ? 'text-error font-medium'
                  : isDueToday
                  ? 'text-on-tertiary-container font-medium'
                  : 'text-on-surface-variant'
              }`}
            >
              {formatCalendarDate(calendarDueDate, 'short')}
              {isOverdue && ' (Overdue)'}
              {isDueToday && ' (Today)'}
            </span>
          </div>
        ) : (
          <span className="font-mono text-xs text-outline">No date</span>
        )}
      </td>

      {/* Status */}
      <td className="py-3 px-3 sm:px-4 whitespace-nowrap">
        <select
          aria-label={`Status for ${assignment.title}`}
          value={assignment.status}
          onChange={(e) => onStatusChange(assignment.id, e.target.value as AssignmentStatus)}
          className={`font-mono text-xs font-medium px-2.5 py-1 rounded-lg border focus:outline-none cursor-pointer transition-colors ${
            isPendingSubmission
              ? 'bg-tertiary-container/60 text-on-tertiary-container border-tertiary/30'
              : assignment.status === 'submitted' || assignment.status === 'graded'
              ? 'bg-secondary-container text-on-secondary-container border-secondary/25'
              : assignment.status === 'in_progress'
              ? 'bg-surface-container-high text-on-surface border-outline-variant'
              : 'bg-surface-container text-on-surface-variant border-outline-variant/60'
          }`}
        >
          <option value="not_started">Not Started</option>
          <option value="in_progress">In Progress</option>
          <option value="submission_pending">Submission Pending</option>
          <option value="submitted">Submitted</option>
          <option value="graded">Graded</option>
        </select>
      </td>

      {/* Grade / Marks */}
      <td className="py-3 px-3 sm:px-4 whitespace-nowrap">
        {assignment.status === 'graded' && percentage !== null ? (
          <span
            className="inline-flex items-center gap-1 font-mono text-xs font-medium text-on-secondary-container bg-secondary-container px-2 py-0.5 rounded border border-secondary/25"
            style={LINING_NUMS_STYLE}
          >
            <Award size={12} />
            {assignment.marks_achieved}/{assignment.total_marks} ({percentage}%)
          </span>
        ) : (
          <span className="font-mono text-xs text-outline">—</span>
        )}
      </td>

      {/* Actions */}
      <td className="py-3 px-3 sm:px-4 whitespace-nowrap text-right">
        <div className="flex items-center justify-end gap-1.5 opacity-90 group-hover:opacity-100">
          {assignment.status !== 'submitted' && assignment.status !== 'graded' ? (
            <button
              type="button"
              onClick={() => onStatusChange(assignment.id, 'submitted')}
              className="inline-flex items-center gap-1 font-sans text-xs font-medium text-secondary hover:bg-secondary/10 px-2 py-1 rounded-md transition-colors cursor-pointer"
              title="Mark as Submitted"
            >
              <CheckCircle2 size={13} />
              <span className="hidden sm:inline">Submit</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onGradeClick(assignment)}
              className="inline-flex items-center gap-1 font-sans text-xs font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container px-2 py-1 rounded-md transition-colors cursor-pointer"
              title="Record / Edit Grade"
            >
              <Award size={13} />
              <span className="hidden sm:inline">{assignment.status === 'graded' ? 'Edit Grade' : 'Grade'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onEditClick(assignment)}
            className="p-1 text-outline hover:text-on-surface hover:bg-surface-container rounded transition-colors cursor-pointer"
            title="Edit"
            aria-label={`Edit ${assignment.title}`}
          >
            <Edit size={13} />
          </button>

          <button
            type="button"
            onClick={() => onDeleteClick(assignment.id)}
            className="p-1 text-outline hover:text-error hover:bg-error-container/60 rounded transition-colors cursor-pointer"
            title="Delete"
            aria-label={`Delete ${assignment.title}`}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
}
