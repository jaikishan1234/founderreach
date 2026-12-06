# FounderReach — API Specification

Status: **Approved API specification (2026-12-06).** Companion to `docs/ARCHITECTURE.md` (layering), `docs/DATABASE_SCHEMA.md` (data — referenced, not duplicated), `docs/PRODUCT_SPEC.md` (flows) and `docs/SECURITY.md` (auth, rate limits, validation). No application code exists yet.

---

## 1. Conventions

### 1.1 Response envelopes

```jsonc
// Success
{ "data": { ... }, "meta": { ... } }        // meta optional: pagination, counts
// Failure
{ "error": { "code": "VALIDATION_ERROR", "message": "human-readable summary",
             "fields": { "email": "invalid email address" } } }   // fields optional; safe only
```

- `error.code` is a stable machine string (`VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE`, `RATE_LIMITED`, `UPSTREAM_ERROR`, `INTERNAL_ERROR`); never a stack trace.
- Field-level details are safe, non-sensitive hints only (never secrets or internal paths).

### 1.2 Authentication

Every endpoint except `POST /api/auth/login` requires a valid signed session cookie (server-side check; `docs/SECURITY.md` §1). All routes are same-origin; sensitive mutations carry origin/CSRF checks. The active profile is **derived server-side** (the single profile row) — clients never supply profile identity, ownership, review status or match scores; these are always re-read or recomputed from the database.

### 1.3 Status-code usage

| Code | Use |
|------|-----|
| 400 | Malformed request syntax / invalid JSON / bad query parameters |
| 401 | Missing, expired or invalid session |
| 403 | Authenticated but origin/CSRF check failed |
| 404 | Unknown resource id (ids are never distinguished as "exists but hidden" — single-user app, nothing hidden from the owner) |
| 409 | State conflict: send on unreviewed draft, recipient outside the test allow-list, duplicate create while another draft for the same founder is already `draft` (one open draft per founder; new drafts require archiving or sending the existing one), profile email unique-constraint violation on manual creation |
| 413 | Upload exceeds 5 MB |
| 415 | Non-PDF upload / wrong content type |
| 422 | Well-formed request but Zod validation failures (field errors in `error.fields`) |
| 429 | Rate limit exceeded (`Retry-After` header where applicable) |
| 500 | Unhandled server error (sanitised message; logged server-side) |
| 503 | Required integration unavailable (Groq down, SMTP misconfigured) — feature degrades as documented per endpoint |

### 1.4 Validation

All external input (bodies, query params, multipart fields, headers) is validated with Zod before reaching services. Bounded pagination: `limit` defaults to 20, max 50; `page` ≥ 1. Stable ordering: list endpoints order by a deterministic key (documented per endpoint) plus `id` as tiebreaker.

### 1.5 No public CRUD for curated data

`startups` and `founders` are **read-only via API** (discovery/detail endpoints). Creation/updates happen exclusively through validated seed scripts (`docs/ARCHITECTURE.md` §5.9).

## 2. Endpoint contracts

### 2.1 Authentication

| Endpoint | Purpose | Auth | Request | Response | Errors |
|----------|---------|------|---------|----------|--------|
| `POST /api/auth/login` | Verify access password, create session | None | `{ "password": string }` | `{ "data": { "ok": true } }` + `Set-Cookie` (signed, HttpOnly, SameSite, Secure, 24 h expiry) | 400/422 invalid body · 401 wrong password (same generic message either way) · 429 rate limited |
| `POST /api/auth/logout` | Clear session | Session | — | `{ "data": { "ok": true } }` + cleared cookie | 401 |

Side effects: login writes a rate-limit record (failure) and sets the cookie; logout destroys the session cookie only — no database session rows (no auth tables, schema §2).

### 2.2 Profile

| Endpoint | Purpose | Request | Response | Errors / side effects |
|----------|---------|---------|----------|----------------------|
| `GET /api/profile` | Current profile | — | `{ "data": { profile, confirmed: boolean } }` | 404 → `{ "data": { profile: null } }` shape instead when none exists (client uses `confirmed: false`); no error thrown |
| `PUT /api/profile` | Create/update profile (manual path) | Full profile body: `full_name` (required, ≤150), `email` (required, ≤254, normalised, unique), `headline`, `bio`, `location`, `education[]`, `experience[]`, `skills[]`, `interests[]`, `preferred_roles[]`, `preferred_industries[]`, `linkedin_url`, `github_url`, `portfolio_url` (JSONB shapes per schema §8.1, Zod-validated) | `{ "data": profile }` | 422 field errors · 409 email already used by this profile row's unique constraint (self-update allowed) · sets `profile_source='manual'` when created manually; does **not** set `confirmed_at` |
| `DELETE /api/profile` | Explicit privacy deletion | — | `{ "data": { "ok": true } }` | Cascades per schema §9: deletes the profile, its drafts and their events. Client must confirm beforehand (PRODUCT_SPEC §4.8); returns to `/onboarding` |
| `POST /api/profile/extract` | Resume → structured facts | `multipart/form-data`, single file `resume` (PDF, ≤ 5 MB) | `{ "data": { extracted: { education, experience, skills, interests, ... }, source: "ai" } }` — **editable preview, nothing persisted** | 413 > 5 MB · 415 non-PDF or failed signature/MIME check · 422 unreadable PDF · 503 Groq unavailable → client falls back to manual entry · 429 rate limited. Side effects: none persistent (PDF never stored, schema §4.1); writes a rate-limit record |
| `POST /api/profile/confirm` | Confirm (or re-confirm) profile facts | Profile body (same as `PUT`, may equal current values) | `{ "data": { profile, confirmed: true } }` | 422 · transaction: upsert + set `confirmed_at` (set once; not cleared by later edits). Only then does the profile participate in matching (schema §10.4) |

### 2.3 Founder discovery

| Endpoint | Purpose | Request | Response | Errors |
|----------|---------|---------|----------|--------|
| `GET /api/founders` | Ranked, filtered, searchable founder list | Query: `q` (name/startup/keyword, matched against stored fields only), `industry`, `location`, `company_stage`, `page` (≥1), `limit` (≤50) | `{ "data": [ { founder, startup, match_score, match_reasons[] } ], "meta": { page, limit, total } }` — ordered by `match_score DESC, full_name ASC, id ASC` (stable); reasons derived from the same scoring factors, never invented. Unconfirmed/no profile → `{ "data": [], "meta": { "reason": "profile_not_confirmed" } }` (HTTP 200; the screen shows the empty state) | 400 bad params · 401 |
| `GET /api/founders/[id]` | Founder profile + startup + "why you match" | — | `{ "data": { founder, startup, match?: { match_score, match_reasons[] } } }` — `match` omitted when no confirmed profile; missing fields returned as `null`, never fabricated | 404 unknown id |

Scoring is computed dynamically per request (deterministic service; D-008). No scores are stored on `founders` (schema §1).
### 2.4 Dashboard

| Endpoint | Purpose | Request | Response |
|----------|---------|---------|----------|
| `GET /api/dashboard` | Overview counts + recent activity | — | `{ "data": { profile_confirmed, founders_count, drafts_count, send_activity: { accepted, failed, unknown }, recent_events[] } }` — `send_activity` counts honest event types only (accepted ≠ delivered, D-016); no fabricated analytics |

### 2.5 Outreach

| Endpoint | Purpose | Request | Response / behaviour | Errors |
|----------|---------|---------|----------------------|--------|
| `GET /api/outreach` | Drafts list + timeline summaries | Query: `q`, `status` (`draft`/`reviewed`/`archived`; default excludes `archived`), `page`, `limit` | `{ "data": [ { draft, founder, startup, last_event } ], "meta": {...} }` — ordered by `updated_at DESC, id DESC` (stable) | 400 bad params |
| `POST /api/outreach` | Create draft for a founder | `{ "founder_id": uuid, "notes"?: string }` | `{ "data": draft }` — service generates subject/body (AI with template fallback, schema §4.4/ARCHITECTURE §5.5), records `draft_created`. Multiple drafts per founder are allowed by the schema; MVP keeps **one open draft per founder** (new draft requires archiving/sending the existing one) so the tracker stays unambiguous | 404 founder · 409 open draft already exists · 422 · 429 (generation rate limit) · 503 → template fallback used, method recorded |
| `GET /api/outreach/[id]` | Draft + full event history | — | `{ "data": { draft, events[] } }` — events chronological (`created_at ASC`), append-only | 404 |
| `PATCH /api/outreach/[id]` | Edit subject/body | `{ "subject"?: string ≤255, "body"?: string }` | `{ "data": draft }` — **if content actually changed and status was `reviewed`**: one transaction resets `status='draft'`, clears `reviewed_at`, inserts `draft_edited` (R-8). No-op edit does not reset review | 404 · 409 sending state: an archived draft cannot be edited · 422 |
| `POST /api/outreach/[id]/generate` | (Re)generate email content | `{}` (regenerate overwrites current draft content) | `{ "data": draft }` — replaces subject/body, preserves `original_*`, refreshes `personalisation_context` with the live score; **resets review** per R-8 when status was `reviewed`; records `draft_edited`/generation | 404 · 422 · 429 · 503 → template fallback |
| `POST /api/outreach/[id]/review` | Mark reviewed | `{}` | `{ "data": draft }` — applies to the **currently saved** content; transaction: set `status='reviewed'`, `reviewed_at=now()`, insert `draft_reviewed` | 404 · 409 archived draft |
| `POST /api/outreach/[id]/send` | Reservation-first test send | Body: `{ "idempotency_key": uuid }` — **required**; recipient is not client-supplied | `{ "data": { status: "accepted" \| "pending" \| "failed" \| "unknown" \| "simulated", event } }`. Flow (schema §11): validate session + `status='reviewed'` + content → check resolved recipient against server-side `TEST_EMAIL_ALLOWLIST` → transaction inserts `send_requested` reservation (unique key, immutable snapshots) → **commit** → reserving request calls SMTP from snapshots → single terminal outcome linked via `request_event_id`. Duplicate key → returns existing request state, **no second send**. `send_unknown` → never auto-retried. Simulated mode records `send_simulated` (`send_mode='simulated'`), never invokes SMTP, never returns `accepted` (R-3) | 404 · 409 not reviewed / already archived / recipient outside allow-list (also recorded as `send_failed` + sanitised message) · 422 missing/invalid key · 429 rate limited · 503 SMTP not configured · 500 SMTP infrastructure failure → outcome recorded |
| `POST /api/outreach/[id]/events` | Manual event recording | `{ "event_type": "reply_recorded" \| "follow_up_recorded", "notes": string (required, ≤2000) }` | `{ "data": event }` — **only** these manual activity types are accepted; system-generated types (`send_*`, `draft_*`) are rejected (append-only honesty, R-9) | 404 · 422 disallowed type · 409 archived draft |
| `POST /api/outreach/[id]/archive` | Archive (not delete) a draft | `{}` | `{ "data": draft }` — sets `status='archived'`, records `archived` event. Normal operations never delete drafts (schema §9) | 404 · 409 already archived or send in flight (`pending` reservation) |

### 2.6 Representative examples

```jsonc
// POST /api/outreach/[id]/send  — request
{ "idempotency_key": "3f9c1c2e-8b7a-4d10-9e2f-6a1b5c0d4e88" }

// send response — accepted (means SMTP accepted; not confirmed delivery, D-016)
{ "data": { "status": "accepted", "event": { "event_type": "send_accepted", "send_mode": "test",
  "actual_recipient_email": "me@example.com", "request_event_id": "…" } } }

// send response — duplicate (same idempotency_key)
{ "data": { "status": "pending", "event": { "event_type": "send_requested", "…": "existing reservation, not resent" } } }

// 422 example
{ "error": { "code": "VALIDATION_ERROR", "message": "Validation failed",
  "fields": { "email": "invalid email address", "body": "required" } } }
```

## 3. Cross-cutting rules

1. **Server-derived truth:** active profile, draft status, review status, match scores and recipients are always read/recomputed server-side; client-supplied values for these are ignored, never trusted.
2. **Transactions:** profile confirm (upsert + `confirmed_at`), review reset (edit + status reset + `draft_edited`), review marking, send reservation (re-validate + insert + commit) are each single transactions (schema §10–11).
3. **Zod everywhere:** request bodies, query params, multipart files and AI outputs use shared schemas (`src/schemas/`); the same schemas validate seed script input.
4. **Node.js runtime** for extract and send routes (PDF, transactions, SMTP — `docs/ARCHITECTURE.md` §6).
5. **Rate limiting:** login, extract, generate and send are database-backed across serverless instances (`docs/SECURITY.md` §3).
6. **Errors never leak:** no stack traces, no credentials, no SMTP details in responses or logs (`docs/SECURITY.md` §2, §6).

## 4. Change log

| Date | Change |
|------|--------|
| 2026-12-06 | Initial approved API specification (D-029): 19 endpoints, response envelopes, status codes, send idempotency contract, no public CRUD for curated data. |