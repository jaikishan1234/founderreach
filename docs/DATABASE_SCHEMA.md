# FounderReach — Database Schema

Status: **Finalised specification (approved 2026-12-05; amended 2026-12-06).** Review items R-1…R-6 and R-8…R-10 are resolved and applied throughout; R-7 (external service verification) remains **open** (§15). Approved table shapes were not altered by the resolutions; R-2 adds the `request_event_id` column to `outreach_events` as an approved correction. The 2026-12-06 amendment adds one **infrastructure** table, `rate_limits` (§4.6, D-031); the five business tables are unchanged.

Scope: MVP database specification only. No migrations, no application code, no fake seed data are part of this document. All JSONB examples are illustrative.

Source documents: `docs/REQUIREMENTS.md`, `docs/DECISIONS.md` (D-024 database schema; D-025 R-item resolutions; D-004 dataset; D-007 confirmation; D-010 review-before-send; D-011 restricted test send; D-016 verification honesty).

---

## 1. Schema overview

Five tables model the full MVP flow (background → matching → email review/send → tracking), plus one infrastructure table (`rate_limits`, §4.6) that supports the approved rate-limiting strategy (SECURITY.md §3) and contains no user data:

| Table | Purpose | Flow |
|-------|---------|------|
| `profiles` | The single user's background (manual entry or AI-extracted from resume, then confirmed) | R-F1 |
| `startups` | Curated Indian startup records, each carrying source references | R-F6 |
| `founders` | Founders per startup, with sourced professional info and email metadata | R-F2, R-F3, R-F6 |
| `email_drafts` | Personalised, user-reviewed outreach drafts per profile×founder | R-F4 |
| `outreach_events` | Append-only event log of the draft lifecycle and (test) send attempts | R-F5 |
| `rate_limits` | Infrastructure table: cross-instance rate-limit counters (no user data) | — |

Key properties:

- **Single-user MVP** (D-003): no user/tenant tables; exactly one row is expected in `profiles`.
- **Curated data, not scraped** (D-005): `startups` and `founders` carry structured source references; unknown values stay `NULL`, never fabricated.
- **Honest tracking** (D-011, D-012, D-016): `outreach_events` distinguishes intended founder email from actual test recipient, genuine test sends from simulated events, and never implies open/reply analytics that the system does not actually have.
- **Match scores are never stored** on `founders` — they are computed dynamically at query time (D-008) and are only captured inside `email_drafts.personalisation_context` as the score that was used during generation.

## 2. Conventions

- **Primary keys:** `id UUID PRIMARY KEY` on every table, generated application-side (e.g. `gen_random_uuid()` via Drizzle's default or equivalent).
- **Timestamps:** `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`; `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()` kept current by the application/ORM (see §10).
- **Text types:** unbounded text (`bio`, `description`, bodies, URLs in `TEXT`) uses `TEXT`; length limits apply only where the approved column list specifies `VARCHAR(n)`.
- **JSONB** fields are validated by Zod schemas at the application boundary before persistence (PostgreSQL does not enforce their shape).
- **Enums** are PostgreSQL enum types (created via Drizzle `pgEnum`); values are listed in §7 and per table.
- **Email normalisation:** trimmed and lowercased; `VARCHAR(254)` cap approved. Profile email is unique; founder email is intentionally non-unique (R-5 resolved, §15).
- **Single-user access:** password login with signed, expiring session cookies; server-side checks on every protected page/API; no auth tables (R-4 resolved; full spec deferred to a future SECURITY.md).
- **Domain normalisation:** trimmed and lowercased (`startups.domain` is unique).
- **Money, multi-tenancy, soft deletes, audit trails:** out of MVP scope.

## 3. Entity relationship diagram

```mermaid
erDiagram
    profiles ||--o{ email_drafts : "one user profile has many drafts"
    startups ||--o{ founders : "one startup has many founders"
    founders ||--o{ email_drafts : "one founder appears in many drafts"
    email_drafts ||--o{ outreach_events : "one draft has many events"
    outreach_events ||--o{ outreach_events : "request event links its outcome events"

    profiles {
        uuid id PK
        varchar full_name
        varchar email UK
        varchar headline
        text bio
        varchar location
        jsonb education
        jsonb experience
        jsonb skills
        jsonb interests
        jsonb preferred_roles
        jsonb preferred_industries
        text linkedin_url
        text github_url
        text portfolio_url
        varchar profile_source "enum: resume | manual"
        timestamptz confirmed_at
        timestamptz created_at
        timestamptz updated_at
    }

    startups {
        uuid id PK
        varchar name
        varchar slug UK
        text website_url
        varchar domain UK
        text description
        varchar industry
        jsonb tags
        varchar location
        integer founded_year
        varchar company_stage
        varchar company_size
        text linkedin_url
        text careers_url
        text logo_url
        jsonb source_urls "required, >= 1"
        timestamptz last_verified_at
        timestamptz created_at
        timestamptz updated_at
    }

    founders {
        uuid id PK
        uuid startup_id FK
        varchar full_name
        varchar role
        varchar headline
        text bio
        varchar location
        text avatar_url
        jsonb education
        jsonb experience
        jsonb skills
        jsonb interests
        text linkedin_url
        text personal_website_url
        varchar email
        varchar email_source_type "enum"
        varchar email_verification_status "enum"
        text email_source_url
        varchar email_verification_method
        timestamptz email_checked_at
        jsonb source_urls "required, >= 1"
        timestamptz last_verified_at
        timestamptz created_at
        timestamptz updated_at
    }

    email_drafts {
        uuid id PK
        uuid profile_id FK
        uuid founder_id FK
        varchar recipient_email
        varchar subject
        text body
        varchar original_subject
        text original_body
        jsonb personalisation_context
        varchar generation_method "enum: ai | template | manual"
        varchar ai_model
        varchar status "enum: draft | reviewed | archived"
        timestamptz reviewed_at
        timestamptz created_at
        timestamptz updated_at
    }

    outreach_events {
        uuid id PK
        uuid draft_id FK
        varchar event_type "enum"
        varchar send_mode "enum: test | simulated"
        varchar actual_recipient_email
        text subject_snapshot
        text body_snapshot
        varchar provider
        text provider_message_id
        uuid idempotency_key UK
        uuid request_event_id FK
        varchar error_code
        text error_message
        text notes
        timestamptz created_at
    }
```

---

## 4. Table definitions

### 4.1 Table 1: `profiles`

The single user's background. Created by manual entry or from a resume upload (AI-extracted); **only confirmed profiles are eligible for matching** (D-007).

| Column | Type | Null? | Default | Notes |
|--------|------|-------|---------|-------|
| `id` | `UUID` | No | — | Primary key |
| `full_name` | `VARCHAR(150)` | No | — | |
| `email` | `VARCHAR(254)` | No | — | Unique; normalised (trimmed, lowercase) |
| `headline` | `VARCHAR(200)` | Yes | `NULL` | |
| `bio` | `TEXT` | Yes | `NULL` | |
| `location` | `VARCHAR(150)` | Yes | `NULL` | |
| `education` | `JSONB` | No* | `'[]'::jsonb` | Structured list; see §8.1 |
| `experience` | `JSONB` | No* | `'[]'::jsonb` | Structured list; see §8.1 |
| `skills` | `JSONB` | No* | `'[]'::jsonb` | Array of strings; see §8.1 |
| `interests` | `JSONB` | No* | `'[]'::jsonb` | Array of strings; see §8.1 |
| `preferred_roles` | `JSONB` | No* | `'[]'::jsonb` | Array of strings; see §8.1 |
| `preferred_industries` | `JSONB` | No* | `'[]'::jsonb` | Array of strings; see §8.1 |
| `linkedin_url` | `TEXT` | Yes | `NULL` | |
| `github_url` | `TEXT` | Yes | `NULL` | |
| `portfolio_url` | `TEXT` | Yes | `NULL` | |
| `profile_source` | `profile_source` (enum) | No | — | `resume` \| `manual` |
| `confirmed_at` | `TIMESTAMPTZ` | Yes | `NULL` | Set when the user confirms the profile; `NULL` = not yet eligible for matching |
| `created_at` | `TIMESTAMPTZ` | No | `now()` | |
| `updated_at` | `TIMESTAMPTZ` | No | `now()` | |

\* Approved (R-10 resolved): structured JSONB arrays are `NOT NULL DEFAULT '[]'`.

**Keys and constraints**

- Primary key: `id`.
- Unique: `email`.
- No foreign keys.

**Rules**

- Normalise email addresses (trim, lowercase).
- JSONB array fields default to empty arrays.
- Validate structured JSONB content using Zod at the application boundary (PostgreSQL cannot enforce JSONB shape).
- Only confirmed profiles (`confirmed_at IS NOT NULL`) are eligible for matching.
- Do **not** permanently store uploaded resumes (process in memory / ephemeral storage; only extracted, confirmed facts are persisted).
- AI-extracted information requires user confirmation before it feeds matching.

### 4.2 Table 2: `startups`

The curated Indian startup pool (D-004: initial target 20 real startups; D-005: manually curated with source references).

| Column | Type | Null? | Default | Notes |
|--------|------|-------|---------|-------|
| `id` | `UUID` | No | — | Primary key |
| `name` | `VARCHAR(200)` | No | — | |
| `slug` | `VARCHAR(200)` | No | — | Unique; URL-safe identifier |
| `website_url` | `TEXT` | No | — | |
| `domain` | `VARCHAR(253)` | No | — | Unique; normalised (lowercase) |
| `description` | `TEXT` | No | — | |
| `industry` | `VARCHAR(100)` | No | — | Indexed |
| `tags` | `JSONB` | No* | `'[]'::jsonb` | Array of strings; see §8.2 |
| `location` | `VARCHAR(150)` | Yes | `NULL` | Indexed |
| `founded_year` | `INTEGER` | Yes | `NULL` | |
| `company_stage` | `VARCHAR(50)` | Yes | `NULL` | e.g. seed, Series A — values not enumerated in MVP |
| `company_size` | `VARCHAR(50)` | Yes | `NULL` | e.g. "11–50"; free text in MVP |
| `linkedin_url` | `TEXT` | Yes | `NULL` | |
| `careers_url` | `TEXT` | Yes | `NULL` | |
| `logo_url` | `TEXT` | Yes | `NULL` | |
| `source_urls` | `JSONB` | No | — | Required; ≥ 1 source reference; see §8.2 |
| `last_verified_at` | `TIMESTAMPTZ` | Yes | `NULL` | When the record was last manually verified |
| `created_at` | `TIMESTAMPTZ` | No | `now()` | |
| `updated_at` | `TIMESTAMPTZ` | No | `now()` | |

\* Approved (R-10 resolved): structured JSONB arrays are `NOT NULL DEFAULT '[]'`.

**Keys and constraints**

- Primary key: `id`.
- Unique: `slug`, `domain`.
- Indexes: `industry`, `location`.
- No foreign keys.

**Rules**

- Normalise domains to lowercase (unique on the normalised value).
- Index `industry` and `location`.
- Tags default to an empty array.
- Require at least one valid source reference in `source_urls`.
- Source references include **URL, source type, access date and supported fields** (shape in §8.2).
- Unknown information remains `NULL` — never fabricated.
- Initial target: **20 manually curated real Indian startups** (D-004).
### 4.3 Table 3: `founders`

A founder belongs to exactly one startup in this MVP. Professional information must carry source references; email data is metadata about the email-finding method, not proof of deliverability (D-016).

| Column | Type | Null? | Default | Notes |
|--------|------|-------|---------|-------|
| `id` | `UUID` | No | — | Primary key |
| `startup_id` | `UUID` | No | — | FK → `startups.id`; indexed |
| `full_name` | `VARCHAR(150)` | No | — | Part of dedup composite unique with `startup_id` |
| `role` | `VARCHAR(150)` | No | — | e.g. "Co-founder & CTO" |
| `headline` | `VARCHAR(200)` | Yes | `NULL` | |
| `bio` | `TEXT` | Yes | `NULL` | |
| `location` | `VARCHAR(150)` | Yes | `NULL` | |
| `avatar_url` | `TEXT` | Yes | `NULL` | |
| `education` | `JSONB` | No* | `'[]'::jsonb` | Structured list; see §8.3 |
| `experience` | `JSONB` | No* | `'[]'::jsonb` | Structured list; see §8.3 |
| `skills` | `JSONB` | No* | `'[]'::jsonb` | Array of strings; see §8.3 |
| `interests` | `JSONB` | No* | `'[]'::jsonb` | Array of strings; see §8.3 |
| `linkedin_url` | `TEXT` | Yes | `NULL` | Normalised; unique when present |
| `personal_website_url` | `TEXT` | Yes | `NULL` | |
| `email` | `VARCHAR(254)` | Yes | `NULL` | Normalised; indexed; may be absent |
| `email_source_type` | `email_source_type` (enum) | No | `'unknown'` | `public` \| `inferred` \| `unknown` |
| `email_verification_status` | `email_verification_status` (enum) | No | `'unverified'` | `unverified` \| `valid` \| `invalid` \| `catch_all` \| `unknown` |
| `email_source_url` | `TEXT` | Yes | `NULL` | Where the email was found |
| `email_verification_method` | `VARCHAR(100)` | Yes | `NULL` | e.g. "SMTP RCPT check", "manual" |
| `email_checked_at` | `TIMESTAMPTZ` | Yes | `NULL` | When verification was last run |
| `source_urls` | `JSONB` | No | — | Required; ≥ 1 source reference for professional info; see §8.3 |
| `last_verified_at` | `TIMESTAMPTZ` | Yes | `NULL` | When professional info was last manually verified |
| `created_at` | `TIMESTAMPTZ` | No | `now()` | |
| `updated_at` | `TIMESTAMPTZ` | No | `now()` | |

\* Approved (R-10 resolved): structured JSONB arrays are `NOT NULL DEFAULT '[]'`.

**Enum definitions**

- `email_source_type`: `public`, `inferred`, `unknown`. Default `unknown`.
- `email_verification_status`: `unverified`, `valid`, `invalid`, `catch_all`, `unknown`. Default `unverified`.

**Keys and constraints**

- Primary key: `id`.
- Foreign key: `startup_id` → `startups.id` — `ON DELETE RESTRICT` (approved, §9).
- Unique (composite): `(startup_id, full_name)` — MVP deduplication.
- Unique (partial): `linkedin_url` **when present** (`UNIQUE ... WHERE linkedin_url IS NOT NULL`), on the normalised value.
- Indexes: `startup_id`, `email`.
- No other unique constraints — `email` is nullable and intentionally non-unique: multiple founder records may share a company contact address, and this schema stores only one email per founder record (approved, R-5).

**Rules**

- Index `startup_id` and `email`.
- Composite unique constraint on `(startup_id, full_name)` for MVP deduplication.
- Normalise LinkedIn URLs and enforce uniqueness when present.
- Normalise email addresses (trim, lowercase).
- JSONB background arrays default to empty arrays.
- `email_source_type` defaults to `unknown`; `email_verification_status` defaults to `unverified`.
- Require source references (`source_urls`) for professional information.
- Founders may exist without email addresses (`email` is nullable).
- Publicly listed emails are **not** automatically verified — listing on a public page sets `email_source_type = 'public'` but leaves verification status as-is until actually checked.
- A `valid` verification status does **not** guarantee inbox delivery (D-016).
- Never fabricate missing founder information — unknown fields stay `NULL`/empty.
- Match scores are **calculated dynamically**; no score column exists on this table.
- Each founder record belongs to **one** startup in this MVP.

### 4.4 Table 4: `email_drafts`

One personalised email per profile×founder interaction. Generation and review are separate steps; sending is recorded through `outreach_events`, not here.

| Column | Type | Null? | Default | Notes |
|--------|------|-------|---------|-------|
| `id` | `UUID` | No | — | Primary key |
| `profile_id` | `UUID` | No | — | FK → `profiles.id`; indexed |
| `founder_id` | `UUID` | No | — | FK → `founders.id`; indexed |
| `recipient_email` | `VARCHAR(254)` | Yes | `NULL` | The **intended founder's** email — not the actual test recipient |
| `subject` | `VARCHAR(255)` | No | — | Current (possibly edited) subject |
| `body` | `TEXT` | No | — | Current (possibly edited) body |
| `original_subject` | `VARCHAR(255)` | Yes | `NULL` | First generated subject, preserved |
| `original_body` | `TEXT` | Yes | `NULL` | First generated body, preserved |
| `personalisation_context` | `JSONB` | No* | `'{}'::jsonb` | Commonalities + evidence + match score used; see §8.4 |
| `generation_method` | `generation_method` (enum) | No | — | `ai` \| `template` \| `manual` |
| `ai_model` | `VARCHAR(100)` | Yes | `NULL` | Model identifier when `generation_method = 'ai'` |
| `status` | `draft_status` (enum) | No | `'draft'` | `draft` \| `reviewed` \| `archived` |
| `reviewed_at` | `TIMESTAMPTZ` | Yes | `NULL` | Set on explicit review; reset when an edited reviewed draft |
| `created_at` | `TIMESTAMPTZ` | No | `now()` | |
| `updated_at` | `TIMESTAMPTZ` | No | `now()` | |

\* Approved (R-10 resolved): structured JSONB objects are `NOT NULL DEFAULT '{}'`.

**Enum definition**

- `generation_method`: `ai`, `template`, `manual`.
- `draft_status`: `draft`, `reviewed`, `archived`. Default `draft`.

**Keys and constraints**

- Primary key: `id`.
- Foreign keys: `profile_id` → `profiles.id` — `ON DELETE CASCADE`; `founder_id` → `founders.id` — `ON DELETE RESTRICT` (approved, §9).
- Indexes: `profile_id`, `founder_id`, `status`.
- No unique constraint between `(profile_id, founder_id)` — **multiple drafts per founder are allowed**.

**Rules**

- Index `profile_id`, `founder_id` and `status`.
- Default status is `draft`.
- Personalisation context defaults to an empty object.
- Store genuine commonalities, supporting evidence and the **match score used during generation** in `personalisation_context` (shape in §8.4).
- Preserve original generated content separately from edited content (`original_subject`/`original_body` vs `subject`/`body`).
- Allow multiple drafts per founder.
- **Explicit review is mandatory before sending** (D-010): the send path requires `status = 'reviewed'` and must be enforced server-side.
- Editing reviewed email content **resets its review status** to `draft`, clears `reviewed_at`, and records a `draft_edited` event — atomically, in one transaction (application-enforced; approved, R-8).
- Draft generation is allowed without a founder email (`recipient_email` nullable).
- `recipient_email` represents the **intended founder**, not the actual test recipient — the actual recipient lives only in `outreach_events.actual_recipient_email`.
- Never automatically send generated emails — sending is always an explicit, reviewed, user-initiated action.

### 4.5 Table 5: `outreach_events`

Append-only lifecycle and sending log. The only place where an **actual recipient** (a configured test address) appears.

| Column | Type | Null? | Default | Notes |
|--------|------|-------|---------|-------|
| `id` | `UUID` | No | — | Primary key |
| `draft_id` | `UUID` | No | — | FK → `email_drafts.id`; indexed |
| `event_type` | `outreach_event_type` (enum) | No | — | See list below |
| `send_mode` | `send_mode` (enum) | Yes | `NULL` | `test` \| `simulated`; only on send-related events |
| `actual_recipient_email` | `VARCHAR(254)` | Yes | `NULL` | The real SMTP envelope recipient (a test address) — never the founder |
| `subject_snapshot` | `VARCHAR(255)` | Yes | `NULL` | Exact subject at send time |
| `body_snapshot` | `TEXT` | Yes | `NULL` | Exact body at send time |
| `provider` | `VARCHAR(50)` | Yes | `NULL` | e.g. "gmail-smtp" |
| `provider_message_id` | `TEXT` | Yes | `NULL` | Provider/SMTP message id, when available |
| `idempotency_key` | `UUID` | Yes | — | Unique when present; stored on `send_requested` (reservation) events only; see §11 |
| `request_event_id` | `UUID` | Yes | — | Self-FK → `outreach_events.id`; outcome events reference their `send_requested` request event; see §11 |
| `error_code` | `VARCHAR(100)` | Yes | `NULL` | Sanitised failure code |
| `error_message` | `TEXT` | Yes | `NULL` | Sanitised message — never credentials or SMTP auth details |
| `notes` | `TEXT` | Yes | `NULL` | e.g. manual reply/follow-up context |
| `created_at` | `TIMESTAMPTZ` | No | `now()` | Indexed |

**Enum definitions**

- `outreach_event_type`: `draft_created`, `draft_edited`, `draft_reviewed`, `send_requested`, `send_accepted`, `send_failed`, `send_unknown`, `send_simulated`, `reply_recorded`, `follow_up_recorded`, `archived` (11 values; `send_simulated` added by the approved R-3 resolution).
- `send_mode`: `test`, `simulated`.

**Keys and constraints**

- Primary key: `id`.
- Foreign keys: `draft_id` → `email_drafts.id` — `ON DELETE CASCADE` (approved, §9); `request_event_id` → `outreach_events.id` (self-referencing, `ON DELETE RESTRICT` — request events must not be deletable while outcomes reference them).
- Indexes: `draft_id`, `event_type`, `created_at`; composite `(draft_id, created_at)`; `request_event_id`.
- Unique: `idempotency_key` when present (partial unique index `WHERE idempotency_key IS NOT NULL`) — enforced on `send_requested` (reservation) events only.
- Unique (partial): **at most one terminal outcome per sending request** — `UNIQUE (request_event_id) WHERE request_event_id IS NOT NULL` (`send_accepted`, `send_failed`, `send_unknown` are the terminal outcomes).

**Rules**

- Index `draft_id`, `event_type` and `created_at`.
- Composite index on `(draft_id, created_at)` (timeline queries per draft).
- Unique `idempotency_key` when present, stored on `send_requested` events only; outcome events never duplicate the key — they link to the request via `request_event_id` (§11).
- Events are **append-only during normal application operations** — the application never updates or deletes event rows; explicit privacy-related deletion may cascade through the approved foreign keys (application-enforced; approved, R-9 — no DB roles or triggers for MVP).
- Preserve **exact** subject and body snapshots for sending attempts — captured once on the `send_requested` reservation event and immutable thereafter.
- Distinguish the intended founder email (on `email_drafts.recipient_email`) from the actual test recipient (`actual_recipient_email` here).
- Enforce server-side test-recipient restrictions: the send path checks the recipient against the configured allow-list before any SMTP call (D-011, R-C2).
- Store sanitised errors without credentials.
- SMTP acceptance does **not** guarantee inbox delivery — `send_accepted` means "provider accepted the message", nothing more (D-016).
- **Unknown** sending outcomes (`send_unknown`, e.g. timeout after submission) must **not** trigger automatic retries.
- Replies and follow-ups are **manually recorded** (`reply_recorded`, `follow_up_recorded` with `notes`).
- No fabricated open rates, click rates or automatic reply detection anywhere in the product.
- Simulated sending (approved, R-3): recorded as the dedicated event type `send_simulated` (with `send_mode = 'simulated'`). It must be explicitly labelled, must **never** invoke SMTP, must **never** produce `send_accepted`, and must **never** be counted as a genuine email send anywhere in the UI or status tracking (D-011, F4-AC5). Actual restricted test sending remains the primary implementation target.

### 4.6 Table 6: `rate_limits` (infrastructure — approved amendment)

One infrastructure table supporting the database-backed, cross-instance rate limiting required by `docs/SECURITY.md` §3. It is **not** a business table: it stores **no user data**, participates in **no** foreign keys, and the five approved business tables remain **unchanged**.

| Column | Type | Null? | Notes |
|--------|------|-------|-------|
| `key` | `VARCHAR(191)` | No | Primary key. Operation-specific composite key (see Rules); for login attempts the hashed client identifier — never a raw IP |
| `request_count` | `INTEGER` | No | Counter for the current window; `CHECK (request_count >= 0)` |
| `window_start` | `TIMESTAMPTZ` | No | Start of the current fixed window |
| `expires_at` | `TIMESTAMPTZ` | No | When the window row becomes eligible for cleanup |

**Keys and constraints**

- Primary key: `key`.
- Constraint: `CHECK (request_count >= 0)`.
- Index: `expires_at` (cleanup scans).
- No foreign keys; no enums; no `created_at`/`updated_at` (operational row, not a business record).

**Rules**

- **Key length:** `VARCHAR(191)` — comfortably fits `"<operation>:<identifier>"` composites and 64-char hex hashes while staying within safe index-length limits on all supported PostgreSQL/Neon configurations.
- **Operation-specific keys:** one key per protected operation (login, resume extraction, AI generation, test sending), e.g. `"extract:<profile-id-or-hash>"`, `"generate:<profile-id>"`, `"send:<profile-id>"`. Keys never contain raw IPs or arbitrary client strings.
- **Login keys (privacy-conscious):** for unauthenticated login attempts, the key uses a **hashed identifier derived from trusted request metadata** (e.g. HMAC-SHA-256 of the direct-peer IP as reported by the platform/runtime together with a server-side secret pepper). **Arbitrary client-supplied forwarding headers (`X-Forwarded-For` from the client) are not trusted** and are never hashed into keys; **raw IP addresses are never stored** — only the hash. A **global login limit** (a fixed key such as `"login:global"`) additionally caps total failed attempts to reduce distributed abuse.
- **Authenticated operations:** keys are derived from the **server-derived session identity** (e.g. the single profile id) and the operation — never from client-supplied values.
- **Atomic fixed-window counters:** each request performs a single atomic upsert — `INSERT … ON CONFLICT (key) DO UPDATE SET request_count = rate_limits.request_count + 1 WHERE <window still open>`, with the window reset (`request_count = 1`, new `window_start`/`expires_at`) folded into the same statement when the window has expired. One statement = no read-modify-write race; enforcement is **concurrency-safe across serverless instances** because all instances share the database (no Redis, no in-process counters, no background worker, no external rate-limiting service).
- **Expired-window reset:** when `now() >= window_start + window length`, the next request resets the counter to 1 and starts a new window; enforcement reads `window_start`/`expires_at` to decide allow vs. reject (HTTP 429).
- **Opportunistic cleanup:** expired rows (`expires_at < now()`) are deleted opportunistically — at most once per rate-limited request path (or on a schedule when the app runs continuously) — using the `expires_at` index. No dedicated cleanup worker exists (ARCHITECTURE.md §2).
- **429 behaviour:** exceeding a limit returns **HTTP 429** with the `RATE_LIMITED` error envelope (API_SPEC §1) and a **`Retry-After`** header set to the remaining seconds in the window.
- **Configurable limits:** window lengths and per-key limits come from environment configuration consistent with `docs/SECURITY.md` §3 (defaults: login 10 failed/15 min per hashed key + global cap; extract 10/hour; generate 30/hour; send 10/hour).
- Idempotent send retries within an existing reservation must not double-count against the send limit (SECURITY.md §3).

---

## 5. Enum summary

| Enum type | Values | Used by | Default in column |
|-----------|--------|---------|-------------------|
| `profile_source` | `resume`, `manual` | `profiles.profile_source` | none (required) |
| `email_source_type` | `public`, `inferred`, `unknown` | `founders.email_source_type` | `unknown` |
| `email_verification_status` | `unverified`, `valid`, `invalid`, `catch_all`, `unknown` | `founders.email_verification_status` | `unverified` |
| `generation_method` | `ai`, `template`, `manual` | `email_drafts.generation_method` | none (required) |
| `draft_status` | `draft`, `reviewed`, `archived` | `email_drafts.status` | `draft` |
| `outreach_event_type` | `draft_created`, `draft_edited`, `draft_reviewed`, `send_requested`, `send_accepted`, `send_failed`, `send_unknown`, `send_simulated`, `reply_recorded`, `follow_up_recorded`, `archived` | `outreach_events.event_type` | none (required) |
| `send_mode` | `test`, `simulated` | `outreach_events.send_mode` | none (nullable) |

7 enum types in total. Exact PostgreSQL type names are implementation detail (proposed above).

---

## 6. Foreign keys, indexes and constraints (consolidated)

### 6.1 Foreign keys

| Child | Column | Parent | Notes |
|-------|--------|--------|-------|
| `founders.startup_id` | → | `startups.id` | Required parent |
| `email_drafts.profile_id` | → | `profiles.id` | |
| `email_drafts.founder_id` | → | `founders.id` | |
| `outreach_events.draft_id` | → | `email_drafts.id` | |

Deletion behaviour is **approved** (§9, R-1 resolved).

### 6.2 Unique constraints

| Table | Constraint | Type |
|-------|-----------|------|
| `profiles` | `email` | full unique |
| `startups` | `slug` | full unique |
| `startups` | `domain` | full unique (on normalised value) |
| `founders` | `(startup_id, full_name)` | composite unique |
| `founders` | `linkedin_url` | partial unique, `WHERE linkedin_url IS NOT NULL` |
| `outreach_events` | `idempotency_key` | unique when present; on `send_requested` (reservation) events only |
| `outreach_events` | `request_event_id` | partial unique `WHERE request_event_id IS NOT NULL` — at most one terminal outcome per sending request |

### 6.3 Indexes

| Table | Index | Purpose |
|-------|-------|---------|
| `startups` | `industry` | filtering by industry |
| `startups` | `location` | filtering by location |
| `founders` | `startup_id` | list founders per startup; join |
| `founders` | `email` | lookups by email |
| `email_drafts` | `profile_id` | drafts per profile |
| `email_drafts` | `founder_id` | drafts per founder |
| `email_drafts` | `status` | filter by draft state |
| `outreach_events` | `draft_id` | events per draft |
| `outreach_events` | `event_type` | filter by event type |
| `outreach_events` | `created_at` | chronological queries |
| `outreach_events` | `(draft_id, created_at)` | timeline per draft |
| `outreach_events` | `request_event_id` | outcome → request lookups |

---

## 7. Timestamp management

- Every table has `created_at`; all tables except `outreach_events` also have `updated_at`.
- Both default to `now()` at insert.
- `updated_at` is refreshed by the application/ORM on every update (e.g. Drizzle `$onUpdate` or equivalent).
- Domain timestamps with explicit meaning: `confirmed_at` (profile confirmed), `last_verified_at` (record manually verified), `reviewed_at` (draft explicitly reviewed; **reset to NULL** if a reviewed draft is edited), `email_checked_at` (email verification run), `created_at` on events (event time — events have no `updated_at` because they are immutable).
- All timestamps are `TIMESTAMPTZ`; the application stores UTC and the UI renders in the user's timezone.

---

## 8. Typed JSONB structures (illustrative examples only)

These shapes are Zod-validated in the application before persistence. Examples are illustrative; **no real founder or startup data appears here**.

### 8.1 `profiles` — background arrays

```jsonc
// education (array of objects)
[
  { "institution": "<Institution name>", "degree": "B.Tech", "field": "Computer Science",
    "start_year": 2020, "end_year": 2024 }
]

// experience (array of objects)
[
  { "company": "<Company name>", "role": "Software Engineer Intern",
    "start_date": "2023-06", "end_date": "2023-12", "summary": "<one-line summary>" }
]

// skills, interests, preferred_roles, preferred_industries (arrays of strings)
{
  "skills": ["TypeScript", "PostgreSQL"],
  "interests": ["developer tools", "open source"],
  "preferred_roles": ["Founding Engineer", "Backend Engineer"],
  "preferred_industries": ["SaaS", "Fintech"]
}
```

### 8.2 `startups` — tags and source references

```jsonc
// tags: array of strings
["B2B SaaS", "dev tools"]

// source_urls: array of source-reference objects (>= 1 required)
[
  {
    "url": "https://example.com/<legitimate-public-page>",   // the source page used
    "source_type": "official_website",                       // approved vocabulary (R-6): official_website | professional_profile | news_article | startup_directory | job_board | personal_website | other
    "accessed_at": "2026-12-05",                             // date the source was consulted
    "supports": ["description", "industry", "founded_year"]  // which fields of the record this source backs
  }
]
```

The `source_type` vocabulary is **approved** (R-6 resolved): `official_website`, `professional_profile`, `news_article`, `startup_directory`, `job_board`, `personal_website`, `other`. There is no standalone "manual knowledge" source type — manual curation still requires a supporting source URL, access date and supported fields, and source terms/access restrictions must be respected (D-005, R-C1).

### 8.3 `founders` — background arrays and source references

Same shapes as §8.1 for `education`, `experience`, `skills`, `interests` (e.g. `education` entries would reference the institution the founder attended; no real data shown).

```jsonc
// source_urls: same shape as §8.2, supporting the founder's professional fields
[
  {
    "url": "https://example.com/<legitimate-public-profile>",
    "source_type": "professional_profile",
    "accessed_at": "2026-12-05",
    "supports": ["role", "experience", "bio"]
  }
]
```

Note: `email_source_url` (a plain `TEXT` column) covers where an **email address** was found; `source_urls` covers professional information.

### 8.4 `email_drafts` — `personalisation_context`

```jsonc
{
  "commonalities": [
    {
      "fact": "<genuine shared item, e.g. same alumni institution or overlapping skill>",
      "user_evidence": "<where this comes from in the user profile>",
      "founder_evidence": "<where this comes from in the founder record>"
    }
  ],
  "match_score": 78,
  "score_breakdown": { "skill_overlap": 30, "industry_overlap": 25, "education_overlap": 23 },
  "generated_at": "2026-12-05T10:00:00Z",
  "notes": "<optional: constraints the generator was given>"
}
```

`match_score` and `score_breakdown` record the **dynamically computed** score at generation time (the live score may differ later — this snapshot is for the email's provenance only). Field names are a proposal; the approved rule is that genuine commonalities, supporting evidence and the score used are stored.

---

## 9. Foreign key deletion behaviour (approved — R-1 resolved)

| FK | Approved behaviour | Rationale |
|----|--------------------|-----------|
| `founders.startup_id` → `startups.id` | `RESTRICT` | Deleting a startup that still has founders should be explicit, not accidental. Seed data should rarely be deleted. |
| `email_drafts.profile_id` → `profiles.id` | `CASCADE` | The profile is the single user's own record; if it is deleted, its drafts have no meaning. |
| `email_drafts.founder_id` → `founders.id` | `RESTRICT` | Deleting a founder should surface the drafts that reference it rather than silently destroy outreach history. |
| `outreach_events.draft_id` → `email_drafts.id` | `CASCADE` | Events are an immutable log of a draft; if the draft is deleted, its events are deleted with it. |
| `outreach_events.request_event_id` → `outreach_events.id` (self) | `RESTRICT` | Request events must not be deletable while outcome events reference them (added by the R-2 resolution). |

Operational rules: **archive** drafts during normal operations (`status = 'archived'`); explicit profile deletion may cascade to drafts and their associated events.

MVP reality check: deletion flows are expected to be rare (seed data is curated; the single profile is expected to persist). `RESTRICT`/`CASCADE` choices mainly matter for correctness guarantees, not for expected usage.

---

## 10. Data integrity rules (cross-table)

Enforced in the application layer (server actions / service layer) unless noted:

1. **Email normalisation**: trim + lowercase on write for `profiles.email`, `founders.email`, `email_drafts.recipient_email`, `outreach_events.actual_recipient_email`.
2. **Domain normalisation**: trim + lowercase on write for `startups.domain`.
3. **LinkedIn URL normalisation**: canonical form on write; uniqueness enforced via the partial unique index.
4. **Confirmation gate**: matching queries only consider profiles with `confirmed_at IS NOT NULL`.
5. **Review gate**: the send path requires `status = 'reviewed'` AND `reviewed_at IS NOT NULL` (server-side, never bypassable from the UI).
6. **Review reset** (approved, R-8): editing reviewed email content must **atomically** set `status = 'draft'`, clear `reviewed_at`, and record a `draft_edited` event — one transaction, application-enforced; no DB trigger for MVP.
7. **Send reservation & allow-list**: the send path first validates the authenticated session, the reviewed draft, the email content and the permitted test recipient; then atomically re-validates the reviewed draft and inserts the `send_requested` reservation event (§11). Before any SMTP call, `actual_recipient_email` must be in the configured test-recipient list; otherwise reject and record `send_failed` with a sanitised error.
8. **Source-reference minimums**: `startups.source_urls` and `founders.source_urls` must contain ≥ 1 well-formed reference (Zod-validated), using the approved `source_type` vocabulary (§8.2, R-6).
9. **Zod validation** on all JSONB payloads and all external input before it reaches the database; all queries parameterised (project security rule).
10. **Append-only events** (approved, R-9): normal application code never UPDATEs or DELETEs `outreach_events` rows; explicit privacy-related deletion may cascade through the approved foreign keys (§9). No additional DB roles or triggers for MVP.
11. **No fabrication**: founders/startups fields with no source stay `NULL`/empty; email generation cites only stored facts.
12. **No auto-retry** on `send_unknown`; requests left unresolved after a crash are treated as pending/uncertain and never resent automatically (§11).
13. **Access control** (approved, R-4): every protected page and API performs a server-side session check (signed, expiring cookie per §16); sensitive mutations carry origin/CSRF protection and login rate limiting. No public registration; no auth tables.
14. **Simulated sends** (approved, R-3): recorded as `send_simulated`; never invoke SMTP, never produce `send_accepted`, never counted as genuine sends.

---

## 11. Idempotency and concurrency strategy (approved — R-2 resolved)

Goal: one logical sending request maps to exactly one reservation and at most one outcome, without violating uniqueness, without blocking the append-only event log, and without allowing concurrent duplicate SMTP sends.

> **Rejected earlier approach:** reserving the unique `idempotency_key` only on **outcome** events. That does not prevent concurrent duplicate SMTP sends, because two concurrent requests can both reach SMTP before either outcome is written. The approved design reserves the key **before** SMTP is called.

### Schema mechanism

- `send_requested` (the **reservation** event) carries the unique `idempotency_key` (partial unique index).
- Outcome events (`send_accepted`, `send_failed`, `send_unknown`) carry **no** `idempotency_key`; they reference the reservation via `request_event_id` (self-FK).
- Partial unique index `UNIQUE (request_event_id) WHERE request_event_id IS NOT NULL` enforces **at most one terminal outcome per sending request**.
- Application validation: an outcome's `request_event_id` must point to a `send_requested` event belonging to the **same draft** (Zod + query check before insert).

### Approved sending flow

1. Validate the authenticated session (§16), the reviewed draft, the email content and the permitted test recipient.
2. **Atomically** re-validate the reviewed draft and insert a `send_requested` reservation event with a unique `idempotency_key` and immutable subject, body and recipient snapshots.
3. **Commit the reservation transaction before calling SMTP.**
4. Only the request that successfully reserved the key (unique-violation = someone else reserved it) may call SMTP.
5. Duplicate requests (same key) return the existing request status without sending again.
6. Send using the **reserved content snapshots**, not subsequently edited draft content.
7. Record `send_accepted`, `send_failed` or `send_unknown` linked to the request event via `request_event_id` (never duplicating the key).
8. Never automatically retry uncertain sending outcomes.

The client **must reuse the same `idempotency_key`** for retries of the same logical sending request (a new key means a new logical request).

### Failure and crash handling

- If the process crashes after reserving the key, the unresolved request is treated as **pending/uncertain**; it is **not** automatically resent. Recovery is manual (inspect the reservation; record an outcome or consciously start a new request with a new key).
- Timeouts after SMTP submission record `send_unknown` — never auto-retried.

### Honest guarantee

This design prevents **duplicate processing of the same logical request**, but it **cannot guarantee exactly-once email delivery across the database and SMTP boundaries** (a send may succeed at the provider while its outcome is never recorded; the reverse is possible too).

### Concurrency

Optimistic locking is not needed for MVP (single user, single profile). The `updated_at` column plus last-write-wins is acceptable; the review-reset rule (§10.6) is applied in the same transaction as the edit.

---

## 12. Privacy and data retention

- **Resumes are not persisted**: uploaded PDFs are processed and discarded; only extracted, user-confirmed facts are stored in `profiles`.
- **Single-user data**: the app stores one profile containing the user's real personal data (name, email, background). Deployment access is restricted by password login with signed, expiring session cookies (§16, R-4 resolved); detailed implementation belongs in the future SECURITY.md specification.
- **No founder emails to real people**: during the assignment, actual recipients are limited to configured test addresses; founder emails are stored as data only and never used as send targets (R-C2, D-011).
- **Secrets**: API keys (Groq, SMTP credentials) live only in untracked environment configuration; they are never stored in any table, logged, or included in `error_message` (D-014, R-C3).
- **Retention**: MVP keeps data indefinitely within its lifetime; on teardown, deleting the Neon database removes all user data. A formal retention policy is out of MVP scope.
- **Third-party processors**: Groq (resume extraction, email generation) and Gmail SMTP (test sends) receive only the data strictly needed for the request; document this in the methodology doc.

---

## 13. Seed data requirements

- Target: **20 manually curated, real Indian startups** with their founders (D-004) — no fake entries.
- Every `startups` row: real `website_url`/`domain`, description backed by a source, ≥ 1 source reference with URL, source type, access date and supported fields.
- Every `founders` row: real name and role with ≥ 1 source reference; email fields left `NULL`/`unknown` unless actually found from a legitimate public source (then `email_source_type` and verification status recorded honestly per D-016).
- Unknown fields stay `NULL` — do not pad records to look complete.
- Seeding mechanism (SQL script, TS seed script, or Drizzle seed) is an implementation decision for the build phase — **not** decided here.
- No seed rows in `profiles`, `email_drafts` or `outreach_events` — those are user-generated at runtime.

---

## 14. Future extensions explicitly outside MVP scope

Documented so the schema's limits are understood, not implemented:

- Multi-user / teams / auth tables and tenancy (D-003, D-023 defers these).
- Founder↔startup many-to-many (co-founders across companies, serial founders) — MVP: one founder per startup row.
- Bulk sending, sequences, follow-up automation, reply detection (O-4; MVP records replies/follow-ups manually).
- Open/click analytics — explicitly **not** fabricated anywhere.
- Automated enrichment/scraping pipelines (forbidden by R-C1; MVP is manual curation).
- Matching-score history tables or stored embeddings (scores are computed dynamically).
- Email-delivery webhooks / real deliverability tracking.
- Internationalisation, soft deletes, audit trails, row-level security.
- A formal retention/deletion workflow for user data.

---

## 15. Review items — resolutions (R-1…R-6, R-8…R-10 approved 2026-12-05; R-7 remains open)

| ID | Item | Resolution (approved 2026-12-05) | Where applied |
|----|------|----------------------------------|---------------|
| **R-1** | **Foreign key deletion behaviour** | ✅ Resolved: `founders.startup_id` RESTRICT · `email_drafts.profile_id` CASCADE · `email_drafts.founder_id` RESTRICT · `outreach_events.draft_id` CASCADE. Archive drafts during normal operations; explicit profile deletion may cascade to drafts and associated events. | §9, §4.3–4.5, §6.1 |
| **R-2** | **Idempotency strategy** | ✅ Resolved: previous outcome-only key strategy **rejected** (it does not prevent concurrent duplicate SMTP sends). Approved: `request_event_id` self-FK on `outreach_events`; unique `idempotency_key` on `send_requested` reservations; outcomes link via `request_event_id` with a partial unique index (≤ 1 terminal outcome per request); same-draft validation for outcomes; reserve-then-send flow; client reuses the key for retries of the same logical request; crashed reservations stay pending/uncertain, never auto-resent; no exactly-once guarantee across DB/SMTP boundaries. | §11, §4.5, §6.1–6.3, §10 |
| **R-3** | **Simulated sending representation** | ✅ Resolved: dedicated `send_simulated` event type added. Simulated sending is explicitly labelled, never invokes SMTP, never produces `send_accepted`, never counted as a genuine send. Actual restricted test sending remains the primary implementation target. | §4.5, §5, §10.14 |
| **R-4** | **Single-user access enforcement** | ✅ Resolved: environment-based access password; cryptographically signed, expiring session cookies (HttpOnly, SameSite, Secure where appropriate); server-side auth checks for protected pages and APIs; login rate limiting; origin/CSRF protection for sensitive mutations; no public registration; no auth tables. Detailed implementation belongs in a future SECURITY.md. | §2, §10.13, §12, §16 |
| **R-5** | **Email constraints** | ✅ Resolved: `VARCHAR(254)` for email columns; normalised profile email is unique; founder email is intentionally non-unique — multiple founder records may share a company contact address, and the schema stores only one email per founder record. | §2, §4.1, §4.3 |
| **R-6** | **`source_type` vocabulary** | ✅ Resolved: `official_website`, `professional_profile`, `news_article`, `startup_directory`, `job_board`, `personal_website`, `other`. `manual_knowledge` removed as a standalone type; supporting source URLs, access dates and supported fields are still required; source terms and access restrictions respected (D-005). | §8.2, §8.3, §10.8 |
| **R-7** | **External service verification** | 🔓 **OPEN.** Verify during foundation setup: Groq model availability and free-tier limits; Gmail SMTP and app-password eligibility; Vercel runtime, processing limits and SMTP compatibility; compatibility with the existing local Node.js version. These checks have **not** been performed; no claim of compatibility is made. | D-107 |
| **R-8** | **Review-reset enforcement** | ✅ Resolved: application-level enforcement. Editing reviewed email content must atomically reset `status` to `draft`, clear `reviewed_at`, and record a `draft_edited` event. No DB trigger for MVP. | §4.4, §10.6 |
| **R-9** | **Append-only enforcement** | ✅ Resolved: application-level enforcement. Normal application operations must not update or delete outreach events; explicit privacy-related deletion through approved cascading relationships is permitted. No additional DB roles or triggers for MVP. | §4.5, §10.10 |
| **R-10** | **JSONB nullability** | ✅ Resolved: structured JSONB arrays `NOT NULL DEFAULT '[]'`; structured JSONB objects `NOT NULL DEFAULT '{}'`; required source references must contain ≥ 1 valid entry; Zod validation; straightforward DB integrity constraints where appropriate. | §4.1–4.4, §8, §10.8–10.9 |

## 16. Single-user access model (approved — R-4 resolved)

No authentication tables exist in the schema (D-003, D-023). Approved mechanism:

- **Environment-based access password** (single shared secret in untracked env config; never in Git — D-014). No public registration.
- **Cryptographically signed, expiring session cookies**, set `HttpOnly`, `SameSite` and `Secure` where appropriate.
- **Server-side authentication checks** for every protected page and API route (middleware plus per-route checks; never trust the client).
- **Login rate limiting** and **origin/CSRF protection** for sensitive mutations (profile edits, draft edits, send actions).
- Detailed implementation (cookie format, rotation, rate-limit thresholds, CSRF mechanism) belongs in the future **SECURITY.md** specification — out of scope for this document.

## 17. Change log

| Date | Change |
|------|--------|
| 2026-12-05 | Initial draft: five approved tables documented as specified; enums, constraints, JSONB examples, integrity rules, timestamp management; deletion behaviour, idempotency, single-user access and unverified-service items flagged for review (R-1…R-10). No approved table definition was altered. |
| 2026-12-05 | R-item resolutions applied (D-025): R-1 FK deletion approved (§9); R-2 corrected idempotency strategy approved — outcome-only key strategy rejected, `request_event_id` added to `outreach_events`, reservation-first send flow documented (§11); R-3 `send_simulated` event type added (§4.5, §5); R-4 single-user access model documented (§16); R-5 email constraints confirmed with corrected rationale (§4.3); R-6 `source_type` vocabulary approved (§8.2–8.3); R-8/R-9 application-level enforcement approved (§10); R-10 JSONB nullability confirmed (§4.1–4.4). R-7 remains open (service verification during foundation setup). |
| 2026-12-06 | Approved rate-limiting amendment (D-031): added infrastructure table `rate_limits` (§4.6) — fixed-window atomic counters, privacy-conscious hashed login keys, global login cap, 429/`Retry-After`, opportunistic cleanup. The five business tables are unchanged; no user data in the new table. D-107 remains open. |