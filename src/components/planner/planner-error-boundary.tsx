'use client';

import React from 'react';

interface PlannerErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface PlannerErrorBoundaryState {
  hasError: boolean;
}

/**
 * Local error boundary for additive planner, risk, and forecast widgets
 * so any unexpected render failure never breaks surrounding views.
 */
export class PlannerErrorBoundary extends React.Component<
  PlannerErrorBoundaryProps,
  PlannerErrorBoundaryState
> {
  constructor(props: PlannerErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): PlannerErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('[PlannerErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}
