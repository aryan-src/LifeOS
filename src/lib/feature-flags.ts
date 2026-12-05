export function isPlannerEnabled(): boolean {
  return process.env.NEXT_PUBLIC_FEATURE_PLANNER === 'true';
}

export function isSmartQueryEnabled(): boolean {
  return process.env.NEXT_PUBLIC_FEATURE_SMART_QUERY === 'true';
}
