# FounderReach — Decision Log

Status key: ✅ Approved · 🔓 Unresolved (deferred by instruction) · Format: decision, rationale, consequences.

---

## 1. Approved Decisions

### D-001 Product name: FounderReach ✅
- **Rationale:** Approved by the reviewer; distinct from the reference tool (Mapped), satisfies the "build your own version, do not copy" rule.

### D-002 Target audience: job seekers interested in Indian startups ✅
- **Rationale:** Narrows the product, matches the mandated difference from Mapped (finance) and keeps the dataset tractable.

### D-003 Single-user MVP ✅
- **Rationale:** The assignment tests product-from-brief ability, not platform engineering. Auth/multi-tenancy would add cost and complexity without evaluation value. Reduces scope; accounts can be added later if time permits.
- **Consequence:** No public signup, no user management, no role system in MVP.

### D-004 Initial dataset: 20 real, well-researched Indian startups, expandable ✅
- **Rationale:** The brief explicitly says "a working approach on a real sample matters more than a big database". 20 well-researched entries with source references demonstrate judgment; the number is our implementation decision, not an assignment requirement.
- **Consequence:** Data quality and sourcing documentation outweigh quantity. Schema must allow later expansion (schema itself unresolved, D-103).

### D-005 Data sourcing: manual curation from legitimate public sources, with source references ✅
- **Rationale:** Chosen to honour the constraint "do not scrape against a site's rules; respect every site's terms". Manual curation is auditable and defensible in the methodology doc's "Data sourcing" section. Each record carries its source reference(s). **Note:** manual curation does NOT automatically guarantee ToS compliance — each source's terms of service must still be checked and respected.
- **Consequence:** No automated pipelines; sourcing effort is a documented, finite task. Each source is reviewed for its terms before use.

### D-006 Background input: PDF resume upload + manual profile entry ✅
- **Rationale:** The brief specifies CV upload **OR** profile entry ("uploads a CV or adds a profile and a few answers"). Supporting **both** is our approved product decision — it covers every evaluator path — but the "both" is not an explicit brief requirement.

### D-007 User confirmation of extracted background facts ✅
- **Rationale:** Extraction (from CV or manual answers) is never fully reliable; a confirmation/edit step keeps emails grounded in truth and demonstrates honest engineering trade-offs. Also aligns with the brief's "personalised, true and personal" expectation.

### D-008 Matching: transparent weighted scoring with explainable relevance reasons ✅
- **Rationale:** The brief requires a *reason* per recommendation and judges "judgment". A deterministic weighted score (shared education, overlapping companies, skill/interest overlap, etc.) is reproducible, explainable in a walkthrough, testable, and cheap — versus opaque LLM ranking.
- **Consequence:** Weight configuration must be documented and inspectable in the code. Exposing the weight configuration in the UI is not required.

### D-009 Email grounding: personalised emails use only actual user + founder information ✅
- **Rationale:** Prevents fabricated "common ground"; supports the "true and personal" evaluation and the honesty criterion. Generation strategy (template vs. LLM) is unresolved (D-102).

### D-010 Mandatory review and editing before send ✅
- **Rationale:** Brief: "The user reviews and edits it, then sends it." No fully autonomous sending exists in the product.

### D-011 Restricted test-recipient sending; genuine test send supported ✅ (corrected)
- **Decision:** The product supports a **genuine restricted test send to ourselves** (a real delivery path limited to configured test recipients). This is **our approved implementation decision**, not an explicit brief requirement. A pure simulated send is not the sole send mechanism, but other testing approaches are not excluded.
- **Rationale:** The brief says "Do not send to real people during the assignment. A test send to yourself is enough." It does not mandate a specific mechanism; the genuine test send to ourselves is our chosen implementation.
- **Additional rule:** A local email-testing mode (e.g., local SMTP sink) MAY also be supported, but **simulated delivery must be clearly distinguished from actual delivery** in UI and outreach tracking.
- **Consequence:** An email transport mechanism must be chosen (unresolved, D-104). Recipient allow-list enforced in code, never bypassable from the UI.

### D-012 Outreach status tracking ✅
- **Rationale:** Explicit assignment feature (R-F5). Statuses must distinguish genuine test sends from simulated/local-mode sends per D-011.

### D-013 UI: original, professional, responsive ✅
- **Rationale:** Brownie-points criterion; "build your own version" forbids copying Mapped's UI. Simplicity is acceptable ("the core is a tool that works").

### D-014 No secrets in Git; credentials policy ✅ (corrected)
- **Decision (corrected reading):** The brief's "No API keys needed" is **not** an absolute prohibition on all credentials or free services. However: **no secrets may ever be committed to Git** (this is explicit in the brief). Any credential a chosen service requires lives in untracked local configuration (e.g., `.env` excluded via `.gitignore`) and is never printed or logged.
- **Rationale:** Reviewer correction; keeps options open for free-tier services while honouring the hard constraint.
- **Consequence:** AI inference and email transport choices can include credentialed free services without violating the brief — decision deferred (D-102, D-104).

### D-015 Development approach: lightweight spec-driven development ✅
- **Rules adopted:**
  1. Requirements and architecture must be **approved before implementation**.
  2. Implement in **small, testable vertical slices** (each slice demoable end-to-end).
  3. Maintain clear documentation and acceptance criteria (REQUIREMENTS.md is the living source; PROGRESS.md tracks status).
- **Rationale:** Matches how the work will be judged (judgment, walkthrough-ability) and keeps scope honest.

### D-016 Email verification honesty ✅ (reviewer correction incorporated)
- **Decision:** We will state plainly that **SMTP verification does not guarantee mailbox existence or deliverability** (catch-all servers, greylisting, no-open relays). The methodology doc's email-finding method will present verification as a heuristic filter with stated confidence, not as proof.
- **Rationale:** "Judgment" and "honest trade-offs" are evaluation criteria; overclaiming deliverability would undermine credibility.

### D-017 Tech stack approved ✅
- **Decision (resolves D-101):** Next.js App Router with React and TypeScript; Tailwind CSS with shadcn/ui components and Lucide icons; **npm** as the package manager.
- **Rationale:** Chosen for evaluator-runnability and testability (N-3, N-4), component speed with shadcn/ui (P-13, D-013), and a single coherent full-stack TypeScript codebase that is explainable in a walkthrough.
- **Note:** External-service compatibility (e.g. Vercel behaviour with the chosen patterns) is **not** claimed verified; see D-107 and `docs/DATABASE_SCHEMA.md` §15 (R-7 — remains open; verification scheduled for foundation setup per D-025).

### D-018 Database and validation stack approved ✅
- **Decision (resolves D-103):** Neon PostgreSQL with **Drizzle ORM**; **Zod** for runtime validation at the application boundary.
- **Rationale:** Free-tier Postgres keeps costs minimal (N-2); Drizzle is typed and lightweight (D-015 rule 2); Zod validates all external input and JSONB payloads before persistence (N-5, project security rule).
- **Consequence:** Schema is specified in `docs/DATABASE_SCHEMA.md` (five approved tables; finalised 2026-12-05 — see D-025). No migrations are created until implementation begins.

### D-019 AI inference: Groq free-tier API for resume extraction and email generation ✅
- **Decision (resolves D-102):** Groq free-tier API is the chosen AI inference path for resume extraction (D-106 pipeline) and email generation. A deterministic **template fallback** remains the non-AI path (generation method `template` in the approved schema; D-009 grounding rules still apply).
- **Rationale:** Free-tier hosted inference honours D-014 (no secrets in Git — the key lives in untracked env config) and keeps costs at ~₹0 (N-2), while avoiding local-model setup burden under the deadline.
- **Consequence / caveats:** The **exact Groq model availability is unverified** (model IDs, rate limits, extraction quality) — to be verified during foundation setup per D-025/D-107; record the model used per draft via `email_drafts.ai_model`.

### D-020 Email transport: Nodemailer with Gmail SMTP ✅
- **Decision (resolves D-104):** Nodemailer over Gmail SMTP is the transport for the genuine restricted test send (D-011). Credentials come from untracked env config only (D-014).
- **Rationale:** Free, no new service account, well-understood; the restricted test send (to ourselves) fits Gmail SMTP usage patterns.
- **Consequence / caveats:** **Gmail SMTP eligibility is unverified** (app-password policies, sender/domain rules, volume behaviour) — to be verified during foundation setup per D-025/D-107. Server-side recipient allow-list enforcement and the simulated-vs-actual distinction (D-011) are unchanged requirements; send outcomes are recorded per `docs/DATABASE_SCHEMA.md` (`outreach_events`).

### D-021 Resume PDF extraction: unpdf ✅
- **Decision (resolves D-106):** **unpdf** extracts text from text-based PDF resumes; the extracted text is fed to the AI inference path (D-019) and presented for user confirmation (D-007).
- **Rationale:** Lightweight, serverless-friendly, no native dependencies — fits frugality (N-2) and Vercel-style deployment.
- **Consequence / caveats:** Scanned/image-only PDFs are out of scope for MVP; extraction failure degrades gracefully to manual entry (F1-AC3). Uploaded resumes are **not** permanently stored (`docs/DATABASE_SCHEMA.md` §4.1).

### D-022 Deployment: Vercel preferred ✅
- **Decision (resolves D-105):** Vercel is the preferred deployment platform (hosted-link submission path); the repo-with-setup-steps path remains the fallback.
- **Rationale:** Free tier fits N-2; instant hosted link simplifies evaluator access (N-3).
- **Consequence / caveats:** **Vercel compatibility is unverified** (e.g. function-duration limits for resume processing, env-var handling) — to be verified during foundation setup per D-025/D-107; do not claim compatibility until confirmed.

### D-023 Distribution model: protected single-user MVP ✅
- **Decision (restates D-003 for implementation):** The MVP is protected single-user: no public registration, no auth tables; access is restricted to the owner.
- **Rationale:** Keeps scope minimal (D-003) while ensuring the hosted deployment is not publicly usable.
- **Consequence / caveat:** The **exact enforcement mechanism was unresolved** at approval time; resolved 2026-12-05 by D-025 (R-4): environment-based access password, signed expiring session cookies, server-side checks, rate limiting and CSRF protection; no auth tables. Detailed spec deferred to a future SECURITY.md.

### D-024 Database schema: five tables approved, specification drafted ✅
- **Decision:** Five tables approved — `profiles`, `startups`, `founders`, `email_drafts`, `outreach_events` — documented with columns, enums, constraints and rules in `docs/DATABASE_SCHEMA.md`.
- **Rationale:** Supports the full flow (R-F1→R-F5) and the curated-database requirement (R-F6): source references on startups/founders, confirmation gate on profiles, review gate on drafts, append-only honest event log (D-007, D-010, D-011, D-012, D-016).
- **Consequences / open items:** Review items R-1…R-10 were resolved 2026-12-05 (see D-025), except R-7 (external service verification), which remains open under D-107. **No migrations exist yet** — schema work remains specification-stage.

### D-025 Database review items R-1…R-10 resolved ✅
- **Decision:** Review items flagged in `docs/DATABASE_SCHEMA.md` §15 are resolved as approved 2026-12-05 (R-7 remains open):
  - **R-1** FK deletion: `founders.startup_id` RESTRICT · `email_drafts.profile_id` CASCADE · `email_drafts.founder_id` RESTRICT · `outreach_events.draft_id` CASCADE. Archive drafts during normal operations; explicit profile deletion may cascade to drafts and associated events.
  - **R-2** Idempotency (corrected): the previous outcome-only key strategy is **rejected** — it does not prevent concurrent duplicate SMTP sends. Approved: `request_event_id` (nullable UUID self-FK) on `outreach_events`; unique `idempotency_key` stored on `send_requested` reservation events; outcome events reference the request via `request_event_id` and never duplicate the key; partial unique index enforces at most one terminal outcome per request; outcomes must reference a `send_requested` event of the same draft; reserve-then-send flow (validate → atomic reservation with immutable snapshots → commit → only the reserving request calls SMTP → send from snapshots → record outcome); client reuses the same key for retries of one logical request; crashed reservations stay pending/uncertain and are never auto-resent; prevents duplicate processing but cannot guarantee exactly-once delivery across DB/SMTP boundaries.
  - **R-3** Simulated sending: dedicated `send_simulated` event type; explicitly labelled, never invokes SMTP, never produces `send_accepted`, never counted as a genuine send; actual restricted test sending remains the primary target.
  - **R-4** Single-user access: environment-based access password; cryptographically signed, expiring session cookies (HttpOnly, SameSite, Secure where appropriate); server-side auth checks for protected pages/APIs; login rate limiting; origin/CSRF protection for sensitive mutations; no public registration; no auth tables; detailed spec deferred to a future SECURITY.md.
  - **R-5** Email constraints: `VARCHAR(254)` for email columns; normalised profile email unique; founder email intentionally non-unique — multiple founder records may share a company contact address, and the schema stores only one email per founder record.
  - **R-6** Source vocabulary: `official_website`, `professional_profile`, `news_article`, `startup_directory`, `job_board`, `personal_website`, `other`; `manual_knowledge` removed as a standalone type; source URLs, access dates and supported fields still required; respect source terms and access restrictions (D-005).
  - **R-8** Review reset: application-level enforcement; editing reviewed email content atomically resets `status` to `draft`, clears `reviewed_at`, records `draft_edited`; no DB trigger for MVP.
  - **R-9** Append-only events: application-level enforcement; normal operations never update/delete events; explicit privacy-related deletion through approved cascades is permitted; no extra DB roles or triggers for MVP.
  - **R-10** JSONB: arrays `NOT NULL DEFAULT '[]'`, objects `NOT NULL DEFAULT '{}'`; required source references ≥ 1 valid entry; Zod validation; straightforward DB integrity constraints where appropriate.
- **Rationale:** Reviewer approval of all proposed resolutions; R-2 corrected after the outcome-only design was shown to allow concurrent duplicate SMTP sends.
- **Consequence:** `docs/DATABASE_SCHEMA.md` finalised accordingly (approved corrections: `request_event_id` column + `send_simulated` enum value). R-7 verification moves into foundation setup under D-107. No code or migrations created.

### D-026 Product specification approved ✅
- **Decision:** Product spec documented in `docs/PRODUCT_SPEC.md`: approved routes (`/`, `/login`, `/onboarding`, `/dashboard`, `/discover`, `/founders/[id]`, `/outreach`, `/outreach/[id]`, `/profile`), the primary user journey (profile creation → confirmation → discovery → founder profile → email generation → manual review → restricted test send → tracking), per-screen requirements and acceptance-level behaviour, cross-cutting validation/state rules, MVP boundaries, and functional priorities with **P0 = the working end-to-end journey** (not dashboard polish).
- **Rationale:** Converts approved decisions (D-003…D-025) and schema rules into an implementation-oriented screen contract; keeps spec-driven development (D-015) ahead of code.
- **Consequence:** Implementation slices follow this spec; screen behaviour must not contradict REQUIREMENTS.md or DATABASE_SCHEMA.md (idempotency §11, review reset R-8, simulated-send labelling R-3, honest status language D-016).

### D-027 UI/UX design direction approved ✅
- **Decision:** Design spec documented in `docs/UI_UX.md`: modern professional SaaS interface, **light mode only** for MVP; violet `#7C3AED` accent on `#F8FAFC` background with white cards; Geist typography, Lucide icons, Tailwind + shadcn/ui (consistent with D-017); collapsible desktop sidebar + responsive mobile navigation; desktop-first, mobile-friendly; minimal animation; accessibility (contrast, focus states, keyboard navigation, labelled controls, colour+text status). Nine selected reference images (`reference/ui/`) used as **inspiration only** with approved per-screen adaptations (dashboard, discovery grid, two-column founder profile, full-page composer with context panel, tracker table, upload flow, stepper onboarding); no third-party logos/branding copied. Semantic token, typography, spacing, component, responsive and screen-layout specs included.
- **Rationale:** Satisfies D-013/P-13 (original, professional, responsive UI) with a concrete, buildable design system; UI polish stays P3 behind the working journey (D-026).
- **Consequence:** Design tokens and component choices fixed for implementation; dark mode and complex animation explicitly out of MVP scope.

### D-028 Architecture specification approved ✅
- **Decision:** Modular monolith documented in `docs/ARCHITECTURE.md`: Next.js App Router single application (React frontend + thin Route Handlers); business logic in server-side services; database access in repositories; shared Zod schemas; server-only db/AI/auth/SMTP modules; deterministic matching engine; AI limited to resume extraction and email generation. Approved folder structure, Mermaid diagram, key data flows (auth, upload→extract→confirm, manual profile, ranking, generation with template fallback, review reset, reservation-first send, event tracking, seed ingestion) and deployment (Vercel + Neon; local/GitHub fallback; zero-cost target; Node.js runtime for PDF/transactions/SMTP; no workers/Redis/queues/microservices/vector DBs).
- **Rationale:** Converts D-017…D-023 into an implementation-oriented structure that satisfies N-2/N-3/N-4 (frugal, runnable, walkthrough-able) without extra abstraction.
- **Consequence:** Server Components call services directly (no self-HTTP); exact versions and external-service compatibility verified during foundation setup under D-107.

### D-029 API specification approved ✅
- **Decision:** 19 endpoints documented in `docs/API_SPEC.md` — auth (login/logout), profile (get/put/delete/extract/confirm), founders (list/detail), dashboard, outreach (list/create/get/patch/generate/review/send/events/archive). Consistent success/failure envelopes; defined status-code usage (400/401/403/404/409/413/415/422/429/500/503); Zod validation on all input; server-derived active profile (no client-supplied ownership, review status or scores); multipart PDF ≤ 5 MB with no permanent storage; bounded pagination with stable ordering; review reset on content change; review applies to saved content; send requires idempotency key with reservation-first flow, server-side allow-list, immutable snapshots, no duplicate resend, no auto-retry of unknown outcomes; manual events limited to approved manual types; drafts archived rather than deleted; **no public CRUD APIs for curated startup/founder data** (validated seed scripts only).
- **Rationale:** Makes every product rule in PRODUCT_SPEC.md/DATABASE_SCHEMA.md enforceable as an HTTP contract before implementation.
- **Consequence:** Route Handlers stay thin; transaction boundaries and idempotency follow schema §10–§11.

### D-030 Security specification approved ✅
- **Decision:** `docs/SECURITY.md` approved: environment-based password; no auth tables; signed 24-hour session cookies (HttpOnly/SameSite/Secure) with separate high-entropy `SESSION_SECRET`; constant-time comparison; server-side session validation; logout clears cookie. Origin validation + CSRF protection; Zod on all input; size limits; parameterised Drizzle queries; sanitised errors; `no-store` on private data. Database-backed cross-instance rate limiting for login, extraction, generation and sending (configurable defaults with rationale). Resume security: 5 MB PDF cap, signature+MIME+parse validation, extraction limits, no OCR, no persistence, no logging, Groq disclosure, manual fallback. AI security: untrusted-input separation, prompt-injection precautions, Zod-validated bounded outputs, no AI actions, anti-fabrication, mandatory review. Email security: server-side allow-list, never real founders, header-injection defence, SMTPS, reservation-first idempotency, no auto-retry, sanitised errors, honest status. Secrets/environment variables documented with per-feature requirements and graceful degradation; no `NEXT_PUBLIC_` private vars; server-side env validation. Privacy: minimal collection, explicit cascade deletion, append-only events, logging hygiene, dependency auditing, source-terms respect, residual risks. Threat table and pre-deployment checklist included.
- **Flagged sub-item (needs approval during foundation setup):** a dedicated `rate_limits` table is proposed as the narrow implementation vehicle for cross-instance rate limiting (no user data). It is **not** a modification of the approved five-table schema; until approved, rate limiting sits behind one swappable interface (alternative: Vercel edge rate limiting, free-tier availability unverified under D-107).
- **Rationale:** Resolves R-4/D-023's deferred "future SECURITY.md"; enforces R-C2/R-C3, D-011, D-014 and the idempotency/appended-only rules.
- **Consequence:** External services remain **unverified** (D-107); no service is marked verified by this decision.

### D-031 Rate-limit storage approved: `rate_limits` infrastructure table ✅
- **Decision (resolves the D-030 flagged sub-item):** the database-backed `rate_limits` table (D-030 §3's flagged alternative) is approved as the rate-limiting storage. Documented as **Table 6 / §4.6** of `docs/DATABASE_SCHEMA.md`: `key` (`VARCHAR(191)`, PK), `request_count` (`INTEGER NOT NULL`, `CHECK (request_count >= 0)`), `window_start` and `expires_at` (`TIMESTAMPTZ NOT NULL`); index on `expires_at` for cleanup. The **five business tables are unchanged**; the new table stores no user data and has no foreign keys.
- **Approved mechanics:** operation-specific keys; atomic fixed-window counter upserts (concurrency-safe across serverless instances); expired-window reset on next request; opportunistic cleanup of expired rows; 429 responses with `Retry-After`; limits configurable via environment consistent with SECURITY.md §3. **Login keys** use a privacy-conscious hash of trusted request metadata (no raw IPs stored; client-supplied forwarding headers not trusted) plus a **global login limit** against distributed abuse; authenticated operations key on server-derived identity + operation.
- **Rationale:** Satisfies SECURITY.md §3's cross-instance requirement with zero new infrastructure — no Redis, background worker or external rate-limiting service (D-022/Vercel serverless, N-2).
- **Consequence:** `docs/DATABASE_SCHEMA.md` (§1, §4.6), `docs/ARCHITECTURE.md` (§2) and `docs/SECURITY.md` (§3) updated accordingly. The Vercel edge/WAF alternative is no longer the default path. No migrations created yet.

### D-032 Data sourcing specification approved ✅
- **Decision:** `docs/DATA_SOURCING.md` approved: dataset targets (20 real Indian startups, ~20–40 real founders — internal MVP targets per D-004, accuracy over quantity, candidates-interested-in-tech-startups focus); manual research and curation only (D-005) from preferred sources mapped to the approved `source_type` vocabulary, with source-respect rules (no prohibited scraping, no access-control bypass, no unnecessary private information, no fabricated records); evidence requirements per the approved source-reference structure (URL, source type, access date, supported fields; unavailable information stays empty; verified fact vs. inference distinguished); seed design (`data/seed/` JSON files, startup/founder/source-reference formats, slug-based stable identifiers, Zod validation, normalisation and duplicate detection, repeatable idempotent ingestion, validation-failure reporting, dataset quality checks); conservative email-discovery workflow (public listings → company pages → documented pattern with explicit inference labelling → syntax/MX domain-level checks only; no SMTP mailbox probing; no verification messages to real founders; approved `email_source_type`/`email_verification_status` enums preserved); cost methodology (monetary cost, logged research time, coverage, email-discovery limitations, cost per 1,000 founders with assumptions, paid alternatives for future scaling — measured values only, nothing invented).
- **Rationale:** Makes D-004/D-005/D-016 executable as a documented curation process before any collection starts; keeps every record auditable.
- **Consequence:** Field definitions defer to `docs/DATABASE_SCHEMA.md` as source of truth; no dataset collected yet; no costs claimed.

### D-033 AI strategy approved: deterministic matching weights and AI responsibilities ✅
- **Decision:** `docs/AI_STRATEGY.md` approved. Groq (D-019) is used for exactly two operations — structured resume extraction (D-021 pipeline: validate PDF → unpdf → normalise/bound → Groq → Zod → editable preview → explicit confirmation (D-007) → save; manual entry always available; no permanent PDF storage, no content logging) and personalised email generation. **Matching remains deterministic** — no AI inference, embeddings or vector databases (D-008).
- **Approved matching weights (total 100):** skills alignment 30 · industry alignment 25 · preferred role alignment 20 · shared professional interests 10 · education commonality 10 · past company commonality 5. Deterministic formulas over normalised tokens with conservative aliases and word-boundary comparison (no arbitrary substring matches); duplicate evidence de-duplicated; missing information scores 0 with **no weight redistribution**; component-level breakdown and concise evidence-backed reasons; deterministic tie-breaking; consistent search/filter/pagination. The score is documented as a **relevance heuristic, not a probability** of employment/compatibility/response; a founder's job title is never treated as a vacancy and no hiring intent is inferred. Worked examples and edge cases included.
- **Rationale:** Fixes the inspectable weight configuration D-008 requires; keeps scoring reproducible, testable and honest (N-7, D-016).
- **Consequence:** Generation grounding rules, template fallback and operational limits documented consistently with D-009/D-010 and SECURITY.md §5; `GROQ_API_KEY`/`GROQ_MODEL` server-side; exact model availability/limits remain open under D-107.

### D-034 Email strategy approved: generation, restricted sending and tracking ✅
- **Decision:** `docs/EMAIL_STRATEGY.md` approved. Content rules: concise subject, 80–150-word body, professional natural tone, evidence-backed personalisation, brief intro, genuine contact reason, low-pressure CTA; no fabricated familiarity, exaggerated claims or unsupported hiring claims; example structures and template-fallback rules included. Draft lifecycle follows PRODUCT_SPEC/API_SPEC/DATABASE_SCHEMA: generate or compose → edit/save → personalisation context preserved → explicit review → content changes reset review (R-8) → only reviewed drafts test-send → archive instead of delete. Transport: Nodemailer + Gmail SMTP (D-020), env-only credentials, SMTPS 465; Gmail eligibility and Vercel SMTP compatibility **unverified (D-107)**. Restricted sending: intended founder vs. allow-listed actual recipient clearly distinguished; never real founders; never automatic; validation and header-injection defence; authentication, rate limiting and review gate; **reservation-first idempotency per R-2** (reserve+commit before SMTP, immutable snapshots, only the reservation owner sends, outcomes linked via `request_event_id`, duplicates return existing status, uncertain outcomes never auto-retried). Tracking uses the approved `outreach_events` schema and the 11 event types, distinguishing draft activity, pending requests, SMTP acceptance (not delivery, D-016), failures, unknown outcomes, simulated sends (never SMTP, never counted genuine, R-3) and manual reply/follow-up records; no tracking pixels, fabricated metrics, inbox sync or automated follow-ups; failure-recovery and user-visible status messaging documented.
- **Rationale:** Converts D-009/D-010/D-011/D-012/D-016/D-020 and schema §10–§11 into one coherent, implementable email contract.
- **Consequence:** Implementation slices follow this spec plus API_SPEC §2.4–2.6; no credentials appear in the document and no provider verification is claimed.

---

## 2. Unresolved Decisions (intentionally deferred — do NOT finalise without approval)

| ID | Open decision | Notes / options to evaluate |
|----|---------------|------------------------------|
| D-101 | ~~Technology stack~~ → **resolved by D-017** | Approved 2026-12-05. |
| D-102 | ~~AI inference strategy / model~~ → **resolved by D-019** | Groq free-tier API approved; exact model availability unverified (see D-107). |
| D-103 | ~~Database schema~~ → **resolved by D-024 / D-103** | Five tables approved; specification finalised in `docs/DATABASE_SCHEMA.md` (D-025 resolved review items). No migrations yet. |
| D-104 | ~~Email transport mechanism~~ → **resolved by D-020** | Nodemailer + Gmail SMTP approved; Gmail SMTP eligibility unverified (see D-107). |
| D-105 | ~~Hosting / deployment target~~ → **resolved by D-022** | Vercel preferred; compatibility unverified (see D-107). Repo-with-setup remains the fallback. |
| D-106 | ~~Resume PDF extraction approach~~ → **resolved by D-021** | unpdf approved; feeds D-019 extraction; confirmation step (D-007) unchanged. |
| D-107 | **Verification of approved external services** | Exact Groq model availability, Gmail SMTP eligibility and Vercel compatibility are **unverified**; verify during foundation setup per D-025 (R-7): Groq model availability and free-tier limits, Gmail SMTP/app-password eligibility, Vercel runtime/processing limits/SMTP compatibility, and compatibility with the existing local Node.js version. |

---

### D-035 Matching quality and evidence (2026-12-07)

User approved extending the existing 10-point interest component to include source-supported company industry/tags, alongside shared founder interests. Labels distinguish company alignment from shared founder interests; one interest counts once and company evidence credited for industry cannot be credited again for interests. Weights remain 30/25/20/10/10/5, and missing weights are not redistributed. Use conservative aliases with C, C++ and C# distinct; a description or careers URL alone cannot establish a hiring area. Prompt users to enter missing role/industry preferences rather than populating them, and explain missing evidence separately from no match. Details are in AI_STRATEGY.md.

## 3. Change Log

| Date | Change |
|------|--------|
| 2026-12-05 | Initial creation after requirements-analysis approval. Corrections applied: genuine test-send requirement (D-011), relaxed credential reading (D-014), startup count is our decision (D-004), SMTP-verification honesty (D-016). |
| 2026-12-05 | Consistency review corrections: manual curation ≠ automatic ToS compliance (D-005); both CV + profile is our decision, brief says OR (D-006); weights inspectable in code, not required in UI (D-008); genuine test send is our implementation decision, not an explicit requirement (D-011). |
| 2026-12-05 | Technology decisions approved and recorded (D-017…D-023), resolving D-101…D-106; new open item D-107 (service verification). Database schema approved: five tables, specification drafted in `docs/DATABASE_SCHEMA.md` (D-024); schema review items R-1…R-10 flagged there. No application code or migrations created. |
| 2026-12-05 | Database review items resolved (D-025): R-1…R-6 and R-8…R-10 approved and applied to `docs/DATABASE_SCHEMA.md` (finalised); R-2 corrected idempotency strategy (reservation-first, `request_event_id` self-FK; outcome-only strategy rejected); `send_simulated` event type added; R-7 remains open under D-107 (verification during foundation setup). |
| 2026-12-06 | Product specification approved and documented (`docs/PRODUCT_SPEC.md`, D-026): routes, journeys, screen requirements, MVP boundaries, priorities (P0 = end-to-end journey). UI/UX design direction approved and documented (`docs/UI_UX.md`, D-027): light-mode SaaS design system, reference-image adaptations, screen layouts. D-107 (service verification) remains open. No code, dependencies or migrations created. |
| 2026-12-06 | Architecture, API and security specifications approved and documented: `docs/ARCHITECTURE.md` (D-028), `docs/API_SPEC.md` (D-029, 19 endpoints), `docs/SECURITY.md` (D-030). Flagged sub-item: dedicated `rate_limits` table proposed for cross-instance rate limiting — requires approval during foundation setup; five-table schema unchanged. D-107 remains open (no external service marked verified). No code, dependencies or migrations created. |
| 2026-12-06 | Rate-limit storage approved (D-031): `rate_limits` infrastructure table documented as `docs/DATABASE_SCHEMA.md` §4.6; five business tables unchanged; ARCHITECTURE.md/SECURITY.md updated. Data sourcing (D-032), AI strategy (D-033 — deterministic matching weights 30/25/20/10/10/5 = 100) and email strategy (D-034) specifications approved and documented: `docs/DATA_SOURCING.md`, `docs/AI_STRATEGY.md`, `docs/EMAIL_STRATEGY.md`. D-107 remains open. No dataset collected; no code, dependencies or migrations created. |
| 2026-12-06 | Planning phase completed: `docs/IMPLEMENTATION_PLAN.md` (10 sequential phases with tasks, dependencies, acceptance criteria, definition of done; working end-to-end journey prioritised before polish) and `docs/TESTING.md` (unit/integration test plan for critical business logic, manual E2E checklist, separate external-service verification per D-107; never test-send to real founders) created. No new architectural decisions introduced; D-107 remains open until actual service verification. No application code, dataset collection, dependencies, migrations or commits performed. |
