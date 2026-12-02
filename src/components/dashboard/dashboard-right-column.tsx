'use client';

import React from 'react';
import Link from 'next/link';
import { FileText, Folder, Lightbulb, ArrowRight, Plus } from 'lucide-react';
import type { AssignmentWithProject } from '@/lib/actions/assignments';
import type { ProjectWithMetrics } from '@/lib/actions/projects';
import type { NoteWithProject } from '@/lib/actions/notes';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';

interface DashboardRightColumnProps {
  assignments: AssignmentWithProject[];
  projects: ProjectWithMetrics[];
  notes: NoteWithProject[];
  onOpenQuickCapture: (prefix: string) => void;
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

const CIRCLE_PLUS_BTN_CLASS =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant transition-colors hover:border-secondary hover:text-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50';

export function DashboardRightColumn({
  assignments,
  projects,
  notes,
  onOpenQuickCapture,
}: DashboardRightColumnProps) {
  const pendingAssignments = assignments.filter(
    (a) => a.status !== 'graded' && a.status !== 'submitted'
  );
  const displayAssignments = pendingAssignments.slice(0, 3);

  const activeProjects = projects.filter(
    (p) => p.status === 'active' || p.status === 'backlog'
  );
  const displayProjects = activeProjects.slice(0, 3);

  const recentIdeas = notes.slice(0, 2);

  return (
    <>
      {/* Assignments Card */}
      <Card
        as="article"
        padding="none"
        surface="lowest"
        className="flex h-full flex-col overflow-hidden min-w-0"
        data-purpose="submissions-card"
      >
        {/* Zone 1: Header Strip */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-outline-variant/30 bg-surface-container-lowest px-4 py-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="h-4 w-4 shrink-0 text-on-surface-variant" aria-hidden="true" />
            <h2 className="font-sans text-title-md font-semibold tracking-tight text-on-surface">
              Assignments
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/assignments"
              className="font-mono text-label-sm text-on-surface-variant transition-colors hover:text-secondary whitespace-nowrap"
              style={LINING_NUMS_STYLE}
            >
              {pendingAssignments.length} due
            </Link>
            <Link
              href="/assignments"
              aria-label="Add Assignment"
              title="Add Assignment"
              className={CIRCLE_PLUS_BTN_CLASS}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Zone 2: Tinted Body Zone with 16px-padded Inset Panel */}
        <div className="flex flex-1 flex-col gap-3 bg-surface-container-low/55 p-3.5 sm:p-4 min-w-0">
          <div className="flex flex-1 flex-col justify-center rounded-2xl border border-outline-variant/40 bg-surface-container p-4 min-w-0">
            {displayAssignments.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-1.5 text-center">
                <p className="font-sans text-body-sm font-semibold text-on-surface leading-snug">
                  No pending submissions
                </p>
                <p className="font-sans text-body-xs text-on-surface-variant leading-relaxed break-words">
                  All coursework and assignments are up to date.
                </p>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-start divide-y divide-outline-variant/30">
                {displayAssignments.map((assignment) => (
                  <Link
                    key={assignment.id}
                    href="/assignments"
                    className="flex items-center justify-between gap-2.5 py-2.5 first:pt-0 last:pb-0 transition-colors hover:text-secondary"
                  >
                    <div className="min-w-0">
                      <p className="font-sans text-body-sm font-medium text-on-surface leading-snug line-clamp-2 break-words">
                        {assignment.title}
                      </p>
                      <span
                        className="font-mono text-[11px] text-on-surface-variant"
                        style={LINING_NUMS_STYLE}
                      >
                        {assignment.due_date ? `Due ${assignment.due_date.slice(0, 10)}` : 'No due date'}
                      </span>
                    </div>
                    <Pill tone="tertiary">Pending</Pill>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Projects Card */}
      <Card
        as="article"
        padding="none"
        surface="lowest"
        className="flex h-full flex-col overflow-hidden min-w-0"
        data-purpose="projects-card"
      >
        {/* Zone 1: Header Strip */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-outline-variant/30 bg-surface-container-lowest px-4 py-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <Folder className="h-4 w-4 shrink-0 text-on-surface-variant" aria-hidden="true" />
            <h2 className="font-sans text-title-md font-semibold tracking-tight text-on-surface">
              Projects
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/projects"
              className="font-mono text-label-sm text-on-surface-variant transition-colors hover:text-secondary whitespace-nowrap"
              style={LINING_NUMS_STYLE}
            >
              {activeProjects.length} active
            </Link>
            <Link
              href="/projects"
              aria-label="Add Project"
              title="Add Project"
              className={CIRCLE_PLUS_BTN_CLASS}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Zone 2: Tinted Body Zone with 16px-padded Inset Panel */}
        <div className="flex flex-1 flex-col gap-3 bg-surface-container-low/55 p-3.5 sm:p-4 min-w-0">
          <div className="flex flex-1 flex-col justify-center rounded-2xl border border-outline-variant/40 bg-surface-container p-4 min-w-0">
            {displayProjects.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
                <p className="font-sans text-body-sm font-semibold text-on-surface leading-snug">
                  No active projects
                </p>
                <Link
                  href="/projects"
                  className="font-mono text-label-sm font-medium text-secondary hover:underline"
                >
                  Start a project →
                </Link>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-center divide-y divide-outline-variant/40">
                {displayProjects.map((project) => {
                  const total = project.total_tasks ?? 0;
                  const completed = project.completed_tasks ?? 0;

                  return (
                    <Link
                      key={project.id}
                      href="/projects"
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 transition-colors hover:text-secondary"
                    >
                      <span className="font-sans text-body-sm font-medium text-on-surface leading-snug break-words min-w-0">
                        {project.title}
                      </span>
                      <span
                        className="shrink-0 font-mono text-label-sm text-on-surface-variant"
                        style={LINING_NUMS_STYLE}
                      >
                        {completed}/{total} tasks
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Ideas Scratchpad Card */}
      <Card
        as="article"
        padding="none"
        surface="lowest"
        className="flex h-full flex-col overflow-hidden min-w-0"
        data-purpose="projects-ideas-card"
      >
        {/* Zone 1: Header Strip */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-outline-variant/30 bg-surface-container-lowest px-4 py-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <Lightbulb className="h-4 w-4 shrink-0 text-on-surface-variant" aria-hidden="true" />
            <h2 className="font-sans text-title-md font-semibold tracking-tight text-on-surface">
              <Link href="/notes" className="transition-colors hover:text-secondary">
                Ideas
              </Link>
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onOpenQuickCapture('Note: ')}
            aria-label="Add Idea"
            title="Capture Idea"
            className={CIRCLE_PLUS_BTN_CLASS}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Zone 2: Tinted Body Zone with 16px-padded Inset Panel + Capture Input */}
        <div className="flex flex-1 flex-col gap-3 bg-surface-container-low/55 p-3.5 sm:p-4 min-w-0">
          <div className="flex flex-1 flex-col justify-center rounded-2xl border border-outline-variant/40 bg-surface-container p-4 min-w-0">
            {recentIdeas.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-1.5 text-center">
                <p className="font-sans text-body-sm font-semibold text-on-surface leading-snug">
                  No ideas yet.
                </p>
                <p className="font-sans text-body-xs text-on-surface-variant leading-relaxed break-words">
                  Jot a quick thought and it routes directly to your Notes.
                </p>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-start divide-y divide-outline-variant/30">
                {recentIdeas.map((note) => (
                  <Link
                    key={note.id}
                    href="/notes"
                    className="block py-2.5 first:pt-0 last:pb-0 transition-colors hover:text-secondary"
                  >
                    <p className="font-sans text-body-sm font-medium text-on-surface leading-snug line-clamp-2 break-words">
                      {note.title || 'Untitled note'}
                    </p>
                    {note.content && (
                      <p className="mt-0.5 line-clamp-2 font-sans text-body-xs text-on-surface-variant leading-relaxed break-words">
                        {note.content}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenQuickCapture('Note: ')}
            className="flex w-full shrink-0 items-center justify-between gap-2 rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-3.5 py-2 font-sans text-body-sm text-on-surface-variant transition-colors hover:border-outline/60 hover:text-on-surface cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
          >
            <span className="text-left">Capture a thought...</span>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary text-on-primary">
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        </div>
      </Card>
    </>
  );
}
