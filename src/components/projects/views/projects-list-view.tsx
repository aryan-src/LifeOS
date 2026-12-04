'use client';

import React from 'react';
import Link from 'next/link';
import type { ProjectWithMetrics } from '@/lib/actions/projects';
import type { ProjectStatus } from '@/types/database.types';
import { STATUS_CONFIG, PRIORITY_CONFIG, getDaysRemaining } from '../project-helpers';
import { formatNumber } from '@/lib/utils/format';
import { ProgressBar } from '@/components/ui/progress-bar';
import {
  Edit3,
  Trash2,
  FileText,
  AlertTriangle,
  Plus,
  Inbox,
} from 'lucide-react';

interface ProjectsListViewProps {
  projects: ProjectWithMetrics[];
  onStatusChange: (projectId: string, newStatus: ProjectStatus) => void;
  onDelete: (projectId: string) => void;
  onEdit: (project: ProjectWithMetrics) => void;
  onNewProject: () => void;
}

export function ProjectsListView({
  projects,
  onStatusChange,
  onDelete,
  onEdit,
  onNewProject,
}: ProjectsListViewProps) {
  const tabularNumsStyle: React.CSSProperties = {
    fontVariantNumeric: 'lining-nums tabular-nums',
  };

  if (projects.length === 0) {
    return (
      <div
        data-purpose="projects-empty-surface"
        className="w-full bg-surface-container-lowest border border-outline-variant rounded-2xl p-12 text-center flex flex-col items-center justify-center"
      >
        <div className="w-12 h-12 rounded-2xl bg-surface-container flex items-center justify-center text-outline mb-3">
          <Inbox className="w-6 h-6" aria-hidden="true" />
        </div>
        <h3 className="font-sans text-sm font-semibold text-on-surface">No projects found</h3>
        <p className="font-sans text-xs text-on-surface-variant mt-1 max-w-sm">
          No projects match your current filters. Initiate a new project or adjust your search.
        </p>
        <button
          type="button"
          onClick={onNewProject}
          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary font-sans text-xs font-medium hover:opacity-90 transition-opacity shadow-xs cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New Project</span>
        </button>
      </div>
    );
  }

  return (
    <div
      data-purpose="projects-list-surface"
      className="w-full bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden"
    >
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant font-sans text-[11px] font-semibold uppercase tracking-wider">
              <th className="py-3 px-3.5 w-10 text-center font-mono" scope="col">
                #
              </th>
              <th className="py-3 px-4 min-w-[260px]" scope="col">
                Project &amp; Description
              </th>
              <th className="py-3 px-3 min-w-[120px]" scope="col">
                Status
              </th>
              <th className="py-3 px-3 min-w-[150px]" scope="col">
                Task Completion
              </th>
              <th className="py-3 px-3 min-w-[140px]" scope="col">
                Budget Burn
              </th>
              <th className="py-3 px-3 min-w-[140px]" scope="col">
                Target Date
              </th>
              <th className="py-3 px-3 min-w-[100px]" scope="col">
                Priority
              </th>
              <th className="py-3 px-4 w-28 text-right" scope="col">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/40">
            {projects.map((project, idx) => {
              const priority = PRIORITY_CONFIG[project.priority] || PRIORITY_CONFIG[2];
              const daysInfo = getDaysRemaining(project.target_date);
              const totalTasks = project.total_tasks || 0;
              const completedTasks = project.completed_tasks || 0;
              const completionPct =
                totalTasks > 0
                  ? Math.round((completedTasks / totalTasks) * 100)
                  : project.completion_percentage || 0;

              const budget = Number(project.budget) || 0;
              const spend = Number(project.total_spend) || 0;
              const isOverBudget = budget > 0 && spend > budget;

              return (
                <tr
                  key={project.id}
                  className="hover:bg-surface-container-low/60 transition-colors group"
                >
                  {/* Row index */}
                  <td
                    className="py-3.5 px-3.5 text-center text-outline font-mono text-[11px]"
                    style={tabularNumsStyle}
                  >
                    {idx + 1}
                  </td>

                  {/* Title, description & slug */}
                  <td className="py-3.5 px-4">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-sans font-semibold text-sm text-on-surface group-hover:text-secondary transition-colors">
                          {project.title}
                        </span>
                        {project.slug && (
                          <span
                            className="inline-block px-1.5 py-0.5 text-[10px] font-mono font-medium bg-surface-container border border-outline-variant/50 text-on-surface-variant rounded"
                            style={tabularNumsStyle}
                          >
                            {`#${project.slug}`}
                          </span>
                        )}
                      </div>
                      {project.description && (
                        <p className="font-sans text-on-surface-variant text-xs mt-0.5 line-clamp-1 max-w-sm">
                          {project.description}
                        </p>
                      )}
                    </div>
                  </td>

                  {/* Status Dropdown */}
                  <td className="py-3.5 px-3">
                    <div className="relative inline-block">
                      <select
                        aria-label={`Status for ${project.title}`}
                        value={project.status}
                        onChange={(e) =>
                          onStatusChange(project.id, e.target.value as ProjectStatus)
                        }
                        className={`font-sans text-xs font-medium rounded-full px-2.5 py-1 pr-6 cursor-pointer appearance-none transition-colors focus:outline-none focus:ring-1 focus:ring-secondary ${
                          STATUS_CONFIG[project.status]?.badgeClass || ''
                        }`}
                      >
                        <option value="backlog">Backlog</option>
                        <option value="active">Active</option>
                        <option value="paused">Paused</option>
                        <option value="completed">Completed</option>
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-on-surface-variant">
                        <span className="text-[10px]" aria-hidden="true">▾</span>
                      </div>
                    </div>
                  </td>

                  {/* Task Completion */}
                  <td className="py-3.5 px-3">
                    <div className="flex flex-col gap-1.5 max-w-[140px]">
                      <div className="flex items-center justify-between font-mono text-[11px]" style={tabularNumsStyle}>
                        <span className="text-on-surface font-semibold">
                          {`${completionPct}%`}
                        </span>
                        <span className="text-outline text-[10px]">
                          {`${completedTasks}/${totalTasks} tasks`}
                        </span>
                      </div>
                      <ProgressBar
                        value={completionPct}
                        tone="secondary"
                        size="sm"
                        label={`${project.title} completion`}
                      />
                    </div>
                  </td>

                  {/* Budget Burn */}
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-1.5 text-[11px]">
                      {isOverBudget && (
                        <AlertTriangle className="w-3.5 h-3.5 text-error shrink-0" aria-hidden="true" />
                      )}
                      <div className="flex flex-col">
                        <span
                          className={`font-mono font-semibold ${
                            isOverBudget
                              ? 'text-error'
                              : 'text-on-surface'
                          }`}
                          style={tabularNumsStyle}
                        >
                          {`₹${formatNumber(spend)}`}
                        </span>
                        <span className="font-sans text-[10px] text-outline">
                          of <span className="font-mono" style={tabularNumsStyle}>{`₹${formatNumber(budget)}`}</span> allocated
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Target Date */}
                  <td className="py-3.5 px-3">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-mono text-[11px] text-on-surface" style={tabularNumsStyle}>
                        {project.target_date || '—'}
                      </span>
                      <span
                        className={`inline-block w-fit text-[10px] px-1.5 py-0.5 rounded font-mono ${daysInfo.badgeClass}`}
                        style={tabularNumsStyle}
                      >
                        {daysInfo.label}
                      </span>
                    </div>
                  </td>

                  {/* Priority */}
                  <td className="py-3.5 px-3">
                    <span
                      className={`inline-block px-2 py-0.5 text-[11px] rounded-md font-mono ${priority.badgeClass}`}
                      style={tabularNumsStyle}
                    >
                      {priority.label}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {/* Promote Note / Notes Link */}
                      <Link
                        href={`/notes?project=${project.id}`}
                        title="View project notes & sparks"
                        aria-label={`View notes for ${project.title}`}
                        className="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>

                      {/* Edit Modal */}
                      <button
                        type="button"
                        onClick={() => onEdit(project)}
                        title="Edit project"
                        aria-label={`Edit ${project.title}`}
                        className="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => onDelete(project.id)}
                        title="Delete project"
                        aria-label={`Delete ${project.title}`}
                        className="p-1.5 rounded-lg text-outline hover:text-error hover:bg-error-container/60 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
