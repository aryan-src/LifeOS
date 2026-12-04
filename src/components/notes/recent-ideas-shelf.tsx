'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { NoteWithProject } from '@/lib/actions/notes';

interface RecentIdeasShelfProps {
  initialNotes: NoteWithProject[];
  className?: string;
}

export function RecentIdeasShelf({
  initialNotes,
  className = '',
}: RecentIdeasShelfProps) {
  const [notes] = useState<NoteWithProject[]>(initialNotes);
  const displayNotes = notes.slice(0, 2);
  const pinnedCount = notes.filter((n) => n.is_pinned).length;

  const handleOpenQuickNote = () => {
    window.dispatchEvent(new CustomEvent('open-smart-input', { detail: { prefill: 'Idea: ' } }));
  };

  const formatDateShort = (dateStr?: string) => {
    if (!dateStr) return 'OCT 15';
    try {
      const d = new Date(dateStr);
      const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
      return `${months[d.getMonth()]} ${d.getDate()}`;
    } catch {
      return 'RECENT';
    }
  };

  return (
    <section
      className={`flex flex-col h-full justify-between gap-3 ${className}`}
      data-purpose="section-recent-ideas"
    >
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between pb-2 border-b border-outline-variant/40">
        <h2 className="text-base font-bold font-sans text-on-surface tracking-tight leading-none">
          Recent Ideas
        </h2>
        <button
          type="button"
          onClick={handleOpenQuickNote}
          className="text-[10px] font-medium text-on-surface-variant hover:text-on-surface transition-colors flex items-center gap-1 bg-surface-container hover:bg-surface-container-high px-2 py-0.5 rounded border border-outline-variant cursor-pointer"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          </svg>
          <span>New note</span>
        </button>
      </div>

      {/* Note cards */}
      <div className="py-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-stretch">
        {displayNotes.length === 0 ? (
          <div className="col-span-2 text-center text-[11px] text-on-surface-variant py-3">
            No notes recorded.{' '}
            <Link href="/notes" className="text-on-surface underline font-medium">
              Write one
            </Link>
          </div>
        ) : (
          displayNotes.map((note) => {
            const tags = Array.isArray(note.tags) ? note.tags : [];
            const tagLabel = typeof tags[0] === 'string' ? tags[0] : (note.content && note.content.length > 40 ? 'draft' : 'note');

            return (
              <Link
                key={note.id}
                href="/notes"
                className="p-2.5 rounded-xl border border-outline-variant bg-surface-container-low hover:border-outline/50 transition-colors cursor-pointer flex flex-col justify-between group"
              >
                <p className="text-[10.5px] font-sans text-on-surface-variant leading-snug line-clamp-3">
                  <span className="font-semibold text-on-surface">{note.title}</span>
                  {note.content ? ` — ${note.content.replace(/^[#\s*]+/, '')}` : ''}
                </p>
                <div className="flex items-center justify-between text-[9px] font-mono tabular-nums text-outline pt-1 border-t border-outline-variant/40 mt-1 shrink-0">
                  <span>{formatDateShort(note.created_at)}</span>
                  <span className="bg-surface-container text-on-surface-variant px-1 py-0.2 rounded uppercase text-[8px] font-medium">
                    {tagLabel}
                  </span>
                </div>
              </Link>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="mt-auto shrink-0 pt-1.5 border-t border-outline-variant/40 flex items-center justify-between text-xs">
        <span className="text-[10px] font-mono tabular-nums text-outline">
          {notes.length} note{notes.length === 1 ? '' : 's'} · {pinnedCount} pinned
        </span>
        <Link
          className="hover:text-on-surface font-sans transition-colors text-[11px] font-medium text-on-surface-variant"
          href="/notes"
        >
          Open scratchpad →
        </Link>
      </div>
    </section>
  );
}
