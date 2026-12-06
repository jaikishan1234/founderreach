# FounderReach — Implementation Plan

Status: **Planning complete — no implementation started.** Sequential phases; a working end-to-end journey (P0, per D-026) comes before visual polish or optional features. Spec sources: `PRODUCT_SPEC.md`, `ARCHITECTURE.md`, `API_SPEC.md`, `SECURITY.md`, `DATABASE_SCHEMA.md`, `DATA_SOURCING.md`, `AI_STRATEGY.md`, `EMAIL_STRATEGY.md`, `UI_UX.md`. Testing strategy: `docs/TESTING.md`.

---

## Phase 1 — Foundation

**Tasks:** Verify local Node.js compatibility with the Next.js version chosen; initialise Next.js (App Router) + TypeScript + Tailwind + shadcn/ui via npm; configure Zod-based environment validation (fail fast on missing/invalid env); verify Neon, Groq, Gmail SMTP and Vercel compatibility under D-107 (record findings, no assumptions).

**Dependencies:** None (first phase).

**Acceptance criteria:** `npm run build` and `npm run dev` succeed on the local machine; env validation rejects missing required variables at startup; D-107 findings written down (model ID, SMTP eligibility result, Vercel constraints, Node version).

**Definition of done:** Empty scaffold runs locally; D-107 verification performed and outcomes recorded in DECISIONS.md; no secrets in Git.

---

## Phase 2 — Database and authentication

**Tasks:** Implement the six approved tables and enums (`profiles`, `startups`, `founders`, `email_drafts`, `outreach_events`, `rate_limits`) in Drizzle per `DATABASE_SCHEMA.md`; generate and apply migrations; implement the db connection module, repositories, session authentication (signed 24-hour cookie, env password) and database-backed rate limiting per `SECURITY.md`.

**Dependencies:** Phase 1; D-107 Neon verification.

**Acceptance criteria:** Migrations apply cleanly to a fresh Neon database (and locally); login/logout work per `API_SPEC.md` §auth; protected routes reject unauthenticated requests with 401; rate limiting returns 429 with `Retry-After`.

**Definition of done:** Schema matches `DATABASE_SCHEMA.md` (constraints, enums, indexes); auth + rate-limit tests pass (`TESTING.md` §auth, §rate-limiting); nothing committed without user request.

---

## Phase 3 — Dataset

**Tasks:** Research real Indian startups and founders per `DATA_SOURCING.md` (respect each source's ToS, no scraping); collect evidence and contact information with source references (URL, type, access date, supported fields); create validated JSON seed files under `data/seed/`; implement idempotent seed ingestion (slug-based identifiers, Zod validation, duplicate detection); run data-quality checks (target 20 startups, ~20–40 founders — D-004/P-4).

**Dependencies:** Phase 2 (tables exist). Can start research in parallel.

**Acceptance criteria:** Seed files pass Zod validation; ingestion is repeatable (running twice changes nothing); every record has ≥1 valid source reference; missing fields stay empty (never fabricated).

**Definition of done:** 20 startups with founders ingested; quality report saved; costs/coverage measurements recorded per `DATA_SOURCING.md` §6.

---

## Phase 4 — Profile and onboarding

**Tasks:** Manual profile creation (name, headline, education, companies, skills, interests, answers); PDF upload with 5 MB cap + signature/MIME validation → unpdf text extraction → Groq structured extraction → Zod-validated preview → user confirmation/editing (`/onboarding`, `/profile`); graceful fallback to manual entry on extraction failure; profile management (get/put/delete per `API_SPEC.md`).

**Dependencies:** Phase 2; D-107 Groq verification.

**Acceptance criteria:** Manual profile saves and confirms; PDF path extracts facts into an editable preview (R-F1, F1-AC1/AC2); unparseable/scanned PDFs degrade to manual entry (F1-AC3); no PDF or resume content persisted or logged.

**Definition of done:** Onboarding journey works end-to-end; extraction-failure tests pass (`TESTING.md` §resume, §profile confirmation).

---

## Phase 5 — Founder discovery

**Tasks:** Deterministic matching engine with approved weights (skills 30, industry 25, role 20, interests 10, education 10, company 5 — D-033); search, filters, bounded pagination with stable ordering; founder cards and detailed profile views (`/discover`, `/founders/[id]`) with source references; component-level score breakdown and concise evidence-backed relevance reasons.

**Dependencies:** Phase 3 (data), Phase 4 (confirmed profile).

**Acceptance criteria:** Scores reproduce exactly from inputs (no randomness); missing data scores 0 with no weight redistribution; reasons cite only real fields; missing fields shown as missing (F3-AC2); zero-match empty state handled (F2-AC4).

**Definition of done:** Ranked list demoable on the real dataset; matching formula unit tests pass incl. edge cases (`TESTING.md` §matching).

---

## Phase 6 — Email composer

**Tasks:** AI email generation via Groq (grounded only in user + founder facts, D-009; 80–150-word body per `EMAIL_STRATEGY.md`); deterministic template fallback when AI unavailable; draft creation, viewing and editing (`/outreach/[id]`); explicit review action; review reset on content edit (R-8, atomic, records `draft_edited`).

**Dependencies:** Phase 4, Phase 5; D-107 Groq verification.

**Acceptance criteria:** Generated drafts contain only facts present in the profile/founder record; template path produces valid output with AI disabled; editing reviewed content resets status to `draft` and clears `reviewed_at`; only reviewed drafts can be sent.

**Definition of done:** Composer journey works end-to-end; generation/fallback/reset tests pass (`TESTING.md` §AI output, §draft editing).

---

## Phase 7 — Test sending and outreach

**Tasks:** Nodemailer + Gmail SMTP restricted integration (D-020, SMTPS 465); server-side recipient allow-list (never bypassable from UI, R-C2); reservation-first idempotent send flow (schema §10–§11: atomic `send_requested` reservation → immutable snapshots → send → outcome referencing `request_event_id`); honest outcome tracking (`sent`/`failed`/`uncertain`, no auto-retry); outreach history list/detail, manual activity events, archive (not delete); `send_simulated` kept distinct from real delivery (R-3).

**Dependencies:** Phase 6; D-107 Gmail SMTP/Vercel verification.

**Acceptance criteria:** Non-allow-listed recipients rejected with 403; concurrent duplicate sends produce at most one reservation; uncertain outcomes stay pending and are never auto-resent; simulated sends labelled everywhere.

**Definition of done:** Restricted test send to ourselves works; full send idempotency and event-integrity tests pass (`TESTING.md` §sending).

---

## Phase 8 — UI completion

**Tasks:** Dashboard; responsive navigation (collapsible sidebar + mobile); consistent design system per `UI_UX.md` (violet accent, tokens, Lucide); loading, empty and error states on all screens; accessibility pass (contrast, focus, keyboard, labelled controls, colour+text status).

**Dependencies:** Phases 4–7 (features exist). Polish only — no new behaviour.

**Acceptance criteria:** All routes render responsively (desktop + mobile widths); every async screen has loading/empty/error states; keyboard-only navigation works.

**Definition of done:** Consistent UI across the journey; manual visual check against `UI_UX.md` done.

---

## Phase 9 — Testing and deployment

**Tasks:** Run the full automated test suite (`TESTING.md`); verify the complete user journey manually end-to-end; security review per `SECURITY.md` checklist (secrets, input validation, rate limits, CSRF/origin, allow-list); deploy to Vercel if D-107 confirms compatibility (else use the repo-with-setup fallback, D-022); production smoke tests on the deployed URL; document the actual local setup steps as fallback.

**Dependencies:** Phases 1–8.

**Acceptance criteria:** All automated tests green; full journey works on the deployed link (or documented local run); security checklist items resolved or explicitly accepted; production smoke test passes (auth, discovery, draft, test send).

**Definition of done:** Evaluator can access the tool (hosted link or clone-and-run README); production smoke results recorded.

---

## Phase 10 — Submission

**Tasks:** Complete README (setup steps, env vars, scripts); prepare the methodology Google Doc with the assignment's required headings **in order** (Approach · Data sourcing · Email-finding method · Matching and personalisation · Tools and AI used · Tech stack and architecture · Costs · Limitations and trade-offs · Beyond the product); document actual dataset size, sourcing, email methodology, costs incl. cost per 1,000 founders, and honest limitations; verify all submission links (repo, hosted link, Doc sharing); prepare the code walkthrough.

**Dependencies:** Phase 9; Phase 3 measurements.

**Acceptance criteria:** All Tally-form deliverables ready before 2026-12-07 18:00 IST; every link checked; methodology numbers reflect actual measurements (not estimates).

**Definition of done:** Submission form filled with verified links; walkthrough rehearsed; nothing fabricated in documentation (D-016 honesty rules).

---

## Sequencing rule

Phases run in order; each phase's Definition of done gates the next. Where parallelism is safe (Phase 3 research alongside Phases 4–6), it is allowed but the ingestion still requires Phase 2. A thin end-to-end journey on a small dataset is prioritised over dataset expansion, UI polish or optional features (O-1…O-4) until every Definition of done through Phase 9 is met.
