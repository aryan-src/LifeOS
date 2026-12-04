'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ClipboardList,
  Folder,
  FolderOpen,
  Lightbulb,
  ArrowRight,
} from 'lucide-react';
import type { AssignmentWithProject } from '@/lib/actions/assignments';
import type { ProjectWithMetrics } from '@/lib/actions/projects';
import type { NoteWithProject } from '@/lib/actions/notes';
import { Pill } from '@/components/ui/pill';
import { BottomCardShell, BottomInsetEmpty } from './bottom-card-shell';

interface DashboardRightColumnProps {
  assignments: AssignmentWithProject[];
  projects: ProjectWithMetrics[];
  notes: NoteWithProject[];
  onOpenSmartInput: (prefix: string) => void;
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

export function DashboardRightColumn({
  assignments,
  projects,
  notes,
  onOpenSmartInput,
}: DashboardRightColumnProps) {
  const [ideaDraft, setIdeaDraft] = useState('');

  const pendingAssignments = assignments.filter(
    (a) => a.status !== 'graded' && a.status !== 'submitted'
  );
  const activeProjects = projects.filter(
    (p) => p.status === 'active' || p.status === 'backlog'
  );

  const handleIdeaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = ideaDraft.trim();
    onOpenSmartInput(trimmed ? `Idea: ${trimmed}` : 'Idea: ');
    setIdeaDraft('');
  };

  return (
    <>
      {/* Assignments Card */}
      <BottomCardShell
        purpose="submissions-card"
        title="Assignments"
        icon={<ClipboardList className="h-4 w-4" />}
        actionHref="/assignments"
        actionLabel="Add Assignment"
      >
        {pendingAssignments.length === 0 ? (
          <BottomInsetEmpty
            icon={<ClipboardList className="h-3.5 w-3.5" />}
            title="No pending submissions"
            description="All coursework and assignments are up to date."
            ctaHref="/assignments"
            ctaLabel="+ New Assignment"
          />
        ) : (
          <div className="flex flex-col justify-start divide-y divide-outline-variant/40">
            {pendingAssignments.map((assignment) => (
              <Link
                key={assignment.id}
                href="/assignments"
                className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 transition-colors hover:text-primary"
              >
                <div className="min-w-0">
                  <p className="font-sans text-body-xs sm:text-body-sm font-medium text-on-surface leading-snug line-clamp-2 break-words">
                    {assignment.title}
                  </p>
                  <span
                    className="font-mono text-[11px] dash-text-muted"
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
      </BottomCardShell>

      {/* Projects Card */}
      <BottomCardShell
        purpose="projects-card"
        title="Projects"
        icon={<Folder className="h-4 w-4" />}
        actionHref="/projects"
        actionLabel="Add Project"
      >
        {activeProjects.length === 0 ? (
          <BottomInsetEmpty
            icon={<FolderOpen className="h-3.5 w-3.5" />}
            title="No projects yet."
            description="Start a project to track goals and milestones."
            ctaHref="/projects"
            ctaLabel="New project +"
          />
        ) : (
          <div className="flex flex-col justify-start divide-y divide-outline-variant/40">
            {activeProjects.map((project) => {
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
                    className="shrink-0 font-mono text-[11px] dash-text-muted"
                    style={LINING_NUMS_STYLE}
                  >
                    {completed}/{total} tasks
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </BottomCardShell>

      {/* Ideas Scratchpad Card */}
      <BottomCardShell
        purpose="projects-ideas-card"
        title={
          <Link href="/notes" className="transition-colors hover:opacity-90">
            Ideas
          </Link>
        }
        icon={<Lightbulb className="h-4 w-4" />}
        onActionClick={() => onOpenSmartInput('Idea: ')}
        actionLabel="Add Idea"
        footer={
          <form
            onSubmit={handleIdeaSubmit}
            data-purpose="ideas-capture-trigger"
            className="flex w-full shrink-0 items-center justify-between gap-2 rounded-[12px] border pl-3 pr-1 py-1"
          >
            <input
              type="text"
              data-purpose="ideas-capture-input"
              value={ideaDraft}
              onChange={(e) => setIdeaDraft(e.target.value)}
              placeholder="Capture a thought..."
              aria-label="Capture a thought"
              className="bg-transparent border-none p-0 w-full font-sans text-[13px] leading-[18px] focus:ring-0 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Save thought"
              data-purpose="ideas-capture-submit"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] transition-opacity hover:opacity-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
            >
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        }
      >
        {notes.length === 0 ? (
          <BottomInsetEmpty
            title="No ideas yet."
            description="Jot a quick thought and it routes directly to your Notes."
          />
        ) : (
          <div className="flex flex-col justify-start divide-y divide-outline-variant/40">
            {notes.map((note) => (
              <Link
                key={note.id}
                href="/notes"
                className="block py-1.5 first:pt-0 last:pb-0 transition-colors hover:text-primary"
              >
                <p className="font-sans text-body-xs sm:text-body-sm font-medium text-on-surface leading-snug line-clamp-2 break-words">
                  {note.title || 'Untitled note'}
                </p>
                {note.content && (
                  <p className="mt-0.5 line-clamp-2 font-sans text-[11px] dash-text-muted leading-snug break-words">
                    {note.content}
                  </p>
                )}
              </Link>
            ))}
          </div>
        )}
      </BottomCardShell>
    </>
  );
}
