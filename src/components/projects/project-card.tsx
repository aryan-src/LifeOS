import React from 'react';
import type { ProjectWithMetrics } from '@/lib/actions/projects';
import { formatNumber } from '@/lib/utils/format';
import { ProgressBar } from '@/components/ui/progress-bar';

interface ProjectCardProps {
  project: ProjectWithMetrics;
  onDelete: (id: string) => void;
}

const PRIORITY_LABELS: Record<number, { label: string; className: string }> = {
  4: {
    label: 'P1 Urgent',
    className: 'text-on-error-container bg-error-container border border-error/30 font-medium',
  },
  3: {
    label: 'High Priority',
    className:
      'text-on-tertiary-container bg-tertiary-container/60 border border-tertiary/30 font-medium',
  },
  2: {
    label: 'Medium',
    className:
      'text-on-surface-variant bg-surface-container-high border border-outline-variant/60 font-medium',
  },
  1: {
    label: 'Low',
    className: 'text-outline bg-surface-container border border-outline-variant/40',
  },
};

export function ProjectCard({ project, onDelete }: ProjectCardProps) {
  const priorityInfo = PRIORITY_LABELS[project.priority] || PRIORITY_LABELS[2];
  const isOverBudget = project.budget > 0 && project.total_spend > project.budget;
  const tabularNumsStyle: React.CSSProperties = {
    fontVariantNumeric: 'lining-nums tabular-nums',
  };

  return (
    <div
      data-purpose="project-board-card"
      className="group relative p-4 bg-background hover:bg-surface-container/40 rounded-xl transition-colors flex flex-col gap-3 border border-outline-variant hover:border-outline"
    >
      {/* Top Header: Priority Badge & Slug */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`font-mono text-[10px] px-2 py-0.5 rounded-md ${priorityInfo.className}`}
          style={tabularNumsStyle}
        >
          {priorityInfo.label}
        </span>
        <span
          className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-surface-container border border-outline-variant/50 text-on-surface-variant"
          style={tabularNumsStyle}
        >
          #{project.slug}
        </span>
      </div>

      {/* Title & Description */}
      <div className="flex flex-col gap-1">
        <h3 className="font-sans text-[14px] font-semibold tracking-tight text-on-surface group-hover:text-secondary transition-colors line-clamp-1">
          {project.title}
        </h3>
        {project.description && (
          <p className="font-sans text-[12px] text-on-surface-variant line-clamp-2 leading-relaxed">
            {project.description}
          </p>
        )}
      </div>

      {/* Subtle Progress Bar */}
      <div className="flex flex-col gap-1.5 pt-0.5">
        <div className="flex items-center justify-between">
          <span className="font-sans text-[11px] font-medium text-on-surface-variant">
            Progress
          </span>
          <span
            className="font-mono text-[11px] font-semibold text-secondary"
            style={tabularNumsStyle}
          >
            {project.completion_percentage}%
          </span>
        </div>
        <ProgressBar
          value={project.completion_percentage}
          tone="secondary"
          size="sm"
          label={`${project.title} progress`}
        />
      </div>

      {/* Task & Budget Micro Meta */}
      <div className="pt-2.5 flex items-center justify-between text-on-surface-variant border-t border-outline-variant/50 mt-0.5">
        <div
          className="flex items-center gap-1.5 font-mono text-[11px]"
          style={tabularNumsStyle}
        >
          <span className="material-symbols-outlined text-[14px] text-outline" aria-hidden="true">
            checklist
          </span>
          <span>
            {project.completed_tasks}/{project.total_tasks} tasks
          </span>
        </div>

        <div className="flex items-center gap-1 font-mono text-[11px]" style={tabularNumsStyle}>
          <span suppressHydrationWarning className={isOverBudget ? 'text-error font-medium' : ''}>
            ₹{formatNumber(project.total_spend)} / ₹{formatNumber(project.budget)}
          </span>
        </div>
      </div>

      {/* Target Date if available */}
      {project.target_date && (
        <div
          className="flex items-center gap-1 text-outline font-mono text-[10px]"
          style={tabularNumsStyle}
        >
          <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
            calendar_today
          </span>
          <span>{project.target_date}</span>
        </div>
      )}

      {/* Delete button on hover */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(project.id);
        }}
        className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 rounded-lg p-1 text-outline hover:text-error hover:bg-surface-container transition-colors cursor-pointer"
        title="Delete project"
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          delete
        </span>
      </button>
    </div>
  );
}
