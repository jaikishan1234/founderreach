# FounderReach — Progress

Last updated: 2026-12-07

## Current Status

**Current status: application deployed; README and submission methodology prepared. The user reports production authentication working, live Groq extraction and founder discovery working, and a genuine restricted SMTP test delivered during local testing. A public Google Doc and final form submission have not been verified or created in this documentation pass.**

## Phase 10 — Submission documentation (2026-12-07)

- Replaced the scaffold README with setup, environment, architecture, seed data, test, security and limitation details. Prepared [METHODOLOGY.md](METHODOLOGY.md) with the nine assignment headings and evidence-backed sourcing, matching, AI, delivery and cost explanations.
- The seed files contain 18 companies, 27 founders, 8 publicly documented unverified addresses, 0 inferred addresses, 0 independently verified mailboxes and 19 unavailable addresses. The documented research tool expenditure is ₹0; the 1,000-founder labour estimate is illustrative, not timed, and independent verification costs are unknown.
- The [deployed application](https://founderreach.vercel.app) and [repository](https://github.com/jaikishan1234/founderreach) links are user-provided. Production authentication and local genuine test delivery are user-reported; no new deployment, SMTP send, migrations, database writes or external research were performed in this documentation pass.
- The assignment asks for a **separate Google Doc open to anyone with the link**. The Markdown methodology is ready to copy into one, but no Google Doc has been created or shared and no Tally submission is claimed. Confirm link access, fill in personal details and actual hours, and submit before the stated deadline.

Earlier dated phase entries below record the state at the time and may describe issues since resolved; this current-status section supersedes them.

## Phase 8 — Visual redesign (2026-12-07)

- Inspected all 12 supplied UI references and implemented a public landing page with an illustrative product preview, actual seed dataset counts and an explicit restricted-test-send explanation. The landing page does not expose profile information.
- Refreshed the workspace shell, login, profile/onboarding and resume upload, dashboard, discovery, founder profile, composer, outreach tracker, loading and error states. The dashboard reads existing profile, founder, draft and event data; accepted test sends are not described as confirmed delivery.
- Preserved matching, email-generation and SMTP logic and existing authentication and mutation paths. Responsive navigation, focus styles, evidence gaps, contact verification labels and separate intended/test-recipient displays remain visible.
- Verification: TypeScript, ESLint, 51 automated tests and the production build passed; the separately enabled Neon outreach test passed and cleaned up its temporary records. Public landing and sign-in were visually checked at desktop and mobile widths. Read-only authenticated route checks returned 200 for dashboard, discovery, onboarding, profile, outreach, founder detail and an existing composer, and anonymous protected requests redirected to login. No test emails were sent in this phase. Authenticated pages were not visually inspected in the isolated browser session.

## Email sender identity correction (2026-12-07)

- Made Groq's context explicit: the confirmed profile is the sender, the selected founder is the recipient, and company facts and matching evidence are separate. The prompt requires the job seeker's first-person voice, founder greeting and sender signature; it prohibits unsupported hiring, company-stack, familiarity and shared-history claims.
- Added conservative checks for reversed greeting, signature and first-person founder identity, plus common unsupported hiring and stack claims. Invalid AI responses fall back to the correctly addressed deterministic template. These checks are heuristics and cannot prove every generated statement; manual review remains required.
- Regeneration now invalidates review even when generated text is unchanged, while keeping the draft's founder and refreshed profile context. The opt-in Neon regression test verified this behavior and removed its temporary draft and events.
- Live Groq returned HTTP 200; one response produced AI content that passed identity and claim checks, while other responses safely fell back to the template (including the final check after tightening validation). The live checks did not save or send email. The full automated suite passed 49 tests, the latest focused generation/validation run passed 23 tests, and the opt-in Neon test separately passed; TypeScript and ESLint passed.

## Matching quality follow-up (2026-12-07)

- Added profile preference prompts, conservative aliases (including distinct C/C++/C#), sourced hiring-area handling, source-supported company interest alignment and explicit missing-evidence explanations. Company evidence already used for industry cannot score again in interests; scoring weights remain unchanged. Current schema has no structured hiring areas, and a general description or careers URL is not treated as one.
- Read-only recalculation against the existing confirmed profile: 27 founders, minimum 0, maximum 6, average 1.70, 18 zero-score founders. Eight founders earn 5 from sourced company-industry alignment; one earns 6 from two shared skills. The profile still has no preferred roles or industries and was not modified. Many curated startup tags lack explicit field-level source support and therefore cannot contribute to company-interest alignment.
- Matching tests, TypeScript and ESLint passed. No seed records, profile data or dependencies were changed in this follow-up.

## Phases 6–7 — Composer and restricted outreach (2026-12-07)

- Added authenticated draft APIs and responsive composer/tracker screens, linked from discovery and founder profiles. Generation uses confirmed profile data, sourced founder/startup facts and deterministic match evidence; Groq output is bounded and Zod-validated, with conservative unsupported-claim checks and an honest deterministic-template fallback. Users can write manually, edit, regenerate and review drafts even without a founder email. Review the content carefully: automated checks cannot prove every AI claim is true.
- Saved edits atomically invalidate prior review. SMTP test sending requires a reviewed draft, server-configured allow-list and secure Gmail SMTP configuration; the selected test address is server-resolved and checked against every known founder address. The founder recipient is never used as the SMTP envelope recipient. Authentication, origin checks, validation, rate limits and header protection apply. Simulation is separately labelled and never contacts SMTP.
- Implemented reservation-first idempotency with immutable message snapshots, linked accepted/failed/unknown events, no automatic retry of uncertain outcomes, manual reply/follow-up entries, archive, and chronological history. SMTP acceptance is not represented as delivery. A pending reservation blocks archiving.
- Neon verification covered creation, edits, review and invalidation, concurrent duplicate simulation requests, reply/follow-up entries and archiving; the temporary draft and events were removed. Production-server smoke checks returned 200 for authenticated discovery, tracker and outreach API; an unauthenticated request returned 401 and a cross-origin mutation returned 403. No external email was sent. Mocked tests cover SMTP outcomes and allow-list behavior. The optional Neon test is explicitly opt-in.
- `SMTP_HOST` and `SMTP_PORT` are configured locally; `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` and `TEST_EMAIL_ALLOWLIST` are missing. Genuine test sending requires those values in `.env.local`, with `SMTP_PORT=465`, an eligible Gmail app password, and a test inbox belonging to the operator. Live Gmail SMTP eligibility, actual test acceptance/delivery and Vercel compatibility remain unverified. Groq email generation was not live-tested in this batch; the deterministic fallback was verified.
- Automated verification: 35 tests passed (one opt-in Neon test separately passed), TypeScript and ESLint passed, and the production build passed. An initial concurrent build ran out of memory; a later sandboxed build hit Windows EPERM in build output, and an outside-sandbox rerun passed. Existing four moderate development dependency audit findings remain; no forced upgrade was applied.

## Contact-first enrichment (2026-12-07)

- Added seven sourced founder contacts and companies from public founder websites, YC, Wellfound, professional hiring posts and public collaboration introductions. The dataset now has **18 companies, 27 founders, 8 public unverified contacts, 0 inferred, 0 independently verified, 19 unavailable**. Before enrichment there were 11 companies, 20 founders and 2 public addresses; a historical purpose-specific privacy-policy address was cleared, leaving one suitable existing contact. Public invitations vary in scope and older hiring posts do not establish a current vacancy.
- Syntax validation and DNS MX checks were performed; no mailbox probing, founder emails or paid services. Every contact remains unverified. Source URLs, field support and access dates are in seed data; DATA_SOURCING.md records methods, limitations and illustrative cost assumptions.
- Neon seed ran twice: 11 → 18 companies and 20 → 27 founders; all original IDs preserved, profile/draft/event fingerprints unchanged, no duplicate founder keys, and the second run matched the first in IDs and row fingerprints. Seed validation now supports explicitly clearing a stale address and its metadata. All 22 tests, TypeScript and ESLint passed. Temporary verification scripts were removed.
- Remaining: the 10–15 new-contact target was not reached without lowering evidence standards; some records have limited background, public invitations may age, and no mailbox was independently verified. Actual tool cost ₹0; estimated research effort for 1,000 attempts is 83–167 hours under the stated unmeasured assumptions.

## Phase 3 sourcing follow-up (2026-12-07)

- Reviewed the 11 companies and 20 founders with public company, university, filing and search sources; corrected Postman education and roles, Girish Mathrubootham's title and education, Kiran Jonnalagadda's co-founder role and Dream11's outdated description. Removed unsupported skill/interest lists from 15 founders. Some older sources were inaccessible and further field-level audit remains necessary.
- Found two public professional emails, zero inferred and zero independently mailbox-verified; 18 remain unavailable. Both contacts are unverified; one is from a historical privacy policy, and DNS MX confirms domain routing only. No founder was emailed or probed. Actual paid cost ₹0; assumptions and labor estimate are recorded in DATA_SOURCING.md.
- Updated seed validation and explicit audited-field updates to sync corrections without resetting tables or overwriting unrelated user data. Seed run twice with ID/count and user-data fingerprints checked; 11 companies, 20 founders and existing profile remained stable, and seeded content converged on the second run. Focused validation tests passed.

## Phases 4–5 — Profile and discovery (2026-12-07)

Follow-up verification: implemented the five-point education-family rule (conservative explicit IIT, IIM, NIT and BITS families; matching field required), snake_case profile API contracts and discovery pagination. The specification does not enumerate institution families, so other families score zero unless exact institutions match. Against Neon, an isolated temporary profile was created, read, confirmed, edited and deleted; ranked results, pagination and founder detail navigation were verified with the 20 seeded founders. Cleanup was verified. Focused tests, TypeScript, ESLint and production build passed. Groq remains unconfigured and live extraction unverified.

`npm audit` reports four moderate package entries on a single development-tool dependency path: `drizzle-kit` → `@esbuild-kit/esm-loader` → `@esbuild-kit/core-utils` → vulnerable `esbuild` (GHSA-67mh-4wv8-2f99). `npm audit --omit=dev` reports zero vulnerabilities. The advisory affects the esbuild development server, not the deployed application runtime. npm proposes a breaking downgrade of drizzle-kit; no forced change was applied. Reassess a compatible upstream fix or a carefully tested dependency override later.

- Added protected manual profile editing, confirmation and deletion; optional in-memory PDF extraction with unpdf, bounded Groq requests, Zod validation and editable review. Manual entry remains available when Groq is missing or fails. PDFs are not stored.
- Added protected founder list/detail APIs and responsive discovery and founder pages using the existing Neon founder/startup records. Matching uses deterministic weighted evidence, with search, industry, location and stage filters; scores and reasons are computed at request time. Founder email availability is shown honestly and the future composer is disabled.
- Added matching and profile-validation tests. TypeScript, ESLint and 14 unit tests passed. Production build passed using Next.js's documented Turbopack worker-thread setting after the default worker connection was blocked locally.
- `GROQ_API_KEY` and `GROQ_MODEL` are absent locally; Groq extraction and live provider/model compatibility remain unverified (D-107). End-to-end database/UI and PDF-to-Groq testing remain outstanding. The dataset has 11 startups and 20 founders, and founder email addresses are unavailable. Email composition and sending remain Phase 6+.
- Installing the approved `unpdf` dependency reported four moderate dependency audit findings; no automatic breaking audit fix was applied.

| Stage | Status |
|-------|--------|
| Assignment brief analysed | ✅ Done (`reference/ASSIGNMENT_BRIEF.pdf`, all 5 pages) |
| Requirements analysis presented & approved | ✅ Done (corrections incorporated) |
| Major technology selections approved | ✅ Done (D-017…D-023 in DECISIONS.md — Next.js/TS, Tailwind + shadcn/ui + Lucide, Neon Postgres + Drizzle, Zod, Groq free-tier API, unpdf, Nodemailer + Gmail SMTP, Vercel, npm). Production authentication and a local genuine restricted SMTP test are user-reported as working; production SMTP compatibility is not independently confirmed. |
| Database design | ✅ Five tables approved (`profiles`, `startups`, `founders`, `email_drafts`, `outreach_events` — D-024) + one approved infrastructure table (`rate_limits` — D-031) |
| `docs/DATABASE_SCHEMA.md` | ✅ **Finalised** — review items R-1…R-6, R-8…R-10 resolved and applied (D-025); amended 2026-12-06 with `rate_limits` (§4.6, D-031); R-7 remains open (external service verification) |
| UI design references | ✅ Nine design references selected |
| Product specification | ✅ **Approved & documented** (`docs/PRODUCT_SPEC.md` — D-026: routes, journeys, screen requirements, MVP boundaries, priorities) |
| UI/UX specification | ✅ **Approved & documented** (`docs/UI_UX.md` — D-027: design system, reference adaptations, screen layouts) |
| Architecture specification | ✅ **Approved & documented** (`docs/ARCHITECTURE.md` — D-028: modular monolith, folder structure, data flows, deployment) |
| API specification | ✅ **Approved & documented** (`docs/API_SPEC.md` — D-029: 19 endpoints, envelopes, status codes, send idempotency contract) |
| Security specification | ✅ **Approved & documented** (`docs/SECURITY.md` — D-030: auth/sessions, rate limiting, resume/AI/email security, secrets, checklist; `rate_limits` table **approved** — D-031) |
| Data sourcing specification | ✅ **Approved & documented** (`docs/DATA_SOURCING.md` — D-032: targets, curation strategy, evidence rules, seed design, email-discovery workflow, cost methodology) |
| AI strategy specification | ✅ **Approved & documented** (`docs/AI_STRATEGY.md` — D-033: Groq limited to extraction + generation; deterministic matching weights 30/25/20/10/10/5 = 100; template fallback) |
| Email strategy specification | ✅ **Approved & documented** (`docs/EMAIL_STRATEGY.md` — D-034: content rules, draft lifecycle, Gmail SMTP transport, restricted sending with reservation-first idempotency, honest tracking) |
| `docs/REQUIREMENTS.md` | ✅ Created — explicit vs. approved vs. optional requirements, constraints, evaluation criteria, deliverables |
| `docs/IMPLEMENTATION_PLAN.md` | ✅ **Created** — 10 sequential phases (Foundation → Submission) with tasks, dependencies, acceptance criteria and definition of done; working end-to-end journey prioritised before polish |
| `docs/TESTING.md` | ✅ **Created** — testing strategy: automated unit/integration tests for critical logic, manual E2E checklist, separate external-service verification (D-107); never test-send to real founders |
| `docs/DECISIONS.md` | ✅ Updated — 34 approved decisions (D-001…D-034), D-101…D-106 resolved, 1 open item (D-107 — service verification); rate-limit storage resolved by D-031; planning-phase completion recorded in change log |
| `docs/PROGRESS.md` | ✅ Updated (this file) |
| Architecture proposal | ✅ Superseded — stack/AI/schema/transport decisions approved 2026-12-05 (D-017…D-025); schema spec finalised |
| Data sourcing (20 Indian startups) | ⏳ 18 companies and 27 founders collected; 8 public unverified founder contacts. Further source verification remains; 20-company target not reached. |
| Implementation (vertical slices) | ✅ Phases 1–7 implemented; restricted SMTP test requires local credentials and an operator-owned test inbox. |
| Methodology doc (Google Doc) | ⏳ [Markdown draft](METHODOLOGY.md) ready; separate public Google Doc not yet created or verified. |
| Submission (Tally form, deadline 2026-12-07 18:00 IST) | ⏳ Not submitted in this documentation pass. |

## Open Items (must be resolved before the relevant implementation slice)

From DECISIONS.md / DATABASE_SCHEMA.md:
- D-107 / R-7: Groq extraction/discovery, production authentication and local restricted SMTP test delivery have been reported as working. Provider limits, costs and production Vercel SMTP behavior are not independently verified in this documentation pass. All other database review items (R-1…R-6, R-8…R-10) were resolved in D-025.

## Database/Tooling Policy (confirmed 2026-12-06)

- **Docker is not used and must not be introduced** — no Docker Desktop, containers, Dockerfiles or compose files; the approved database provider is **Neon PostgreSQL** (external, managed; D-018/D-019). No local PostgreSQL was configured and no database integration tests run during foundation setup (per `docs/TESTING.md`: automated tests mock external services; real-DB checks belong to D-107 verification later).
- Drizzle (`drizzle.config.ts`, `drizzle/0000_phase2_schema.sql`, `src/db/schema/`) points at `DATABASE_URL_UNPOOLED ?? DATABASE_URL` (Neon connection strings) — no local database, no Docker.

## Phase 1 — Foundation Setup (completed 2026-12-06)

**Installed versions** (Node.js 22.13.0, npm 11.2.0):

| Package | Version | Engine check |
|---------|---------|--------------|
| next / eslint-config-next | 16.5.0 | node ≥ 20.9.0 ✅ |
| react / react-dom | 19.3.1 | ✅ |
| eslint | 10.16.0 | `^20.19.0 \|\| ^22.13.0 \|\| >=24` — satisfied at exactly 22.13.0 ✅ |
| tailwindcss | 4.3.3 (+ `@tailwindcss/turbopack` 4.3.3, Turbopack CSS loader in `next.config.ts`) | ✅ |
| typescript | 5.9.3 | node ≥ 14.17 ✅ |
| zod | ^4.6.7 | ✅ |
| lucide-react | ^1.88.0 | ✅ |
| shadcn/ui | CLI 4.24.1, style `radix-vega` (stable preset; new CLI: `radix-ui`, `cn`, `class-variance-authority`, `tw-animate-css`, `shadcn` runtime) | ✅ |

**Extraneous packages** (`@emnapi/runtime`, `@img/sharp-wasm32`, `tslib` reported by `npm ls`): transitive dependencies of `radix-ui`/`shadcn` and optional platform binaries (sharp wasm32). Left in place — removal unnecessary and they resolve at install time on a fresh `npm install`.

**Foundation changes:**
- `components.json` created (shadcn/ui, radix-vega style, `@/components/ui` + `@/lib/utils` aliases, lucide icons).
- `src/lib/utils.ts` (`cn` helper) and `src/app/globals.css` (shadcn token layer) added by `shadcn init`.
- `src/app/globals.css` themed per `docs/UI_UX.md` §3: light mode only, page background `#F8FAFC`, white cards, slate-200 borders, primary violet `#7C3AED` (5.7:1 contrast with white text — WCAG AA), violet focus ring, success/warning/danger/info tokens (green/amber/red/blue 600). Dark tokens retained from the vega base but the `dark` class is never applied (light mode only for MVP).
- `src/app/layout.tsx`: Geist + Geist Mono wired to `--font-sans` / `--font-mono` (scaffold default Inter removed); metadata set to FounderReach.
- `.gitignore` unchanged (all original rules preserved).

**Verification results:**
- `npx tsc --noEmit` — ✅ no errors (re-run 2026-12-06 after Drizzle/schema additions: clean).
- `npm run lint` (ESLint 10 + eslint-config-next 16) — ✅ no errors (re-run 2026-12-06: clean, including `drizzle.config.ts` and `src/db/schema/`).
- `npm run build` (Next.js 16.5.0, Turbopack) — ✅ compiled, TypeScript passed, static pages generated (re-run 2026-12-06: pass).
- Dev server smoke test — ✅ HTTP 200 at `/`, all 31 page assets loaded (0 broken), no console errors (re-run 2026-12-06 on port 3100: pass).
- No compatibility issues found; no dependency version changes needed for Node.js 22.13.0.

**Not done in this batch (by design):** Neon/Drizzle, auth, Groq, Gmail SMTP, business screens; external-service verification (D-107 / R-7 still open).

## Phase 2 — Database and authentication (completed 2026-12-06)

**Environment setup:**
- `.env.local` (git-ignored) configured with `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `APP_PASSWORD`, `SESSION_SECRET`, `APP_URL`; Groq/SMTP variables left unset (optional for Phase 2). Fixed a malformed `DATABASE_URL_UNPOOLED==` line (double equals) discovered during migration.

**Database connectivity and migration:**
- Neon PostgreSQL connectivity verified with a read-only `SELECT 1` query (`scripts/db-check.ts`).
- Confirmed only the corrected `0000_phase2_schema.sql` exists and matches `drizzle/meta/_journal.json`.
- The official `drizzle-orm/neon-serverless/migrator` fails on the Neon serverless driver (opaque "Failed query: CREATE SCHEMA" error despite CREATE SCHEMA working via direct query), so the migration is applied by `scripts/db-apply-direct.ts`, which executes each `--> statement-breakpoint`-separated statement via the `neon()` query function. **All statements applied successfully (idempotent DDL).**
- Verified via `scripts/db-verify.ts`: all six tables (`profiles`, `startups`, `founders`, `email_drafts`, `outreach_events`, `rate_limits`), all seven enums, and the indexes/constraints exist ✅
- `package.json` scripts added: `db:migrate`, `db:check`, `db:verify`, `db:push`, `db:studio`.

**Shared Drizzle client:**
- `src/db/index.ts`: `@neondatabase/serverless` `Pool` (pooled, transaction-capable HTTP driver) + `drizzle-orm/neon-serverless` `drizzle(pool, { schema })`, lazy singletons, typed as `NeonDatabase<typeof schema>`. Transactions supported (Drizzle `db.transaction()` maps to Neon's transaction) per ARCHITECTURE.md §6.

**Environment validation:**
- `src/lib/env.ts`: centralized server-only Zod validation — `DATABASE_URL` required always; `DATABASE_URL_UNPOOLED`, `APP_PASSWORD` (min length), `SESSION_SECRET` (≥32 chars), `APP_URL`, Groq/SMTP and rate-limit vars optional per the spec; empty strings treated as unset; error messages list variable NAMES only, never values. `parseEnv(source)` accepts an explicit env object for tests.

**Authentication and sessions (SECURITY.md §1):**
- `src/server/auth/session.ts`: single-user `APP_PASSWORD`; HMAC-SHA256 signed stateless session (`base64url(payload).sig`, payload = issued-at), 24 h expiry, constant-time comparison (`timingSafeEqual` on fixed-length hashes for the password; signature check length-guarded + `timingSafeEqual`).
- Cookie: `fr_session` — `HttpOnly`, `SameSite=Lax`, `Secure` in production (`src/server/auth/cookie.ts` centralises the flags).
- `POST /api/auth/login` (`src/app/api/auth/login/route.ts`): origin check → rate limit → Zod body validation → constant-time password check → session cookie; generic failure message; 503 with secure local setup instructions when `APP_PASSWORD`/`SESSION_SECRET` missing (never prints secrets).
- `POST /api/auth/logout` (`src/app/api/auth/logout/route.ts`): origin check + valid session required; clears the cookie.
- Server-side guards: `src/server/auth/guard.ts` (`requireSession()` for API routes) + `src/app/dashboard/page.tsx` (server component redirect).
- CSRF/origin protection: `src/server/auth/origin.ts` — every non-GET checks `Origin`/`Referer` against the request origin and configured `APP_URL`.

**Rate limiting (SECURITY.md §3, D-031):**
- `src/server/auth/rate-limit.ts`: atomic fixed-window upsert on the existing `rate_limits` table (single parameterised `INSERT ... ON CONFLICT ... RETURNING` statement — race-free across serverless instances, no Redis); login-specific (per hashed peer key, `src/server/auth/client-key.ts` SHA-256 peppered) + global cap; HTTP 429 + `Retry-After`; opportunistic expired-row cleanup via the `expires_at` index.

**Login interface and navigation:**
- `src/app/(auth)/login/page.tsx`: centred card per UI_UX.md §4 — Geist typography, violet primary, Lucide icons, shadcn/ui components (`Button`, `Input`, `Label`, `Card` added to `src/components/ui/`), loading state, inline validation, `role="alert"` errors, useful messages per status code, accessible labels/aria.
- `src/proxy.ts` (Next.js 16 renamed `middleware.ts` → `proxy.ts`): redirects unauthenticated users away from protected pages (`/dashboard` etc.) to `/login?next=…` and authenticated users away from `/login` to `/dashboard`; validates the session HMAC in the edge runtime with Web Crypto.
- `src/app/(dashboard)/dashboard/page.tsx` + `logout-button.tsx`: minimal protected destination (sign-in confirmation + sign-out only — no business features).

**Tests and verification:**
- `vitest.config.ts` + `vite-tsconfig-paths` (dev dependency) for `@/` alias support; `tsx` (dev) for the DB scripts.
- `src/server/auth/__tests__/session.test.ts` (sign/verify round-trip, tampered token, 24 h expiry, empty token, password check) and `src/server/auth/__tests__/rate-limit.test.ts` (allowed within limit, defaults) — all pass ✅
- `npx tsc --noEmit` ✅ · `npm run lint` ✅ · `npx vitest run` ✅ 8/8 · `npm run build` ✅ (routes: `/`, `/login`, `/dashboard`, `/api/auth/login`, `/api/auth/logout`, proxy).

**Remaining limitations:**
- D-107 external-service verification still open (Groq, Gmail SMTP, Vercel) — required before Phases 4–7 depend on them.
- `drizzle-kit push` requires a TTY for its diff prompt — not used; migrations go through `db:migrate`.
- No repository layer yet (per-plan Phase 4+); `getDb()` is the only DB entry point.

## Next Steps (in order)

Per `docs/IMPLEMENTATION_PLAN.md`:

1. **Submission document**: copy the prepared methodology into a separate Google Doc and make it accessible to anyone with the link.
2. **Submission form**: verify the tool, repository and document links; supply the requested personal details and actual hours; submit the assignment. Do not claim submission before it is actually completed.
3. **Later maintenance**: recheck sources and provider limits, and investigate production Vercel SMTP compatibility if needed. The internal 20-company target remains unmet; quality takes precedence over adding unsupported records.

## Working Agreements

- Spec-driven: requirements and architecture approved before code (D-015).
- Small, testable vertical slices; tests run after each slice.
- No secrets in Git; no scraping against site rules; no real sends to founders.
- Nothing in this repo is committed unless the user asks.

## Risks / Watch-items

- **Deadline is tight** (2026-12-05 → 2026-12-07 18:00 IST) — Phase 1–2 done 2026-12-06; ~1.5 days remain for Phases 3–10. Keep scope to the 5 core flows + database note.
- **D-102/D-104 interaction**: whichever AI/transport choices are made must not force secrets into the repo or paid spend; document costs for the methodology doc as they are chosen.
- **Mapped inaccessible** (paywall) — assignment brief is the sole reference for product shape; UI direction must stay original (D-013); nine UI design references selected as direction only (not copied).
- **Unverified services** (D-107): Groq/Gmail SMTP/Vercel assumptions must be confirmed before implementation slices depend on them — failure modes: extraction quality, SMTP restrictions, function-duration limits.
- **Rate-limit storage — resolved** (D-031): the `rate_limits` infrastructure table is approved (`docs/DATABASE_SCHEMA.md` §4.6); implement per the spec during the auth slice.
- **Schema finalised** (D-025, amended D-031): R-1…R-6, R-8…R-10 resolved and applied to `docs/DATABASE_SCHEMA.md`; R-7 (external service verification) remains open — verification scheduled for foundation setup.
