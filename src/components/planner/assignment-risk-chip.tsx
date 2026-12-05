'use client';

import React, { useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import { isPlannerEnabled } from '@/lib/feature-flags';
import { assessDeadlineRisks } from '@/lib/planner/deadline-risk';
import type { PlannerAssignmentInput } from '@/lib/planner/plan-day';
import { getTodayDate } from '@/lib/utils/date';
import { PlannerErrorBoundary } from './planner-error-boundary';

interface AssignmentRiskChipProps {
  assignment: PlannerAssignmentInput;
}

function AssignmentRiskChipInner({ assignment }: AssignmentRiskChipProps) {
  const risk = useMemo(() => {
    const todayDate = getTodayDate();
    return assessDeadlineRisks([assignment], { todayDate })[0] ?? null;
  }, [assignment]);

  if (!risk || !risk.isAtRisk) {
    return null;
  }

  return (
    <span
      data-purpose="assignment-at-risk-chip"
      title={risk.reason}
      className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold bg-error-container text-on-error-container border border-error/30 px-2 py-0.5 rounded-md shrink-0"
    >
      <AlertTriangle className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
      <span>At risk</span>
    </span>
  );
}

export function AssignmentRiskChip({ assignment }: AssignmentRiskChipProps) {
  if (!isPlannerEnabled()) return null;
  return (
    <PlannerErrorBoundary>
      <AssignmentRiskChipInner assignment={assignment} />
    </PlannerErrorBoundary>
  );
}
