# FounderReach — Progress

Last updated: 2026-12-06

## Current Status

**Phase: Planning complete (pre-implementation). No application code, no dependencies, no framework initialised.**

| Stage | Status |
|-------|--------|
| Assignment brief analysed | ✅ Done (`reference/ASSIGNMENT_BRIEF.pdf`, all 5 pages) |
| Requirements analysis presented & approved | ✅ Done (corrections incorporated) |
| Major technology selections approved | ✅ Done (D-017…D-023 in DECISIONS.md — Next.js/TS, Tailwind + shadcn/ui + Lucide, Neon Postgres + Drizzle, Zod, Groq free-tier API, unpdf, Nodemailer + Gmail SMTP, Vercel, npm; exact Groq model availability, Gmail SMTP eligibility and Vercel compatibility remain **unverified** — D-107) |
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
| Data sourcing (20 Indian startups) | ⏳ **Not started** — specification approved (`docs/DATA_SOURCING.md`, D-032); no records collected yet |
| Implementation (vertical slices) | ⏳ **Not started** — no application code exists; plan documented in `docs/IMPLEMENTATION_PLAN.md` |
| Methodology doc (Google Doc) | ⏳ Not started |
| Submission (Tally form, deadline 2026-12-07 18:00 IST) | ⏳ Not started |

## Open Items (must be resolved before the relevant implementation slice)

From DECISIONS.md / DATABASE_SCHEMA.md:
- D-107 / R-7: Verification of approved external services — Groq model availability and free-tier limits, Gmail SMTP and app-password eligibility, Vercel runtime/processing limits/SMTP compatibility, and compatibility with the existing local Node.js version. All other review items (R-1…R-6, R-8…R-10) are resolved (D-025).

## Next Steps (in order)

Per `docs/IMPLEMENTATION_PLAN.md`:

1. **Phase 1 — Foundation**: verify local Node.js compatibility; initialise Next.js/TypeScript/Tailwind/shadcn-ui; env validation; verify Neon, Groq, Gmail SMTP and Vercel under D-107. **Not started.**
2. **Phase 2 — Database and authentication**: six tables + enums, Drizzle migrations, connection/repositories, session auth, rate limiting. **Not started.**
3. **Phase 3 — Dataset**: research, evidence, validated JSON seeds, idempotent ingestion, quality checks (research may run in parallel with Phases 4–6). **Not started.**
4. **Phases 4–7**: profile/onboarding, discovery, composer, test sending/outreach. **Not started.**
5. **Phases 8–10**: UI completion, testing/deployment, submission (README, methodology Doc with the required headings, verified links). **Not started.**

## Working Agreements

- Spec-driven: requirements and architecture approved before code (D-015).
- Small, testable vertical slices; tests run after each slice.
- No secrets in Git; no scraping against site rules; no real sends to founders.
- Nothing in this repo is committed unless the user asks.

## Risks / Watch-items

- **Deadline is tight** (2 days from 2026-12-05 to 2026-12-07 18:00 IST) — keep scope to the 5 core flows + database note; brownie-point features only if time remains.
- **D-102/D-104 interaction**: whichever AI/transport choices are made must not force secrets into the repo or paid spend; document costs for the methodology doc as they are chosen.
- **Mapped inaccessible** (paywall) — assignment brief is the sole reference for product shape; UI direction must stay original (D-013); nine UI design references selected as direction only (not copied).
- **Unverified services** (D-107): Groq/Gmail SMTP/Vercel assumptions must be confirmed before implementation slices depend on them — failure modes: extraction quality, SMTP restrictions, function-duration limits.
- **Rate-limit storage — resolved** (D-031): the `rate_limits` infrastructure table is approved (`docs/DATABASE_SCHEMA.md` §4.6); implement per the spec during the auth slice.
- **Schema finalised** (D-025, amended D-031): R-1…R-6, R-8…R-10 resolved and applied to `docs/DATABASE_SCHEMA.md`; R-7 (external service verification) remains open — verification scheduled for foundation setup.