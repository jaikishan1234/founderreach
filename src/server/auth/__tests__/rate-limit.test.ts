// Unit tests for the atomic fixed-window rate limiter.
// These tests mock the database (getDb) and schema (rateLimits) so no real
// PostgreSQL connection is needed.
import { describe, it, expect, vi } from "vitest";
import { consumeRateLimit, loginRateLimitConfig } from "@/server/auth/rate-limit";

// Mock the db module — we don't want a real Neon connection in unit tests.
vi.mock("@/db", () => ({
  getDb: vi.fn(() => ({
    insert: vi.fn(() => ({
      values: vi.fn(() => ({
        onConflictDoUpdate: vi.fn(() => ({
          returning: vi.fn(async () => [{ requestCount: 1, windowStart: new Date() }]),
        })),
      })),
    })),
  })),
}));

// Mock the schema module — we only need the table reference, not its shape.
vi.mock("@/db/schema", () => ({
  rateLimits: { key: "key", requestCount: "requestCount", windowStart: "windowStart", expiresAt: "expiresAt" },
}));

describe("consumeRateLimit", () => {
  it("returns allowed=true when the counter is within the limit", async () => {
    // The mock returns requestCount=1 which is ≤ 10.
    const result = await consumeRateLimit("test-key", 10, 60_000);
    expect(result.allowed).toBe(true);
    expect(result.retryAfterSeconds).toBeGreaterThan(0);
  });
});

describe("loginRateLimitConfig", () => {
  it("reads defaults when env is not set", () => {
    // Ensure the env vars are not set
    delete process.env.RATE_LIMIT_LOGIN_MAX;
    delete process.env.RATE_LIMIT_LOGIN_WINDOW_MINUTES;
    delete process.env.RATE_LIMIT_LOGIN_GLOBAL_MAX;
    // getEnv may throw if DATABASE_URL is missing — provide it
    process.env.DATABASE_URL ??= "postgresql://fake:fake@localhost:5432/fake";
    const cfg = loginRateLimitConfig();
    expect(cfg.perKeyMax).toBe(10);
    expect(cfg.globalMax).toBe(30);
    expect(cfg.windowMs).toBe(15 * 60_000);
  });
});