// POST /api/auth/login (docs/API_SPEC.md §2.1).
// Thin route: origin check → rate-limit → constant-time password check →
// signed 24 h session cookie. Failures share one generic message.
import { z } from "zod";
import { apiError, apiOk } from "@/server/api-envelope";
import { isSameOrigin } from "@/server/auth/origin";
import {
  AUTH_SETUP_MESSAGE,
  SESSION_MAX_AGE_S,
  isAuthConfigured,
  signSession,
  verifyPassword,
} from "@/server/auth/session";
import { sessionCookieOptions, SESSION_COOKIE } from "@/server/auth/cookie";
import {
  cleanupExpiredRateLimits,
  consumeRateLimit,
  loginRateLimitConfig,
} from "@/server/auth/rate-limit";
import { rateLimitKeyHash, requestPeer } from "@/server/auth/client-key";

export const runtime = "nodejs";

const loginSchema = z.object({
  password: z.string().min(1, "Password is required").max(200),
});

const GENERIC_FAILURE = "Incorrect password. Please try again.";

export async function POST(request: Request) {
  try {
    // CSRF/origin defence (SECURITY.md §2): login is excluded from the session
    // requirement but not from origin checks.
    if (!isSameOrigin(request)) {
      return apiError(403, "FORBIDDEN", "Cross-origin request rejected.");
    }

    if (!isAuthConfigured()) {
      // Secure local setup instructions — never prints secret values.
      return apiError(503, "UPSTREAM_ERROR", AUTH_SETUP_MESSAGE);
    }

    // Rate limiting (SECURITY.md §3): per hashed peer key + global cap.
    const cfg = loginRateLimitConfig();
    const peerKey = `login:${rateLimitKeyHash(requestPeer(request))}`;
    const now = new Date();

    const peerResult = await consumeRateLimit(peerKey, cfg.perKeyMax, cfg.windowMs, now);
    if (!peerResult.allowed) {
      return apiError(
        429,
        "RATE_LIMITED",
        "Too many sign-in attempts. Please wait before trying again.",
        undefined,
        { "Retry-After": String(peerResult.retryAfterSeconds) },
      );
    }
    const globalResult = await consumeRateLimit(
      "login:global",
      cfg.globalMax,
      cfg.windowMs,
      now,
    );
    if (!globalResult.allowed) {
      return apiError(
        429,
        "RATE_LIMITED",
        "Too many sign-in attempts. Please wait before trying again.",
        undefined,
        { "Retry-After": String(globalResult.retryAfterSeconds) },
      );
    }
    // Opportunistic cleanup of expired rows (best-effort, SECURITY.md §3).
    void cleanupExpiredRateLimits(now);

    // Validate body (Zod at the boundary, API_SPEC §1.4).
    let json: unknown;
    try {
      json = await request.json();
    } catch {
      return apiError(400, "VALIDATION_ERROR", "Malformed request body.");
    }
    const parsed = loginSchema.safeParse(json);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "password";
        fields[key] ??= issue.message;
      }
      return apiError(422, "VALIDATION_ERROR", "Invalid sign-in request.", fields);
    }

    // Constant-time password comparison; generic message either way.
    if (!verifyPassword(parsed.data.password)) {
      return apiError(401, "UNAUTHENTICATED", GENERIC_FAILURE);
    }

    const response = apiOk({ ok: true });
    response.headers.append(
      "Set-Cookie",
      `${SESSION_COOKIE}=${signSession()}; ${sessionCookieOptions(SESSION_MAX_AGE_S)}`,
    );
    return response;
  } catch {
    // Sanitised 500 (SECURITY.md §2): no internals leak.
    return apiError(500, "INTERNAL_ERROR", "Something went wrong. Please try again.");
  }
}