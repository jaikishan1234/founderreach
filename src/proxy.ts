// Next.js 16 proxy (middleware renamed to proxy.ts — see
// node_modules/next/dist/docs/app/api-reference/file-conventions/proxy.md).
// Session + origin checks per docs/SECURITY.md §1–2.
// NOTE: the proxy runs on the Edge-compatible runtime; it validates the
// session cookie's HMAC signature and expiry with the Web Crypto API
// (no node:crypto). Route handlers re-verify with node:crypto guards.
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, SESSION_TTL_MS } from "@/server/auth/session";

const PROTECTED_PAGE_PREFIXES = ["/dashboard", "/onboarding", "/profile", "/discover", "/founders", "/outreach"];

async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const secret = process.env.SESSION_SECRET;
  if (!secret) return false;
  const dot = token.lastIndexOf(".");
  if (dot <= 0 || dot === token.length - 1) return false;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const expectedBuf = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  const expected = btoaUrl(new Uint8Array(expectedBuf));
  if (!timingSafeEqualStrings(sig, expected)) return false;
  try {
    const parsed = JSON.parse(atobFromUrl(payload)) as { iat?: unknown };
    if (typeof parsed.iat !== "number") return false;
    return Date.now() - parsed.iat <= SESSION_TTL_MS;
  } catch {
    return false;
  }
}

function btoaUrl(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function atobFromUrl(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  return atob(b64);
}

function timingSafeEqualStrings(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtectedPage = PROTECTED_PAGE_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  if (isProtectedPage) {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const valid = await verifySessionToken(token);
    if (!valid) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Redirect authenticated users away from /login.
  if (pathname === "/login") {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    if (await verifySessionToken(token)) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/dashboard/:path*", "/onboarding/:path*", "/profile/:path*", "/discover/:path*", "/founders/:path*", "/outreach/:path*"],
};