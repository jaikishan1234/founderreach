// Unit tests for session signing/verification and password check.
// These are pure-logic tests — no database or network required.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  signSession,
  verifySession,
  verifyPassword,
  SESSION_TTL_MS,
} from "@/server/auth/session";

// We control env by setting process.env before each test.
const ENV_BASE = {
  DATABASE_URL: "postgresql://fake:fake@localhost:5432/fake",
  APP_PASSWORD: "correct-horse-battery-staple",
  SESSION_SECRET: "a".repeat(48), // 48 chars ≥ 32 minimum
};

beforeEach(() => {
  Object.assign(process.env, ENV_BASE);
});

afterEach(() => {
  // Clean up only the keys we set (leave other env vars intact).
  for (const k of Object.keys(ENV_BASE)) delete process.env[k];
  // Reset the cached env so next call re-reads.
  vi.resetModules();
});

describe("signSession / verifySession", () => {
  it("round-trips a freshly signed session", () => {
    const token = signSession();
    const result = verifySession(token);
    expect(result).not.toBeNull();
    expect(result!.issuedAt).toBeTypeOf("number");
    // issuedAt should be roughly now
    expect(Math.abs(result!.issuedAt - Date.now())).toBeLessThan(1000);
  });

  it("rejects a tampered payload", () => {
    const token = signSession();
    const dot = token.lastIndexOf(".");
    // Flip one character in the payload part
    const tampered = token.slice(0, dot) + "x" + token.slice(dot + 1);
    expect(verifySession(tampered)).toBeNull();
  });

  it("rejects an expired session (24 h)", () => {
    const past = Date.now() - SESSION_TTL_MS - 1000;
    const token = signSession(past);
    expect(verifySession(token)).toBeNull();
  });

  it("rejects undefined or empty tokens", () => {
    expect(verifySession(undefined)).toBeNull();
    expect(verifySession("")).toBeNull();
  });
});

describe("verifyPassword", () => {
  it("returns true for the correct password (constant-time comparison)", () => {
    expect(verifyPassword("correct-horse-battery-staple")).toBe(true);
  });

  it("returns false for the wrong password", () => {
    expect(verifyPassword("wrong")).toBe(false);
  });
});