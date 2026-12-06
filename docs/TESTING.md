# FounderReach — Testing Strategy

Status: **Planning complete — no tests written yet.** Light-weight unit and integration tests for critical business logic; a manual end-to-end checklist for the full journey; external-service checks kept separate and explicit.

**Hard rule: never send test emails to real founders (R-C2, D-011).** All send tests target the allow-listed test recipient(s) only, or are automated with the SMTP layer mocked.

## Test categories

| Type | Purpose | Runner |
|------|---------|--------|
| **A — Automated unit** | Pure logic: matching, validation, formulas | Project test framework (chosen at Phase 1, per project rule "use the existing framework") |
| **B — Automated integration** | DB constraints, migrations, repositories, API handlers against a test database | Same framework; file-based test DB |
| **C — Manual checklist** | UI behaviour, journeys, visual states | Human run against local app |
| **D — External-service verification** | Groq, Gmail SMTP, Neon, Vercel real behaviour (D-107) | One-off, recorded in DECISIONS.md — not part of CI |

Automated tests use mocks/stubs for all external services (Groq, SMTP) — **no network, no real services, deterministic** (project testing rule). SQLite in-memory is not used; tests use a temporary Postgres/Neon test database (or the documented local equivalent).

---

## A — Automated unit & integration tests

### 1. Environment and database connectivity
- Env validation fails fast with a clear error on each missing/invalid variable (D-107 Phase 1).
- DB connection module connects, runs a trivial query, and fails gracefully on bad credentials.

### 2. Database constraints and migrations
- Migrations apply cleanly to an empty database; re-applying is a no-op.
- Enum values, FK rules (RESTRICT/CASCADE per D-025 R-1), unique indexes (`idempotency_key`, profile email), CHECK constraints and `VARCHAR(254)` email columns enforced — each violation raises the expected DB error.
- Append-only events: normal operations never update/delete `outreach_events` (R-9).

### 3. Seed validation and repeatable ingestion
- Seed JSON files pass Zod validation; malformed records are rejected with useful messages.
- Ingestion is idempotent: running twice produces no duplicates and no state change.
- Slug-based stable identifiers; duplicate detection (slug collision) handled.
- Every record has ≥1 valid source reference (R-10); missing fields stay empty.

### 4. Authentication, session expiry and protected routes
- Login with correct env password succeeds; wrong password fails with 401.
- Session cookie: HttpOnly, signed, expiring (24 h); expired session rejected; logout clears cookie.
- Protected pages/APIs return 401/redirect when unauthenticated; constant-time password comparison (code review check).

### 5. Rate limiting and concurrent requests
- Login rate limit: N+1th request in the window returns 429 with `Retry-After`; window resets after expiry.
- Concurrent same-window requests: atomic counter upsert — final count correct under parallelism (D-031).
- Expired `rate_limits` rows cleaned up opportunistically; no user data stored.

### 6. Resume validation and extraction failures
- PDF > 5 MB → 413; non-PDF / bad signature → 415/422.
- Scanned/image-only PDF (unpdf returns no text) → graceful fallback message, no crash.
- Groq mocked: valid JSON → Zod-validated preview; malformed/oversized output → error path, manual fallback available (F1-AC3).
- No PDF bytes or extracted content persisted or logged (assert on logs/DB).

### 7. Profile confirmation
- Extraction preview requires explicit confirmation before the profile becomes matchable (D-007).
- Edited fields persist exactly as confirmed (no silent AI overrides).
- Manual profile path works without any AI call.

### 8. Deterministic matching formulas and edge cases
- Each weight component computed exactly per D-033 (30/25/20/10/10/5); total 100.
- Normalised token comparison: word-boundary matches, no substring false positives; alias handling conservative.
- Missing data → component scores 0, **no weight redistribution**.
- Deterministic tie-breaking; duplicate evidence de-duplicated.
- Same inputs → identical scores and ordering (run twice, compare); worked examples from AI_STRATEGY.md pass.

### 9. AI output validation and template fallback
- Groq mocked: well-formed output → Zod-validated draft; garbage/oversized/empty → template fallback used, `email_drafts.ai_model`/method recorded honestly.
- AI-disabled path (env var off) produces template drafts with valid structure.
- Grounding: generated text cites only facts present in profile + founder record (no fabrication — assert against fixture data).

### 10. Draft editing and review reset
- Saving edited content on a reviewed draft atomically resets status to `draft`, clears `reviewed_at`, records `draft_edited` (R-8).
- Review action applies to saved content; only reviewed drafts pass the send gate (403 otherwise).

### 11. Test recipient allow-list enforcement
- Server rejects any recipient not in the configured allow-list with 403 — including attempts via API body manipulation (client-supplied recipient ignored/overridden).
- Allow-list read from env only; no UI path to bypass (code review assertion).

### 12. Concurrent duplicate-send protection
- Reservation-first flow (D-025 R-2): two concurrent sends for one logical request → only one `send_requested` reservation succeeds; the loser gets 409.
- Unique `idempotency_key`; outcome events reference `request_event_id`; partial unique index blocks a second terminal outcome per request.
- Client retry with the same key does not create a second reservation.

### 13. SMTP failures and uncertain outcomes
- SMTP layer mocked. Accepted → `send_accepted`/success recorded; rejected → `failed` recorded honestly; timeout/ambiguous → `uncertain`, left pending, **never auto-resent**.
- Header-injection defence: crafted recipient/subject strings rejected or sanitised.

### 14. Simulated-send separation
- `send_simulated` events never invoke SMTP, never produce `send_accepted`, never counted as genuine sends (R-3); status/badge text explicitly labelled.

### 15. Outreach event integrity
- Events append-only through normal operations; event types limited to approved vocabulary; manual events limited to approved manual types (API_SPEC).
- Outcome events must reference a `send_requested` event of the same draft.

### 16. API validation and error responses
- Every endpoint: invalid input → expected 4xx with the documented envelope (400/413/415/422); missing auth → 401; wrong state → 403/409; not found → 404; oversized/invalid payloads rejected by Zod before touching the DB.
- Server-derived identity only: client-supplied profile ownership, review status or scores ignored.
- Errors sanitised — no stack traces or secrets in responses; `no-store` on private data responses.

---

## C — Manual end-to-end checklist (run after Phase 8 / before Phase 9 deploy)

1. Login with env password; expired/wrong-credential behaviour observed.
2. Create profile manually → confirm → visible in matching context.
3. Upload a text PDF resume → extraction preview → edit → confirm; then upload a scanned PDF → fallback message.
4. Discovery: ranked list loads; reasons shown; filters/search/pagination behave; zero-match empty state.
5. Open a founder profile: fields + source references; missing fields shown as missing.
6. Generate email (AI on) → review → edit → verify review reset → re-review.
7. Generate with AI disabled → template fallback draft.
8. Restricted test send to own allow-listed address → status `sent` visible in outreach; attempt a send with a founder address in the payload → 403 observed in devtools.
9. Simulated send → labelled distinctly everywhere.
10. Outreach history: events, manual activity entries, archive action.
11. Responsive check: all routes at desktop and mobile widths; keyboard-only navigation; loading/empty/error states on each async screen; contrast and focus states.

## D — External-service verification (D-107, one-off)

- **Groq:** exact model ID available, free-tier rate limits, extraction + generation quality on real samples; record `GROQ_MODEL` used.
- **Gmail SMTP:** app-password eligibility, SMTPS 465 from the runtime, one real send to ourselves only.
- **Neon:** connection from local and from Vercel; migration behaviour.
- **Vercel:** build succeeds, function duration for resume extraction acceptable, env-var handling, SMTP egress.
- Node.js version compatibility with the chosen Next.js version.
- All findings recorded in DECISIONS.md; nothing marked verified until actually performed.

---

## Coverage rule

Critical business logic (matching §8, idempotency §12, review reset §10, allow-list §11, event integrity §15, validation §16) must have automated tests before the corresponding phase's Definition of done. UI/visual items stay manual (C). External services stay manual (D) — automated suites always mock them.
