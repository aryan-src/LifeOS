'use client';

import React, { useState, useTransition, useEffect } from 'react';
import { updateProject, deleteProject, type ProjectWithMetrics } from '@/lib/actions/projects';
import type { ProjectStatus } from '@/types/database.types';
import { useUIStore } from '@/lib/store/use-ui-store';
import { X, Edit3, Trash2 } from 'lucide-react';

interface ProjectEditModalProps {
  project: ProjectWithMetrics | null;
  onClose: () => void;
  onSave?: (updated: Partial<ProjectWithMetrics> & { id: string }) => void;
  onDelete?: (id: string) => void;
}

export function ProjectEditModal({
  project,
  onClose,
  onSave,
  onDelete,
}: ProjectEditModalProps) {
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const setModalOpen = useUIStore((state) => state.setModalOpen);

  useEffect(() => {
    if (project) {
      setModalOpen(true);
      return () => {
        setModalOpen(false);
      };
    } else {
      setModalOpen(false);
    }
  }, [project, setModalOpen]);

  if (!project) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    const formData = new FormData(e.currentTarget);

    const title = (formData.get('title') as string) || project.title;
    const description = (formData.get('description') as string) || null;
    const status = (formData.get('status') as ProjectStatus) || project.status;
    const priority = Number(formData.get('priority')) || project.priority;
    const budget = Number(formData.get('budget')) || 0;
    const targetDate = (formData.get('targetDate') as string) || null;

    startTransition(async () => {
      const res = await updateProject(project.id, {
        title,
        description,
        status,
        priority,
        budget,
        targetDate,
      });

      if (res.success && res.data) {
        onSave?.({
          id: project.id,
          title: res.data.title,
          description: res.data.description,
          status: res.data.status,
          priority: res.data.priority,
          budget: res.data.budget,
          target_date: res.data.target_date,
        });
        onClose();
      } else {
        setErrorMessage(res.error || 'Failed to update project.');
      }
    });
  };

  const handleDelete = () => {
    if (!confirm(`Are you sure you want to delete "${project.title}"?`)) return;

    startTransition(async () => {
      onDelete?.(project.id);
      const res = await deleteProject(project.id);
      if (!res.success) {
        setErrorMessage(res.error || 'Failed to delete project.');
      } else {
        onClose();
      }
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-project-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        className="w-full max-w-xl bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-xl overflow-hidden animate-in zoom-in-95 duration-150 font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container-low">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-surface-container text-on-surface border border-outline-variant">
              <Edit3 className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="edit-project-title"
                className="font-sans text-base font-semibold text-on-surface"
              >
                Edit Project
              </h2>
              <p className="text-xs text-outline font-mono">
                #{project.slug}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Error banner */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-error-container border border-error/30 text-on-error-container text-xs">
            {errorMessage}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 md:col-span-2">
              <label className="font-sans text-xs font-medium text-on-surface-variant">
                Project Title <span className="text-error">*</span>
              </label>
              <input
                name="title"
                required
                defaultValue={project.title}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2 font-sans text-sm text-on-surface focus:outline-none focus:border-secondary focus:bg-surface-container-lowest transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-sans text-xs font-medium text-on-surface-variant">
                Status
              </label>
              <select
                name="status"
                defaultValue={project.status}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3 py-2 font-sans text-sm text-on-surface focus:outline-none focus:border-secondary focus:bg-surface-container-lowest transition-colors"
              >
                <option value="backlog">Backlog</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-sans text-xs font-medium text-on-surface-variant">
                Target Deadline
              </label>
              <input
                name="targetDate"
                type="date"
                defaultValue={project.target_date || ''}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2 font-mono text-sm text-on-surface focus:outline-none focus:border-secondary focus:bg-surface-container-lowest transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-sans text-xs font-medium text-on-surface-variant">
                Priority
              </label>
              <select
                name="priority"
                defaultValue={String(project.priority)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3 py-2 font-sans text-sm text-on-surface focus:outline-none focus:border-secondary focus:bg-surface-container-lowest transition-colors"
              >
                <option value="4">P1 - Urgent</option>
                <option value="3">P2 - High</option>
                <option value="2">P3 - Medium</option>
                <option value="1">P4 - Low</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-sans text-xs font-medium text-on-surface-variant">
                Allocated Budget (₹)
              </label>
              <input
                name="budget"
                type="number"
                step="0.01"
                min="0"
                defaultValue={project.budget}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2 text-sm text-on-surface font-mono tabular-nums focus:outline-none focus:border-secondary focus:bg-surface-container-lowest transition-colors"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="font-sans text-xs font-medium text-on-surface-variant">
                Description & Scope
              </label>
              <textarea
                name="description"
                rows={3}
                defaultValue={project.description || ''}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-3 font-sans text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-secondary focus:bg-surface-container-lowest transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-outline-variant/60">
            <button
              type="button"
              onClick={handleDelete}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-sans text-xs font-medium text-error hover:bg-error-container/60 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Delete Project
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={isPending}
                className="px-4 py-2 font-sans text-xs font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-1.5 bg-primary hover:opacity-90 text-on-primary px-5 py-2 rounded-xl font-sans text-xs font-medium shadow-xs transition-opacity disabled:opacity-50 cursor-pointer"
              >
                {isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
