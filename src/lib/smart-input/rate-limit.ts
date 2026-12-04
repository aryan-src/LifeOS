const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

const requestLogByUser = new Map<string, number[]>();

export interface RateLimitCheckResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Per-user in-memory sliding window rate limiter (20 requests / minute).
 */
export function checkSmartInputRateLimit(
  userId: string,
  nowMs: number = Date.now(),
  limit: number = RATE_LIMIT_MAX_REQUESTS,
  windowMs: number = RATE_LIMIT_WINDOW_MS
): RateLimitCheckResult {
  const cutoff = nowMs - windowMs;
  const timestamps = (requestLogByUser.get(userId) || []).filter((ts) => ts > cutoff);

  if (timestamps.length >= limit) {
    const oldest = timestamps[0] ?? nowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
    requestLogByUser.set(userId, timestamps);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  timestamps.push(nowMs);
  requestLogByUser.set(userId, timestamps);

  // Light opportunistic cleanup so abandoned user buckets don't accumulate
  if (requestLogByUser.size > 500) {
    for (const [key, list] of requestLogByUser.entries()) {
      const active = list.filter((ts) => ts > cutoff);
      if (active.length === 0) requestLogByUser.delete(key);
      else requestLogByUser.set(key, active);
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function resetSmartInputRateLimitForTests() {
  requestLogByUser.clear();
}
