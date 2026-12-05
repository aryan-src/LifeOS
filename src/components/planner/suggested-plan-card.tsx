'use client';

import React, { useEffect, useState, useTransition } from 'react';
import { Check, Sparkles, Clock } from 'lucide-react';
import { isPlannerEnabled } from '@/lib/feature-flags';
import { getDayPlanAction } from '@/lib/actions/planner';
import { createTask, startTaskFocus } from '@/lib/actions/tasks';
import type { DayPlanResult, PlannedItem } from '@/lib/planner/plan-day';
import { PlannerErrorBoundary } from './planner-error-boundary';

function SuggestedPlanCardInner() {
  const [plan, setPlan] = useState<DayPlanResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acceptedIds, setAcceptedIds] = useState<Record<string, boolean>>({});
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    let active = true;
    getDayPlanAction()
      .then((res) => {
        if (!active) return;
        if (res.success && res.data) {
          setPlan(res.data);
          setError(null);
        } else {
          setError(res.error || 'Could not load suggested plan.');
        }
      })
      .catch(() => {
        if (active) setError('Could not load suggested plan.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleAccept = (item: PlannedItem) => {
    setPendingId(item.id);
    startTransition(async () => {
      try {
        if (item.sourceType === 'task') {
          const res = await startTaskFocus(item.id);
          if (res.success) {
            setAcceptedIds((prev) => ({ ...prev, [item.id]: true }));
          }
        } else {
          const formData = new FormData();
          formData.set(
            'title',
            item.subtitle ? `${item.title} (${item.subtitle})` : item.title
          );
          if (item.dueDate) {
            formData.set('dueDate', item.dueDate);
          }
          formData.set('priority', '3');
          const res = await createTask(null, formData);
          if (res.success) {
            setAcceptedIds((prev) => ({ ...prev, [item.id]: true }));
          }
        }
      } finally {
        setPendingId(null);
      }
    });
  };

  if (loading) {
    return (
      <div
        data-purpose="suggested-plan-loading"
        className="rounded-[12px] border border-outline-variant bg-surface-container-low px-3 py-2.5 animate-pulse"
      >
        <div className="h-3.5 w-28 rounded bg-surface-container-high mb-2" />
        <div className="h-3 w-full rounded bg-surface-container-high" />
      </div>
    );
  }

  if (error || !plan || plan.items.length === 0) {
    return null;
  }

  const visibleItems = plan.items.slice(0, 3);

  return (
    <section
      data-purpose="suggested-plan-card"
      className="rounded-[12px] border border-outline-variant bg-surface-container-low px-3 py-2.5 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-secondary shrink-0" aria-hidden="true" />
          <span className="font-sans text-[12px] font-semibold text-on-surface">
            Suggested plan
          </span>
        </div>
        <span className="font-mono text-[11px] text-on-surface-variant tabular-nums flex items-center gap-1">
          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
          {plan.totalMinutes}m / {plan.budgetMinutes}m
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        {visibleItems.map((item) => {
          const isAccepted = Boolean(acceptedIds[item.id]);
          const isPending = pendingId === item.id;
          return (
            <div
              key={`${item.sourceType}-${item.id}`}
              className="flex items-center justify-between gap-2 rounded-lg border border-outline-variant/60 bg-surface-container-lowest px-2.5 py-1.5"
            >
              <div className="min-w-0 flex-1">
                <p className="font-sans text-[12px] font-medium text-on-surface truncate">
                  {item.title}
                </p>
                <p className="font-mono text-[10px] text-on-surface-variant truncate">
                  {item.estimatedMinutes}m · {item.reason}
                </p>
              </div>
              <button
                type="button"
                disabled={isAccepted || isPending}
                onClick={() => handleAccept(item)}
                className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-sans text-[11px] font-medium transition-colors cursor-pointer disabled:cursor-default ${
                  isAccepted
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'bg-primary text-on-primary hover:opacity-90'
                }`}
              >
                {isAccepted ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>Accepted</span>
                  </>
                ) : isPending ? (
                  <span>Adding…</span>
                ) : (
                  <span>Accept</span>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function SuggestedPlanCard() {
  if (!isPlannerEnabled()) return null;
  return (
    <PlannerErrorBoundary>
      <SuggestedPlanCardInner />
    </PlannerErrorBoundary>
  );
}
