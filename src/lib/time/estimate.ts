export const MIN_ESTIMATE_MINUTES = 5;
export const MAX_ESTIMATE_MINUTES = 1440;
export const ESTIMATE_PRESET_MINUTES = [15, 30, 60, 120] as const;

const HINGLISH_HOUR_PHRASES: Record<string, number> = {
  'aadha ghanta': 30,
  'adha ghanta': 30,
  'ek ghanta': 60,
  'dedh ghanta': 90,
  'do ghante': 120,
  'teen ghante': 180,
};

function inRangeOrNull(minutes: number): number | null {
  if (!Number.isFinite(minutes)) return null;
  const rounded = Math.round(minutes);
  if (rounded < MIN_ESTIMATE_MINUTES || rounded > MAX_ESTIMATE_MINUTES) {
    return null;
  }
  return rounded;
}

/**
 * Parses a human duration string (English or Hinglish) into minutes (5..1440).
 * Bare integers/numbers are interpreted as minutes. Returns null when invalid or out of range.
 */
export function parseEstimateInput(input: string | null | undefined): number | null {
  if (typeof input !== 'string') return null;
  const normalized = input.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normalized) return null;

  if (normalized in HINGLISH_HOUR_PHRASES) {
    return inRangeOrNull(HINGLISH_HOUR_PHRASES[normalized]);
  }

  // Bare number -> minutes
  const bareMatch = normalized.match(/^(\d+(?:\.\d+)?)$/);
  if (bareMatch) {
    return inRangeOrNull(Number(bareMatch[1]));
  }

  // Hours + minutes (e.g. "2h 30m", "2h30m", "2 hours 30 min", "2 ghante 30 min")
  const mixedMatch = normalized.match(
    /^(\d+)\s*(?:h|hr|hrs|hour|hours|ghanta|ghante)\s*(\d+)\s*(?:m|min|mins|minute|minutes|mint)?$/
  );
  if (mixedMatch) {
    const hours = Number(mixedMatch[1]);
    const mins = Number(mixedMatch[2]);
    return inRangeOrNull(hours * 60 + mins);
  }

  // Hours only (supports decimals, e.g. "1h", "1.5h", "3 hours", "3 ghante")
  const hoursMatch = normalized.match(
    /^(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours|ghanta|ghante)$/
  );
  if (hoursMatch) {
    return inRangeOrNull(Number(hoursMatch[1]) * 60);
  }

  // Minutes only (e.g. "90m", "90 min", "45 minutes")
  const minsMatch = normalized.match(
    /^(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes|mint)$/
  );
  if (minsMatch) {
    return inRangeOrNull(Number(minsMatch[1]));
  }

  return null;
}

/**
 * Formats duration in minutes into a compact human string (e.g. 90 -> "1h 30m", 45 -> "45m").
 */
export function formatEstimate(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) {
    return '';
  }
  const rounded = Math.round(minutes);
  if (rounded <= 0) return '';

  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;

  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
}
