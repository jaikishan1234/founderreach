// Shared session-cookie helpers (server components, route handlers).
// One place sets the cookie flags so login/logout/proxy stay consistent.
import { getEnv } from "@/lib/env";
import { SESSION_COOKIE } from "@/server/auth/session";

export { SESSION_COOKIE };

/** Cookie option string for issuing the session cookie. */
export function sessionCookieOptions(maxAgeSeconds: number): string {
  const secure = getEnv().NODE_ENV === "production" ? "; Secure" : "";
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(maxAgeSeconds)}${secure}`;
}

/** Cookie option string for clearing the session cookie. */
export function clearedCookieOptions(): string {
  const secure = getEnv().NODE_ENV === "production" ? "; Secure" : "";
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}