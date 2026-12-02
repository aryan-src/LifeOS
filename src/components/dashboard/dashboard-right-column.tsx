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
  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-primary transition-colors hover:border-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50';

export function DashboardRightColumn({
  assignments,
  projects,
  notes,
  onOpenQuickCapture,
}: DashboardRightColumnProps) {
  const pendingAssignments = assignments.filter(
    (a) => a.status !== 'graded' && a.status !== 'submitted'
  );
  const displayAssignments = pendingAssignments;

  const activeProjects = projects.filter(
    (p) => p.status === 'active' || p.status === 'backlog'
  );
  const displayProjects = activeProjects;

  const recentIdeas = notes;

  return (
    <>
      {/* Assignments Card */}
      <Card
        as="article"
        padding="none"
        surface="lowest"
        className="flex h-full lg:h-full flex-col overflow-hidden min-w-0 !border-outline-variant"
        data-purpose="submissions-card"
      >
        {/* Zone 1: Header Strip */}
        <div className="flex h-11 lg:h-[clamp(36px,5.1dvh,48px)] shrink-0 items-center justify-between gap-2 border-b border-outline-variant/60 bg-surface-container-lowest px-4">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="h-4 w-4 shrink-0 text-outline" aria-hidden="true" />
            <h2 className="font-sans text-title-md font-semibold !text-[clamp(13px,1.6dvh,15px)] tracking-tight text-on-surface">
              Assignments
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/assignments"
              className="font-mono text-[11px] text-outline transition-colors hover:text-primary whitespace-nowrap"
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
              <Plus className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Zone 2: Tinted Body Zone with Padded Inset Panel */}
        <div
          className="flex flex-1 min-h-0 flex-col gap-2 bg-surface-container p-2.5 lg:p-[clamp(8px,1.4dvh,12.5px)] min-w-0"
          data-purpose="bottom-body-zone"
        >
          <div
            className="flex-1 min-h-0 overflow-y-auto rounded-[20px] border border-outline-variant bg-surface-container-high p-3 lg:p-3.5 min-w-0"
            data-purpose="bottom-inset-panel"
          >
            {displayAssignments.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center gap-1 text-center">
                <p className="font-sans text-[13px] font-semibold text-on-surface leading-snug">
                  No pending submissions
                </p>
                <Link
                  href="/assignments"
                  className="font-sans text-[11px] text-outline hover:text-primary hover:underline"
                >
                  All coursework up to date
                </Link>
              </div>
            ) : (
              <div className="flex min-h-full flex-col justify-start divide-y divide-outline-variant/40">
                {displayAssignments.map((assignment) => (
                  <Link
                    key={assignment.id}
                    href="/assignments"
                    className="flex items-center justify-between gap-2 py-1.5 first:pt-0 last:pb-0 transition-colors hover:text-primary"
                  >
                    <div className="min-w-0">
                      <p className="font-sans text-body-xs sm:text-body-sm font-medium text-on-surface leading-snug line-clamp-2 break-words">
                        {assignment.title}
                      </p>
                      <span
                        className="font-mono text-[11px] text-outline"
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
        className="flex h-full lg:h-full flex-col overflow-hidden min-w-0 !border-outline-variant"
        data-purpose="projects-card"
      >
        {/* Zone 1: Header Strip */}
        <div className="flex h-11 lg:h-[clamp(36px,5.1dvh,48px)] shrink-0 items-center justify-between gap-2 border-b border-outline-variant/60 bg-surface-container-lowest px-4">
          <div className="flex items-center gap-2 min-w-0">
            <Folder className="h-4 w-4 shrink-0 text-outline" aria-hidden="true" />
            <h2 className="font-sans text-title-md font-semibold !text-[clamp(13px,1.6dvh,15px)] tracking-tight text-on-surface">
              Projects
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/projects"
              className="font-mono text-[11px] text-outline transition-colors hover:text-primary whitespace-nowrap"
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
              <Plus className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Zone 2: Tinted Body Zone with Padded Inset Panel */}
        <div
          className="flex flex-1 min-h-0 flex-col gap-2 bg-surface-container p-2.5 lg:p-[clamp(8px,1.4dvh,12.5px)] min-w-0"
          data-purpose="bottom-body-zone"
        >
          <div
            className="flex-1 min-h-0 overflow-y-auto rounded-[20px] border border-outline-variant bg-surface-container-high p-4 min-w-0"
            data-purpose="bottom-inset-panel"
          >
            {displayProjects.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center gap-1 text-center">
                <p className="font-sans text-[13px] font-semibold text-on-surface leading-snug">
                  No active projects
                </p>
                <Link
                  href="/projects"
                  className="font-mono text-[11px] font-medium text-primary hover:underline"
                >
                  Start a project →
                </Link>
              </div>
            ) : (
              <div className="flex min-h-full flex-col justify-start divide-y divide-outline-variant/40">
                {displayProjects.map((project) => {
                  const total = project.total_tasks ?? 0;
                  const completed = project.completed_tasks ?? 0;

                  return (
                    <Link
                      key={project.id}
                      href="/projects"
                      className="flex items-center justify-between gap-2.5 py-2 first:pt-0 last:pb-0 transition-colors hover:text-primary"
                    >
                      <span className="font-sans text-body-xs sm:text-body-sm font-medium text-on-surface leading-snug break-words min-w-0">
                        {project.title}
                      </span>
                      <span
                        className="shrink-0 font-mono text-[11px] text-outline"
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
        className="flex h-full lg:h-full flex-col overflow-hidden min-w-0 !border-outline-variant"
        data-purpose="projects-ideas-card"
      >
        {/* Zone 1: Header Strip */}
        <div className="flex h-11 lg:h-[clamp(36px,5.1dvh,48px)] shrink-0 items-center justify-between gap-2 border-b border-outline-variant/60 bg-surface-container-lowest px-4">
          <div className="flex items-center gap-2 min-w-0">
            <Lightbulb className="h-4 w-4 shrink-0 text-outline" aria-hidden="true" />
            <h2 className="font-sans text-title-md font-semibold !text-[clamp(13px,1.6dvh,15px)] tracking-tight text-on-surface">
              <Link href="/notes" className="transition-colors hover:text-primary">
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
            <Plus className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {/* Zone 2: Tinted Body Zone with Padded Inset Panel + Capture Input */}
        <div
          className="flex flex-1 min-h-0 flex-col gap-2 lg:gap-[clamp(6px,1.1dvh,10px)] bg-surface-container p-2.5 lg:p-[clamp(8px,1.4dvh,12.5px)] min-w-0"
          data-purpose="bottom-body-zone"
        >
          <div
            className="flex-1 min-h-0 overflow-y-auto rounded-[20px] border border-outline-variant bg-surface-container-high px-3 py-2 min-w-0"
            data-purpose="bottom-inset-panel"
          >
            {recentIdeas.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center gap-1 text-center">
                <p className="font-sans text-[13px] font-semibold text-on-surface leading-tight">
                  No ideas yet.
                </p>
                <p className="font-sans text-[11px] text-outline leading-tight break-words">
                  Routes to Notes.
                </p>
              </div>
            ) : (
              <div className="flex min-h-full flex-col justify-start divide-y divide-outline-variant/40">
                {recentIdeas.map((note) => (
                  <Link
                    key={note.id}
                    href="/notes"
                    className="block py-1.5 first:pt-0 last:pb-0 transition-colors hover:text-primary"
                  >
                    <p className="font-sans text-body-xs sm:text-body-sm font-medium text-on-surface leading-snug line-clamp-2 break-words">
                      {note.title || 'Untitled note'}
                    </p>
                    {note.content && (
                      <p className="mt-0.5 line-clamp-2 font-sans text-[11px] text-outline leading-snug break-words">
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
            data-purpose="ideas-capture-trigger"
            className="flex min-h-[33px] w-full shrink-0 items-center justify-between gap-2 rounded-[8.5px] border border-outline-variant bg-surface-container-lowest pl-3 pr-1.5 py-1 font-sans text-[12px] text-outline transition-colors hover:border-outline hover:text-on-surface cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
          >
            <span className="text-left">Capture a thought...</span>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] bg-primary text-on-primary">
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        </div>
      </Card>
    </>
  );
}
