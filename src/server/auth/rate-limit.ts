// Database-backed rate limiting (docs/SECURITY.md §3, D-031).
// Atomic fixed-window upserts on the rate_limits table — race-free across
// serverless instances without Redis. Expired rows are cleaned up
// opportunistically via the expires_at index. No user data is stored.
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";
import { getEnv, RATE_LIMIT_DEFAULTS } from "@/lib/env";

export interface RateLimitResult {
  allowed: boolean;
  /** Seconds until the current window resets (for the Retry-After header). */
  retryAfterSeconds: number;
}

/**
 * Atomically increment the fixed-window counter for `key` and report whether
 * the request is within `max` allowed attempts. Single statement — the window
 * resets on the first request of a new window.
 *
 * The upsert uses INSERT ... ON CONFLICT so the counter is race-free:
 * - No row yet, or the row's window expired → start a new window at `max-1`?
 *   No: a fresh window starts at 1 (this request counts).
 * - Existing, unexpired row → increment.
 * When the increment exceeds the limit the request is rejected (429).
 */
export async function consumeRateLimit(
  key: string,
  max: number,
  windowMs: number,
  now: Date = new Date(),
): Promise<RateLimitResult> {
  const db = getDb();
  const windowStart = new Date(Math.floor(now.getTime() / windowMs) * windowMs);
  const expiresAt = new Date(windowStart.getTime() + windowMs);

  // Atomic fixed-window upsert (single parameterised statement).
  // When the existing window has expired it is reset; otherwise the counter
  // increments. RETURNING reports the resulting count and window start.
  const rows = await db
    .insert(rateLimits)
    .values({
      key,
      requestCount: 1,
      windowStart,
      expiresAt,
    })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        requestCount: sql`CASE WHEN ${rateLimits.expiresAt} <= ${now.toISOString()} THEN 1 ELSE ${rateLimits.requestCount} + 1 END`,
        windowStart: sql`CASE WHEN ${rateLimits.expiresAt} <= ${now.toISOString()} THEN ${windowStart.toISOString()}::timestamptz ELSE ${rateLimits.windowStart} END`,
        expiresAt: sql`CASE WHEN ${rateLimits.expiresAt} <= ${now.toISOString()} THEN ${expiresAt.toISOString()}::timestamptz ELSE ${rateLimits.expiresAt} END`,
      },
    })
    .returning({ requestCount: rateLimits.requestCount, windowStart: rateLimits.windowStart });

  const row = rows[0];
  const count = row?.requestCount ?? 0;
  const ws = row?.windowStart ? new Date(row.windowStart).getTime() : expiresAt.getTime();
  const retryAfterSeconds = Math.max(1, Math.ceil((ws + windowMs - now.getTime()) / 1000));

  if (count > max) {
    return { allowed: false, retryAfterSeconds };
  }
  return { allowed: true, retryAfterSeconds };
}

/** Opportunistic cleanup of expired rows (called after rate-limit events). */
export async function cleanupExpiredRateLimits(now: Date = new Date()): Promise<void> {
  try {
    await getDb()
      .delete(rateLimits)
      .where(sql`${rateLimits.expiresAt} <= ${now.toISOString()}`);
  } catch {
    // Cleanup is best-effort; never fail the request because of it.
  }
}

/** Login rate-limit config from env with SECURITY.md §3 defaults. */
export function loginRateLimitConfig() {
  const env = getEnv();
  return {
    perKeyMax: env.RATE_LIMIT_LOGIN_MAX ?? RATE_LIMIT_DEFAULTS.loginMax,
    globalMax: env.RATE_LIMIT_LOGIN_GLOBAL_MAX ?? RATE_LIMIT_DEFAULTS.loginGlobalMax,
    windowMs: (env.RATE_LIMIT_LOGIN_WINDOW_MINUTES ?? RATE_LIMIT_DEFAULTS.loginWindowMinutes) * 60_000,
  };
}