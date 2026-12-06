# FounderReach — Security Specification

Status: **Approved security specification (2026-12-06).** Companion to `docs/ARCHITECTURE.md`, `docs/API_SPEC.md`, `docs/DATABASE_SCHEMA.md` (§16 access model) and `docs/DECISIONS.md` (D-030). No application code exists yet. Enforces D-003/D-023 (protected single-user), R-4, R-C2, R-C3, D-011, D-014.

---

## 1. Authentication and sessions

- **Single shared application password** from environment (`APP_PASSWORD`). No public registration, no auth tables (D-003, D-023; schema §2/§16).
- **Session cookie:** cryptographically signed (HMAC with a dedicated high-entropy `SESSION_SECRET`, separate from `APP_PASSWORD`), containing an issued-at timestamp; **24-hour expiry**; `HttpOnly`, `SameSite=Lax`, `Secure` in production (Vercel HTTPS). No session rows in the database.
- **Credential comparison is constant-time** (timing-safe compare of submitted password vs `APP_PASSWORD`); the login failure message is identical regardless of cause (no password-existence hint).
- **Server-side session validation** on every protected page (middleware + per-route checks) and every protected API endpoint (API_SPEC §1.2); never trust the client.
- **Logout** destroys the session cookie. Sessions are not rotated per request; re-login issues a new cookie.
- Credentials and secrets are **never** sent to the browser, included in responses, or exposed via `NEXT_PUBLIC_` variables (none are used).

## 2. Request security

- **Origin validation:** sensitive mutations (all non-GET routes) verify the `Origin`/`Referer` header against the configured `APP_URL`; mismatches are rejected (403). SameSite cookie + origin check together form the CSRF defence for this same-origin single-user app.
- **Input validation:** every external input (bodies, query params, multipart, headers) passes Zod validation before services (API_SPEC §1.4, §3).
- **Request size limits:** Next.js body-size limits per route; resume upload capped at 5 MB (413 above); other JSON bodies bounded by Zod string/length limits.
- **Parameterised queries only** via Drizzle (project security rule); no string-built SQL anywhere, including seed scripts.
- **No information leakage:** Route Handlers return sanitised error envelopes (API_SPEC §1.1); stack traces and internal errors are logged server-side only; 500 responses carry a generic message.
- **Private data protection:** every profile/outreach endpoint requires a valid session; curated data is non-private but list endpoints stay session-gated. Private responses set `Cache-Control: no-store` so shared/proxy caches never store user data.

## 3. Rate limiting (database-backed)

Rate limits must work **across serverless instances**, so they are stored in the database, not in process memory.

- **Approved implementation (D-031):** a single infrastructure table `rate_limits` (`docs/DATABASE_SCHEMA.md` §4.6) with columns `key` (`VARCHAR(191)` PK), `request_count` (`INTEGER NOT NULL`, `CHECK ≥ 0`), `window_start` and `expires_at` (`TIMESTAMPTZ NOT NULL`), plus an index on `expires_at` for cleanup. It stores **no user data**, is **not** a business table, and does not modify the five approved business tables. It is the only database-schema amendment; no Redis, background worker or external rate-limiting service is used.
- **Keys are operation-specific** (e.g. `extract:<id>`, `generate:<id>`, `send:<id>`, `login:<hashed-id>`, `login:global`), derived server-side. For unauthenticated login attempts the identifier is a **privacy-conscious hash of trusted request metadata** (direct peer + server-side pepper) — client-supplied forwarding headers are not trusted and raw IPs are never stored. A **global login limit** caps total failed attempts against distributed abuse.
- Counters use **atomic fixed-window upserts** (single statement, race-free across instances); expired windows reset on the next request; expired rows are cleaned up **opportunistically** via the `expires_at` index. Exceeding a limit returns **429** with a `Retry-After` header (API_SPEC §1).

| Operation | Suggested default limit | Rationale |
|-----------|------------------------|-----------|
| Login attempts | 10 failed / 15 min per hashed key + a global cap | Brute-force protection; generous for one user; global cap reduces distributed abuse |
| Resume extraction | 10 / hour | Groq free-tier friendliness; upload retries are rare |
| AI email generation | 30 / hour | Groq free-tier rate limits unverified (D-107); covers a drafting session |
| Test email sending | 10 / hour | Gmail SMTP volume behaviour unverified (D-107); idempotent retries within a reservation must not count twice |

Limits and window lengths are **configurable via environment variables**; exceeding returns 429 with a cooldown message and `Retry-After` (PRODUCT_SPEC §4.1). The fixed-window implementation detail is now approved (D-031); the behaviour contract (cross-instance, per-key, time-bounded) is unchanged.

## 4. Resume security and privacy

- **Max upload 5 MB; PDF only.** Validate the file signature (PDF magic bytes `%PDF`), the declared and detected MIME type, and parse success — never the filename alone.
- Unsupported, malformed, encrypted or oversized files are rejected safely with 415/422/413 and a clear user message; the upload path falls back to manual entry (F1-AC3).
- **Extraction limits:** unpdf runs with bounded page/character input (truncate with notice beyond a generous text cap); Groq calls carry a request timeout; failures degrade to manual entry, never hang the request.
- **No OCR** for MVP (D-021): scanned PDFs are out of scope.
- **No permanent storage** of uploaded PDFs (in-memory processing; only confirmed facts persist — schema §4.1, §12). No resume content is ever logged.
- **Disclosure:** the UI states that uploaded resume text is processed by Groq as a third-party processor (schema §12).
- Manual entry remains a full first-class path at all times.

## 5. AI security

- Resume text, founder data and any external content are **untrusted input**: they are passed in the user message, strictly separated from system instructions (D-019 flow), with prompt-injection precautions (explicit instruction that content is data, not commands; output parsed as JSON only).
- **AI outputs are Zod-validated** (extraction shape, email subject/body lengths); invalid output → template fallback, never persisted blindly.
- **Bounded input/output:** resume text truncated to the extraction cap; generated subject ≤ 255 chars, body bounded; requests carry timeouts.
- **No credentials or unnecessary private data** reach the model: only the facts needed for extraction/generation (schema §12 third-party-processor rule); API key lives server-side only.
- **AI has no actions:** it cannot send email, edit state or call tools. Sends are always the explicit reviewed user action (D-010).
- **Anti-fabrication:** generation prompts constrain claims to provided facts; the personalisation-context panel (PRODUCT_SPEC §4.6) lets the user verify grounding; manual review precedes every send.

## 6. Email security

- **Server-side allow-list:** the resolved actual recipient is checked against `TEST_EMAIL_ALLOWLIST` before any SMTP call; anything outside is rejected and recorded as `send_failed` with a sanitised error (schema §10.7). The recipient is never client-supplied.
- **Never send to real founders** (R-C2): founder emails on drafts are metadata only; the send path structurally cannot target them.
- **Header-injection defence:** validate/strip CR/LF and control characters in subject/body/recipient strings before constructing the message; use Nodemailer's structured envelope.
- **Secure transport:** SMTPS on port 465 (explicit TLS) to `smtp.gmail.com`; app password from env only.
- **Review gate:** sends require `status='reviewed'` server-side (schema §10.5) — UI disabling alone is insufficient.
- **Reservation-first idempotency** per schema §11 / API_SPEC §2.5: unique `idempotency_key` reserved in a committed transaction before SMTP; immutable snapshots sent; at most one terminal outcome; duplicates return existing state; **no automatic retries of `send_unknown`**.
- **Sanitised SMTP errors:** store `error_code` + short message without credentials, auth details or provider internals.
- **Honest status:** `send_accepted` = "provider accepted" (never "delivered", D-016); `send_simulated` is labelled and never counted as genuine (R-3).

## 7. Secrets and environment variables

```
DATABASE_URL=                 # Neon pooled connection (required always)
DATABASE_URL_UNPOOLED=        # Neon direct connection (required: migrations/seed)
APP_PASSWORD=                 # application access password (required always)
SESSION_SECRET=               # high-entropy session signing secret (required always)
APP_URL=                      # origin for CSRF/redirect checks (required in production)
GROQ_API_KEY=                 # Groq API key (required for AI features)
GROQ_MODEL=                   # Groq model id (unverified — D-107)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=                    # Gmail address for the app password (required for real sends)
SMTP_PASS=                    # Gmail app password (required for real sends)
SMTP_FROM=                    # From address (defaults to SMTP_USER in practice)
TEST_EMAIL_ALLOWLIST=         # comma-separated allowed test recipients (required for sends)
```

**Feature requirements:** login/session → `APP_PASSWORD`, `SESSION_SECRET`; profile/discovery/outreach → `DATABASE_URL`; migrations/seed → `DATABASE_URL_UNPOOLED`; extraction/generation → `GROQ_API_KEY`, `GROQ_MODEL`; send → `SMTP_*`, `TEST_EMAIL_ALLOWLIST`.

**Graceful degradation:** missing Groq config → template fallback for generation, manual entry remains for onboarding, extraction endpoint returns 503 with the manual-entry message. Missing SMTP config or empty allow-list → send rejects before reservation (503-class, no SMTP attempt). The app never crashes on absent integrations; UI states availability honestly.

**Handling rules:** never commit real secrets (D-014, R-C3); no `NEXT_PUBLIC_` for anything private; all variables validated server-side at startup with a clear error listing missing **names** (never values); local development uses `.env` (git-ignored) with `.env.example` committed; Vercel stores secrets in project environment settings (encrypted at rest, never in the repo).

## 8. Privacy and operational security

- Collect only necessary profile information (schema §4.1 columns; nothing extra).
- **Profile deletion** is explicit and cascades per approved relationships: profile → drafts → events (schema §9, R-1/R-9 privacy exception).
- **Append-only events** during normal operations (R-9); deletion only through the approved privacy cascade.
- **Logging hygiene:** never log credentials, session values, resume text, email bodies or sensitive personal data; sanitised error codes only.
- **Dependency auditing:** `npm audit` before submission and after notable installs; keep the tree minimal (approved stack only). Vercel's automatic scanning is a bonus, not the plan.
- **Source respect:** curated data only from legitimate public sources with terms checked and recorded (D-005, R-C1); no scraping.
- **Residual risks / MVP limitations (documented, accepted):** single shared password (no per-user credentials, no rotation UI); session cookies are stateless (no server-side revocation before expiry); reservation-first idempotency prevents duplicate processing but cannot guarantee exactly-once delivery across DB/SMTP boundaries (schema §11); Groq/Gmail SMTP/Vercel behaviours unverified (D-107); no OCR; free-tier availability may change.

## 9. Threats and mitigations

| Threat | Mitigation |
|--------|------------|
| Password brute force | Constant-time compare, login rate limiting (429), generic errors |
| CSRF on mutations | SameSite cookie + server-side origin validation |
| SQL injection | Drizzle parameterised queries only |
| Malicious/oversized resume upload | 5 MB cap, signature+MIME+parse validation, in-memory only |
| Prompt injection via resume/founder text | System/user separation, data-not-commands instruction, Zod-validated outputs, no AI actions |
| Accidental real-email send | Server-side allow-list, reviewed-draft gate, reservation-first flow |
| Duplicate sends | Unique idempotency_key reservation committed before SMTP; no auto-retry of unknown outcomes |
| Secret leakage | Env-only secrets, no `NEXT_PUBLIC_` private vars, sanitised errors/logs, no secrets in Git |
| Cached private data | `Cache-Control: no-store` on private responses; session-gated routes |
| Data fabricated by AI | Grounding rules + personalisation-context review + mandatory human review before send |

## 10. Pre-deployment security checklist

- [ ] No secrets in the repo; `.env` git-ignored; `.env.example` contains names only.
- [ ] `APP_PASSWORD` and `SESSION_SECRET` set to strong, distinct values; `SESSION_SECRET` high-entropy.
- [ ] `TEST_EMAIL_ALLOWLIST` populated; sending to any other address verified impossible.
- [ ] Session cookie flags verified in production (`HttpOnly`, `Secure`, `SameSite`, 24 h expiry); logout clears it.
- [ ] Login, extract, generate and send rate limits active and cross-instance.
- [ ] Origin validation active for all mutations; 403 path tested.
- [ ] `npm audit` run; no unresolved high/critical issues.
- [ ] Error responses verified leak-free (no stack traces, no credentials) on 422/409/500 paths.
- [ ] Resume upload verified: >5 MB, non-PDF, malformed and signature-spoofing files all rejected.
- [ ] Private responses verified `no-store`; unauthenticated API access verified blocked.
- [ ] Send flow verified end-to-end with idempotency: duplicate key does not resend; `send_unknown` not auto-retried.
- [ ] D-107 verifications (Groq, Gmail SMTP, Vercel) recorded before relying on the integrations.

## 11. Change log

| Date | Change |
|------|--------|
| 2026-12-06 | Initial approved security specification (D-030): auth/session, request security, database-backed rate limiting (rate-limit table flagged for approval), resume/AI/email security, secrets, privacy, threat table, deployment checklist. Five-table schema unchanged. |
| 2026-12-06 | §3 updated for the approved `rate_limits` infrastructure table (D-031, `docs/DATABASE_SCHEMA.md` §4.6): fixed-window atomic counters, hashed login keys from trusted metadata (no raw IPs, no untrusted forwarding headers), global login cap, 429 + `Retry-After`, opportunistic cleanup. Five business tables remain unchanged; D-107 still open. |