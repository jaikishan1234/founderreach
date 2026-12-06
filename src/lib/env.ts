// Centralised, server-only environment validation (docs/SECURITY.md §7).
// Required/optional per the approved specification; Groq/SMTP credentials are
// optional here so unrelated functionality never demands them (they become
// required inside their own features: AI → GROQ_*, send → SMTP_*).
// Errors list missing variable NAMES only — never values.
import { z } from "zod";

// Minimal Node env shape — avoids depending on `@types/node` ambient globals
// (keeps this file usable from any Next.js runtime: node, edge/proxy).
type NodeEnv = Record<string, string | undefined>;

// Treat empty strings as "not set" so .env files with blank placeholders work.
const emptyToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v;

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  // Neon pooled connection (required always)
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  // Neon direct connection (required for migrations; falls back to DATABASE_URL)
  DATABASE_URL_UNPOOLED: z.string().min(1).optional(),
  // Session/auth (required always per SECURITY.md §7; validated at runtime by
  // the auth modules with a clear setup message so the app still boots for
  // database-only tooling and tests)
  APP_PASSWORD: z.string().min(1).optional(),
  SESSION_SECRET: z.string().min(32).optional(),
  // Origin for CSRF/redirect checks (required in production)
  APP_URL: z.url().optional(),
  // AI features (optional here — graceful degradation per SECURITY.md §7)
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().optional(),
  // Email sending (optional here — send rejects before SMTP when missing)
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),
  TEST_EMAIL_ALLOWLIST: z.string().optional(),
  // Rate limits (optional; SECURITY.md §3 defaults)
  RATE_LIMIT_LOGIN_MAX: z.coerce.number().int().positive().optional(),
  RATE_LIMIT_LOGIN_WINDOW_MINUTES: z.coerce.number().int().positive().optional(),
  RATE_LIMIT_LOGIN_GLOBAL_MAX: z.coerce.number().int().positive().optional(),
});

export type Env = z.infer<typeof envSchema>;

export const RATE_LIMIT_DEFAULTS = {
  loginMax: 10,
  loginWindowMinutes: 15,
  loginGlobalMax: 30,
} as const;

/** Format env validation failures as missing/invalid NAMES only (never values). */
function formatIssues(error: z.ZodError): string {
  return error.issues
    .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
    .join("; ");
}

let cached: Env | null = null;

/**
 * Parse and cache the server environment from an explicit source (defaults to
 * process.env). Throws with a message that lists missing variable names only —
 * never their values.
 */
export function parseEnv(source: NodeEnv = process.env as NodeEnv): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(
      `Invalid environment configuration — ${formatIssues(result.error)}. ` +
        "Copy .env.example to .env.local and fill in the listed variables (never commit values).",
    );
  }
  return result.data;
}

/**
 * Parse the server environment (cached). Empty-string values are treated as
 * unset so .env files with blank placeholders behave like missing variables.
 */
export function getEnv(): Env {
  if (cached) return cached;
  const source: NodeEnv = {};
  for (const [k, v] of Object.entries(process.env)) {
    source[k] = emptyToUndefined(v) as string | undefined;
  }
  cached = parseEnv(source);
  return cached;
}

/** Test/CLI-only helper to reset the cached env. */
export function resetEnvCache(): void {
  cached = null;
}