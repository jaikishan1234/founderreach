# FounderReach — Architecture

Status: **Approved architecture specification (2026-12-06).** Companion to `docs/DECISIONS.md` (D-028), `docs/PRODUCT_SPEC.md` (flows), `docs/DATABASE_SCHEMA.md` (data — referenced, not duplicated), `docs/API_SPEC.md` (HTTP contracts) and `docs/SECURITY.md` (access, secrets). No application code exists yet.

---

## 1. Approved technology stack

| Layer | Choice | Decision |
|-------|--------|----------|
| Framework | Next.js App Router + React + TypeScript | D-017 |
| Styling / UI | Tailwind CSS, shadcn/ui, Lucide icons | D-017, D-027 |
| Database | Neon PostgreSQL (external, managed) | D-018 |
| ORM / migrations | Drizzle ORM + Drizzle Kit | D-018 |
| Validation | Zod (all external input at the boundary) | D-018 |
| AI inference | Groq API (resume extraction, email generation) | D-019 |
| PDF text extraction | unpdf | D-021 |
| Email transport | Nodemailer with Gmail SMTP | D-020 |
| Hosting | Vercel (preferred) | D-022 |
| Package manager | npm | D-017 |

Exact dependency versions and external-service compatibility (Groq model availability, Gmail SMTP eligibility, Vercel runtime limits) are **not verified** — verification happens during foundation setup under **D-107**. No compatibility is claimed here.

## 2. Architecture style: modular monolith

One Next.js application contains the React frontend and the server-side Route Handlers. There is **no separate backend deployment, no microservices, no background workers, no Redis, no queues and no vector database**.

Layering rules:

- **Route handlers are thin.** They authenticate, validate input with Zod, call one service function and shape the response envelope (`docs/API_SPEC.md` §1). No business logic in route files.
- **Business logic lives in server-side services** (`src/server/services/`): matching engine, draft lifecycle, reservation-first send flow, extraction pipeline, profile confirmation.
- **Database operations live in repositories** (`src/server/repositories/`): the only layer importing Drizzle tables; all queries parameterised (project security rule).
- **Zod schemas are shared** (`src/schemas/`): request bodies, JSONB payload shapes (`docs/DATABASE_SCHEMA.md` §8) and AI outputs are validated by the same schemas on client and server.
- **Server-only modules** (`src/server/auth/`, `src/server/services/`, `src/server/repositories/`, db client, AI client, SMTP client) never import into client components. The database client, Groq client and Nodemailer transport are instantiated server-side only.
- **The matching engine is deterministic** (D-008): pure functions over confirmed-profile facts and founder records, with documented weights, producing score + reasons. Fully testable offline (N-7).
- **AI is used for exactly two tasks** (D-019): resume text extraction and personalised email generation, both behind Zod-validated outputs and template/manual fallback. AI never executes actions, never sends email.
- **No unnecessary abstraction layers.** Server Components call services directly — they do **not** make HTTP requests to the application's own API routes. The API routes exist for browser/multipart interactions (login, resume upload, send) and as an explicit contract.
- **Rate limiting is database-backed** (approved, D-031): a single infrastructure table `rate_limits` (`docs/DATABASE_SCHEMA.md` §4.6) stores fixed-window counters, giving cross-instance enforcement across serverless instances without Redis, background workers or external rate-limiting services. The rate-limit service sits in `src/server/auth/` behind one small interface.

## 3. Architecture diagram

```mermaid
flowchart LR
    B[Browser<br/>React / Next.js client] -->|pages + RSC| APP
    B -->|fetch: /api/*| APP
    subgraph APP["Next.js application (Vercel)"]
        MW[Middleware:<br/>session + origin checks]
        UI[Pages / Components / Server Components]
        RH[API Route Handlers<br/>thin, Zod-validated]
        SVC[Services<br/>matching · drafts · send · extraction]
        REPO[Repositories<br/>Drizzle queries]
        DBX[(db client)]
        AI[Groq client]
        MAIL[Nodemailer SMTP client]
    end
    APP -->|parameterised SQL| NEON[(Neon PostgreSQL)]
    AI -->|HTTPS| GROQ[Groq API]
    MAIL -->|SMTPS 465| GMAIL[Gmail SMTP]
```

## 4. Folder structure (approved)

```
src/
  app/
    (auth)/              # /login route group
    (dashboard)/         # authenticated screens: /dashboard, /discover, /founders/[id], /outreach, /profile
    onboarding/          # /onboarding (upload + manual + confirmation)
    api/                 # Route Handlers per docs/API_SPEC.md
  components/
    ui/                  # shadcn/ui primitives
    layout/              # sidebar, nav, shell
    profile/             # onboarding form, confirm review, profile edit
    founders/            # discovery cards, founder profile sections
    outreach/            # tracker table, composer, event timeline
  db/
    schema/              # one Drizzle schema file per table (per DATABASE_SCHEMA.md)
    index.ts             # Neon serverless client (pooled / unpooled)
  lib/                   # pure shared helpers (normalisation, scoring utilities used by services)
  server/
    auth/                # password check, session sign/verify, rate limiting
    services/            # business logic (one module per concern)
    repositories/        # data access (only layer touching Drizzle tables)
  schemas/               # shared Zod schemas (requests, JSONB, AI outputs)
  types/                 # shared TypeScript types derived from schemas
data/
  seed/                  # curated seed input for startups/founders (D-005, D-004)
drizzle/                 # generated SQL migrations (Drizzle Kit)
scripts/                 # seed script and operational scripts
tests/                   # unit + integration tests (deterministic, no network)
docs/                    # this document set
reference/               # assignment brief, UI references (inputs, not code)
```

Root configuration: `.env.example` (names only, never values — `docs/SECURITY.md` §6), `drizzle.config.ts`, `EURON.md`, `README.md`.

## 5. Key data flows

Database definitions, enums and constraints are specified in `docs/DATABASE_SCHEMA.md` (referenced below as "schema"); screen behaviour is in `docs/PRODUCT_SPEC.md`.

### 5.1 Authentication and session validation
`POST /api/auth/login` → server checks `APP_PASSWORD` (constant-time compare) → on success issues a signed, expiring (24 h) session cookie → middleware + per-route server-side checks validate the cookie on every protected page and API route → `POST /api/auth/logout` clears the cookie. Full spec: `docs/SECURITY.md` §1.

### 5.2 Resume upload → extraction → AI → confirmation
Browser uploads one PDF ≤ 5 MB (`multipart/form-data`) → route validates size/type/signature (`docs/SECURITY.md` §4) → **unpdf** extracts text in memory (never persisted, schema §4.1) → text sent to Groq with bounded input; output validated by Zod → structured editable facts returned to the client (`POST /api/profile/confirm`) → user edits/confirms → `confirmed_at` set. **Only confirmed profiles feed matching** (D-007, schema §10.4). Extraction failure → manual-entry fallback (F1-AC3).

### 5.3 Manual profile creation
`PUT /api/profile` with Zod-validated fields → normalisation (trim/lowercase email) → upsert of the single profile row; `POST /api/profile/confirm` sets `confirmed_at` once.

### 5.4 Deterministic founder ranking
Confirmed profile loaded server-side → scoring service computes transparent weighted factors (education/company/skill/interest/industry overlap) against `founders` ⨝ `startups` → score + reasons returned; **never stored on founders** (schema §1); live at query time so profile edits reflect immediately (D-008). Ranking is a pure function → fully unit-testable.

### 5.5 AI email generation and template fallback
Generate request → service loads confirmed profile + founder record → builds grounding context (only stored facts, D-009) + match score → Groq call with system/user separation (`docs/SECURITY.md` §5) → Zod-validated subject/body → persisted on `email_drafts` with `generation_method = 'ai'` and `ai_model`. On Groq unavailable/error/invalid output → deterministic **template fallback** (`generation_method = 'template'`). AI never sends.

### 5.6 Draft editing and review
`PATCH /api/outreach/[id]` (content change) → single transaction: update draft, and if previously `reviewed`, atomically reset to `draft`, clear `reviewed_at`, insert `draft_edited` event (R-8, schema §10.6). `POST /api/outreach/[id]/review` marks the **currently saved** content as reviewed (transaction inserts `draft_reviewed`, sets `status='reviewed'`, `reviewed_at`).

### 5.7 Reservation-first idempotent test sending
`POST /api/outreach/[id]/send` with `idempotencyKey` → validate session, `status='reviewed'`, content, and recipient against server-side `TEST_EMAIL_ALLOWLIST` → **transaction**: re-validate draft + insert `send_requested` reservation with unique `idempotency_key` and immutable subject/body/recipient snapshots → **commit before SMTP** → only the reserving request calls Gmail SMTP, sending from the snapshots → record exactly one terminal outcome (`send_accepted` / `send_failed` / `send_unknown`) linked via `request_event_id`. Duplicates return existing status; `send_unknown` is never auto-retried; simulated sends (`send_simulated`) never touch SMTP (schema §11, R-2/R-3).

### 5.8 Outreach event tracking
Events are append-only during normal operations (R-9). The tracker reads the per-draft timeline (`(draft_id, created_at)` index) and cross-draft recent activity for the dashboard. Replies/follow-ups are manually recorded (`reply_recorded`, `follow_up_recorded` with notes) — the only mechanism in MVP.

### 5.9 Curated seed ingestion
`data/seed/` holds manually curated, source-referenced startup/founder records (D-004, D-005; requirements per schema §13) → `scripts/` seed script validates each record with Zod (≥ 1 valid source reference, R-6 vocabulary) and inserts via repositories. **No public CRUD API for startups/founders** — seeding is a validated script path only.

## 6. Deployment

- **Vercel** is the preferred hosting platform (D-022); Neon is the external managed database — the app itself is stateless.
- Fallback path: local development with Node.js + a GitHub repo with setup steps (README) — both are accepted submission paths (N-3).
- **Zero-cost target** (N-2), subject to verified free-tier limits for Neon, Groq and Gmail SMTP (D-107).
- **Node.js runtime** for all Route Handlers that do PDF processing (unpdf), database transactions (Neon driver) or SMTP (Nodemailer); Edge runtime is not used for these.
- Runtime compatibility of all of the above with Vercel and the local Node.js version is **unverified** and must be checked during foundation setup under **D-107** before implementation depends on it.
- Explicitly excluded: background workers, Redis, queues, microservices, vector databases, separate backend deployment, serverless function workarounds for long-running sends (send timeouts must fit verified limits — flagged during D-107 verification).

## 7. Change log

| Date | Change |
|------|--------|
| 2026-12-06 | Initial approved architecture specification (D-028): modular monolith, layering rules, folder structure, data flows, deployment. No code, dependencies or migrations created. |
| 2026-12-06 | Rate-limiting amendment applied (D-031): layering rules note the database-backed `rate_limits` infrastructure table (`docs/DATABASE_SCHEMA.md` §4.6) — five business tables unchanged. New companion specs added: `docs/DATA_SOURCING.md`, `docs/AI_STRATEGY.md`, `docs/EMAIL_STRATEGY.md` (D-032…D-034). |