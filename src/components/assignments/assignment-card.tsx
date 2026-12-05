'use client';

import React from 'react';
import { formatCalendarDate, dueDateToCalendarDate, APP_TIMEZONE } from '@/lib/utils/date';
import type { AssignmentWithProject } from '@/lib/actions/assignments';
import type { AssignmentStatus } from '@/types/database.types';
import {
  getSubjectBadgeStyle,
  getAssignmentPriority,
} from './assignment-helpers';
import { AssignmentRiskChip } from '@/components/planner/assignment-risk-chip';
import { formatEstimate } from '@/lib/time/estimate';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Trash2,
  Edit,
  ArrowRight,
} from 'lucide-react';

interface AssignmentCardProps {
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

export function AssignmentCard({
  assignment,
  onStatusChange,
  onGradeClick,
  onEditClick,
  onDeleteClick,
  timeZone,
}: AssignmentCardProps) {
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
  const isGraded = assignment.status === 'graded';
  const isSubmitted = assignment.status === 'submitted';
  const formattedEstimate = formatEstimate(assignment.estimated_minutes);

  const priority = getAssignmentPriority(assignment, today, tz);

  const percentage =
    assignment.marks_achieved !== null &&
    assignment.total_marks !== null &&
    assignment.total_marks > 0
      ? Math.round((assignment.marks_achieved / assignment.total_marks) * 100)
      : null;

  const cardBorderClass = isPendingSubmission
    ? 'border-tertiary/55 ring-1 ring-tertiary/20 bg-surface-container-lowest'
    : 'border-outline-variant bg-surface-container-lowest';

  return (
    <article
      data-subject={assignment.subject}
      data-priority={priority}
      data-pending={isPendingSubmission ? 'true' : undefined}
      data-purpose="assignment-card"
      className={`rounded-xl p-5 border ${cardBorderClass} transition-colors duration-150 flex flex-col justify-between gap-3 group hover:border-outline`}
    >
      <div className="flex flex-col gap-2.5 min-w-0">
        {/* Top Header: Subject Badge & Status/Priority Tag & Action Icons */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span
            className={`text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-md border truncate ${getSubjectBadgeStyle(
              assignment.subject
            )}`}
          >
            {assignment.subject}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <AssignmentRiskChip assignment={assignment} />
            {/* Status / Priority Badges */}
            {isPendingSubmission ? (
              <span className="font-mono text-[10px] font-semibold bg-tertiary-container/60 text-on-tertiary-container border border-tertiary/30 px-2 py-0.5 rounded-md">
                Action Needed
              </span>
            ) : isGraded && percentage !== null ? (
              <div
                className="flex items-center space-x-1 px-2.5 py-0.5 rounded-md bg-secondary-container border border-secondary/25 text-on-secondary-container font-mono font-semibold text-xs"
                style={LINING_NUMS_STYLE}
              >
                <span>
                  {assignment.marks_achieved}/{assignment.total_marks}
                </span>
                <span className="text-[10px] text-secondary">({percentage}%)</span>
              </div>
            ) : isSubmitted ? (
              <span className="font-mono text-[10px] font-medium bg-secondary-container text-on-secondary-container border border-secondary/25 px-2 py-0.5 rounded-md">
                Awaiting Review
              </span>
            ) : priority === 'HIGH' ? (
              <span className="font-mono text-[10px] font-semibold bg-error-container text-on-error-container border border-error/30 px-2 py-0.5 rounded-md">
                P1 High
              </span>
            ) : priority === 'MED' ? (
              <span className="font-mono text-[10px] font-semibold bg-surface-container text-on-surface-variant border border-outline-variant/60 px-2 py-0.5 rounded-md">
                P2 Medium
              </span>
            ) : (
              <span className="font-mono text-[10px] font-semibold bg-surface-container text-outline border border-outline-variant/40 px-2 py-0.5 rounded-md">
                P3 Low
              </span>
            )}

            {/* Quick Edit/Delete Hover Icons */}
            <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity pl-1 border-l border-outline-variant/40">
              <button
                type="button"
                onClick={() => onEditClick(assignment)}
                title="Edit assignment"
                aria-label={`Edit ${assignment.title}`}
                className="p-1 text-outline hover:text-on-surface transition-colors cursor-pointer"
              >
                <Edit size={12} />
              </button>
              <button
                type="button"
                onClick={() => onDeleteClick(assignment.id)}
                title="Delete assignment"
                aria-label={`Delete ${assignment.title}`}
                className="p-1 text-outline hover:text-error transition-colors cursor-pointer"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        </div>

        {/* Title */}
        <h3 className="font-sans text-sm font-semibold text-on-surface leading-snug line-clamp-2">
          {assignment.title}
        </h3>

        {/* Project & Estimated Time Tags */}
        {(assignment.project || formattedEstimate) && (
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {assignment.project && (
              <span className="text-[11px] font-mono text-on-surface-variant truncate">
                #{assignment.project.slug} • {assignment.project.title}
              </span>
            )}
            {formattedEstimate && (
              <span
                data-purpose="assignment-estimate-badge"
                className="inline-flex items-center gap-1 rounded-md border border-outline-variant/60 bg-surface-container px-2 py-0.5 font-mono text-[11px] tabular-nums text-on-surface-variant shrink-0"
              >
                <Clock className="w-3 h-3 text-outline shrink-0" aria-hidden="true" />
                <span>{formattedEstimate}</span>
              </span>
            )}
          </div>
        )}

        {/* Submission Pending Inline Action Box */}
        {isPendingSubmission && (
          <div className="mt-1 p-3 bg-tertiary-container/30 rounded-xl border border-tertiary/30 flex items-center justify-between gap-3 flex-wrap">
            <span
              className="font-mono text-xs font-semibold text-on-tertiary-container flex items-center gap-1.5"
              style={LINING_NUMS_STYLE}
              suppressHydrationWarning
            >
              <Clock className="w-3.5 h-3.5 text-on-tertiary-container" />
              {calendarDueDate ? (
                isDueToday ? (
                  'Due Tonight 11:59 PM'
                ) : isOverdue ? (
                  'Overdue'
                ) : (
                  `Due ${formatCalendarDate(calendarDueDate, 'short')}`
                )
              ) : (
                'Action Required'
              )}
            </span>
            <button
              type="button"
              onClick={() => onStatusChange(assignment.id, 'submitted')}
              className="px-3 py-1.5 bg-primary hover:opacity-90 text-on-primary font-sans font-medium rounded-lg text-xs transition-opacity flex items-center gap-1.5 cursor-pointer"
            >
              <span>Turn In</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Card Footer / Contextual Metadata & Actions */}
      <div className="mt-1 pt-3 border-t border-outline-variant/40 flex items-center justify-between text-xs text-on-surface-variant flex-wrap gap-2">
        {isSubmitted ? (
          <>
            <span
              className="inline-flex items-center gap-1.5 font-mono text-secondary font-medium"
              style={LINING_NUMS_STYLE}
              suppressHydrationWarning
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {calendarDueDate
                ? `Turned in ${formatCalendarDate(calendarDueDate, 'short')}`
                : 'Turned In'}
            </span>
            <button
              type="button"
              onClick={() => onGradeClick(assignment)}
              className="font-sans text-xs font-medium text-on-surface-variant hover:text-on-surface underline cursor-pointer"
            >
              Grade
            </button>
          </>
        ) : isGraded ? (
          <>
            <span className="font-mono" style={LINING_NUMS_STYLE} suppressHydrationWarning>
              {calendarDueDate
                ? `${formatCalendarDate(calendarDueDate, 'short')} evaluation`
                : 'Evaluated'}
            </span>
            <button
              type="button"
              onClick={() => onGradeClick(assignment)}
              className="font-sans text-xs font-medium text-on-surface-variant hover:text-on-surface underline cursor-pointer"
            >
              Edit Grade
            </button>
          </>
        ) : (
          <>
            <div
              className="flex items-center space-x-1.5 text-on-surface-variant"
              suppressHydrationWarning
            >
              <Calendar className="w-3.5 h-3.5 text-outline shrink-0" />
              <span
                style={LINING_NUMS_STYLE}
                className={`font-mono ${
                  isOverdue
                    ? 'text-error font-medium'
                    : isDueToday
                    ? 'text-on-tertiary-container font-medium'
                    : 'text-on-surface-variant'
                }`}
              >
                {calendarDueDate
                  ? formatCalendarDate(calendarDueDate, 'short')
                  : 'No due date'}
                {isOverdue && ' (Overdue)'}
                {isDueToday && ' (Today)'}
              </span>
            </div>

            <select
              aria-label={`Status for ${assignment.title}`}
              value={assignment.status}
              onChange={(e) =>
                onStatusChange(assignment.id, e.target.value as AssignmentStatus)
              }
              className="font-mono text-[11px] font-medium px-2 py-0.5 rounded-lg border border-outline-variant bg-surface-container-low text-on-surface cursor-pointer focus:outline-none focus:border-secondary"
            >
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="submission_pending">Submission Pending</option>
              <option value="submitted">Submitted</option>
              <option value="graded">Graded</option>
            </select>
          </>
        )}
      </div>
    </article>
  );
}
