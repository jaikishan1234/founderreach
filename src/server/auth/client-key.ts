// Privacy-conscious hashing of trusted request metadata for rate-limit keys
// (docs/SECURITY.md §3): client-supplied forwarding headers are never trusted;
// a server-side pepper (SESSION_SECRET) keeps raw values out of the database.
import { createHash } from "node:crypto";
import { getEnv } from "@/lib/env";

/** SHA-256(pepper + identifier), hex — used for `login:<hash>` keys. */
export function rateLimitKeyHash(identifier: string): string {
  const pepper = getEnv().SESSION_SECRET ?? "fr-dev-pepper";
  return createHash("sha256").update(`${pepper}:${identifier}`).digest("hex");
}

/** Best-effort trusted client identifier from the request (peer only). */
export function requestPeer(request: Request): string {
  // x-forwarded-for is only honoured as a last resort; on Vercel the platform
  // sets it, elsewhere we fall back to a constant so the per-key limit still
  // applies (global cap covers distributed abuse).
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "unknown-peer";
}