'use client';

import React, { useState, useRef } from 'react';
import { X, Award, CheckCircle } from 'lucide-react';
import type { AssignmentWithProject } from '@/lib/actions/assignments';
import { useModalA11y } from '@/hooks/use-modal-a11y';

interface GradeModalProps {
  assignment: AssignmentWithProject;
  isOpen: boolean;
  onClose: () => void;
  onGrade: (id: string, marksAchieved: number, totalMarks: number) => Promise<void>;
}

export function GradeModal({ assignment, isOpen, onClose, onGrade }: GradeModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  useModalA11y(isOpen, onClose, modalRef);
  const [marksAchieved, setMarksAchieved] = useState<string>(
    assignment.marks_achieved !== null && assignment.marks_achieved !== undefined
      ? String(assignment.marks_achieved)
      : ''
  );
  const [totalMarks, setTotalMarks] = useState<string>(
    assignment.total_marks !== null && assignment.total_marks !== undefined
      ? String(assignment.total_marks)
      : '100'
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const achievedNum = parseFloat(marksAchieved);
  const totalNum = parseFloat(totalMarks);
  const percentage =
    !isNaN(achievedNum) && !isNaN(totalNum) && totalNum > 0
      ? Math.round((achievedNum / totalNum) * 100)
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isNaN(achievedNum) || achievedNum < 0) {
      setError('Please enter a valid positive number for marks achieved.');
      return;
    }
    if (isNaN(totalNum) || totalNum <= 0) {
      setError('Total marks must be greater than zero.');
      return;
    }
    if (achievedNum > totalNum) {
      setError('Marks achieved cannot exceed total marks.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onGrade(assignment.id, achievedNum, totalNum);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to record grade.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-on-surface/35 backdrop-blur-sm transition-all duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="w-full max-w-md rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 flex flex-col gap-5 text-on-surface"
        role="dialog"
        aria-modal="true"
        aria-labelledby="grade-modal-title"
      >
        <div className="flex items-start justify-between pb-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-container text-on-secondary-container border border-secondary/25">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h3 id="grade-modal-title" className="font-sans font-semibold text-on-surface text-base tracking-tight">
                Record Grade
              </h3>
              <p className="font-sans text-xs text-on-surface-variant line-clamp-1 mt-0.5">
                {assignment.subject}: {assignment.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-outline hover:text-on-surface hover:bg-surface-container rounded-xl p-1.5 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-error-container border border-error/30 font-sans text-xs text-on-error-container leading-relaxed">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label className="font-sans text-xs font-semibold text-on-surface tracking-wide">
                Marks Achieved
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={marksAchieved}
                onChange={(e) => setMarksAchieved(e.target.value)}
                placeholder="e.g. 85"
                required
                autoFocus
                className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low font-mono text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-secondary focus:bg-surface-container-lowest transition-colors"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-sans text-xs font-semibold text-on-surface tracking-wide">
                Total Marks
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={totalMarks}
                onChange={(e) => setTotalMarks(e.target.value)}
                placeholder="e.g. 100"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low font-mono text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-secondary focus:bg-surface-container-lowest transition-colors"
              />
            </div>
          </div>

          {percentage !== null && (
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs text-on-surface-variant">
              <span className="font-sans font-medium">Computed Score:</span>
              <span
                className="font-mono font-semibold text-secondary text-sm"
                style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
              >
                {percentage}%
              </span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 mt-1 border-t border-outline-variant/40">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 font-sans text-xs font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-secondary hover:opacity-95 text-on-secondary font-sans text-xs font-semibold transition-opacity cursor-pointer disabled:opacity-50"
            >
              <CheckCircle size={14} />
              <span>{isSubmitting ? 'Saving...' : 'Save Grade'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
