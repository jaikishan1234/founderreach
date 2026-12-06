// Shared session verification built on node:crypto (single implementation).
// Route handlers use this; the proxy (src/proxy.ts) has its own Web Crypto
// copy because it runs in the Edge-compatible runtime without node:crypto.
import { createHmac, timingSafeEqual } from "node:crypto";
import { getEnv } from "@/lib/env";

export const SESSION_COOKIE = "fr_session";
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const SESSION_MAX_AGE_S = SESSION_TTL_MS / 1000;

/** Local setup message when auth env is missing — names only, never values. */
export const AUTH_SETUP_MESSAGE =
  "Authentication is not configured. Set APP_PASSWORD and SESSION_SECRET in .env.local " +
  "(copy from .env.example; SESSION_SECRET must be at least 32 characters — generate one " +
  "with: node -e \"console.log(require('node:crypto').randomBytes(48).toString('base64url'))\" " +
  "— and paste it into the file. Never commit real values.";

function constantTimeEquals(a: string, b: string): boolean {
  // Hash both inputs to fixed length first so timing does not leak length.
  const ha = createHmac("sha256", "fr-compare").update(a).digest();
  const hb = createHmac("sha256", "fr-compare").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** True when the submitted password matches APP_PASSWORD (constant-time). */
export function verifyPassword(submitted: string): boolean {
  const { APP_PASSWORD } = getEnv();
  if (!APP_PASSWORD) return false;
  return constantTimeEquals(submitted, APP_PASSWORD);
}

/** True when the auth env needed for sessions is present. */
export function isAuthConfigured(): boolean {
  try {
    const { APP_PASSWORD, SESSION_SECRET } = getEnv();
    return Boolean(APP_PASSWORD && SESSION_SECRET);
  } catch {
    return false;
  }
}

function secret(): string {
  const { SESSION_SECRET } = getEnv();
  if (!SESSION_SECRET) {
    throw new Error(AUTH_SETUP_MESSAGE);
  }
  return SESSION_SECRET;
}

/**
 * Session payload: `issued-at timestamp`. Value = base64url(payload).signature.
 */
export function signSession(issuedAtMs: number = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ iat: issuedAtMs }), "utf8").toString("base64url");
  const sig = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

/** Verify signature + 24 h expiry. Returns issued-at ms or null. */
export function verifySession(token: string | undefined): { issuedAt: number } | null {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0 || dot === token.length - 1) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  let expected: string;
  try {
    expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  } catch {
    return null; // auth not configured
  }
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  let issuedAt: number;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      iat?: unknown;
    };
    if (typeof parsed.iat !== "number") return null;
    issuedAt = parsed.iat;
  } catch {
    return null;
  }
  if (!Number.isFinite(issuedAt)) return null;
  if (Date.now() - issuedAt > SESSION_TTL_MS) return null; // expired (24 h)
  return { issuedAt };
}