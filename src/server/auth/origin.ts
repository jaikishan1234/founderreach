// CSRF/origin protection (docs/SECURITY.md §2): every non-GET request must
// carry an Origin (or Referer) matching the configured APP_URL. The session
// cookie's SameSite=Lax attribute complements this check.
import { getEnv } from "@/lib/env";

function originOf(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

/**
 * True when the request origin matches the configured APP_URL.
 * - If APP_URL is not configured (local development without it), any same-origin
 *   request passes: we then compare against the request's own Host/URL origin.
 * - Cross-origin requests (Origin present but mismatched) are rejected.
 */
export function isSameOrigin(request: Request): boolean {
  const requestOrigin = originOf(request.url);
  if (!requestOrigin) return false;

  const headerOrigin = request.headers.get("origin");
  const referer = request.headers.get("referer");

  const configured = getEnv().APP_URL;
  const allowed = configured ? originOf(configured) : null;

  if (headerOrigin) return headerOrigin === requestOrigin && (!allowed || headerOrigin === allowed);
  if (referer) {
    const refererOrigin = originOf(referer);
    return refererOrigin === requestOrigin && (!allowed || refererOrigin === allowed);
  }
  // No Origin/Referer at all: browsers always send Origin on cross-site POSTs;
  // same-origin fetch from our own pages always sends it too. Reject to be safe
  // (curl-style requests are not the app's own clients).
  return false;
}