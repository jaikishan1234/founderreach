# FounderReach — Product Specification

Status: **Approved product specification (2026-12-06).** Companion to `docs/REQUIREMENTS.md` (why), `docs/DECISIONS.md` (decisions), `docs/DATABASE_SCHEMA.md` (data), `docs/UI_UX.md` (design). This document defines what the product does, screen by screen. No application code exists yet.

---

## 1. Product definition

FounderReach is a personalised founder discovery and cold-email outreach platform for job seekers targeting Indian startups. It helps a single user build a professional profile, discover curated Indian-startup founders matched to their background, generate grounded personalised outreach emails, review them, and run restricted test sends — with honest tracking throughout.

**Primary user journey:**

```
Profile creation → Profile confirmation → Founder discovery → Founder profile
→ Personalised email generation → Manual review → Restricted test send → Outreach tracking
```

**Hard product rules (from approved decisions; enforced everywhere):**
- Only a confirmed profile feeds matching (D-007).
- Recommendations come only from the curated database; scores are deterministic, explainable, never stored on founders (D-008, D-005).
- Emails cite only actual user + founder facts; missing information is never fabricated (D-009).
- Review and edit are mandatory before any send action (D-010). Editing reviewed content resets approval (R-8).
- Sends go only to configured test recipients; real founder sends never happen (R-C2, D-011).
- Simulated sends are always labelled and never counted as genuine (R-3). SMTP acceptance is never described as confirmed delivery (D-016).
- No open-rate/click-rate analytics, no automated follow-ups, no mass sending.

## 2. Routes and access

| Route | Screen | Access |
|-------|--------|--------|
| `/` | Redirect | Public → `/login`; authenticated without confirmed profile → `/onboarding`; authenticated with confirmed profile → `/dashboard` |
| `/login` | Access page | Public |
| `/onboarding` | Resume upload / manual profile | Session required |
| `/dashboard` | Overview | Session + confirmed profile (else redirect `/onboarding`) |
| `/discover` | Ranked recommendations | Session + confirmed profile |
| `/founders/[id]` | Founder profile | Session; unknown id → 404 |
| `/outreach` | Drafts + activity tracker | Session |
| `/outreach/[id]` | Email editor / composer | Session; unknown id → 404 |
| `/profile` | View/edit profile | Session |

**Navigation rules:**
- Every protected page and API performs a server-side session check (R-4); a failed check redirects to `/login` with the original destination preserved where practical.
- Authenticated users never see `/login`; it redirects to `/` resolution.
- Sidebar (desktop, collapsible) and mobile navigation show: Dashboard, Discover, Outreach, My profile. Onboarding is reached via the profile-confirmation prompt, not the sidebar.
- Drafts are reachable from `/outreach` rows, founder profiles ("Generate Email"), and the dashboard ("Manage drafts").

## 3. Main journeys

1. **First-run:** login → upload resume or fill profile manually → review extracted/entered facts → confirm profile → land on dashboard.
2. **Discovery:** dashboard → Discover → search/filter → scan ranked cards → open founder profile → Generate Email.
3. **Compose & test send:** composer → (regenerate/edit) → Mark Reviewed → Send Test Email → honest outcome → events recorded.
4. **Follow-up:** Outreach → find draft → view event history → record reply/follow-up manually → archive when done.
5. **Maintenance:** Profile → edit confirmed fields → validation → matching recalculated from the new confirmed data.

## 4. Screen requirements

### 4.1 Access (`/login`)
- Single shared access password (environment-based, R-4); no username, no registration form, no "forgot password".
- Invalid password → inline error ("Incorrect password"); no hint about whether the password exists.
- Login is rate-limited server-side; repeated failures show a cooldown message.
- On success: signed, expiring, HttpOnly session cookie; redirect to `/` resolution.
- Session expiry on a protected page → redirect to `/login`; after re-login, return to the original page where feasible.

### 4.2 Onboarding (`/onboarding`)
- Two entry paths, both explicit: **upload a single text-based PDF resume** (unpdf, D-021) or **enter the profile manually**.
- Upload path: drag-and-drop or file picker; accept only PDF; client- and server-side validation of type/size; show extraction progress states (uploaded → extracting → done/failed).
- Extraction failure (scanned PDF, AI error, empty text) → clear error message and an explicit "Enter manually instead" fallback (F1-AC3). The user never gets stuck.
- Extracted facts are presented as an **editable review form** (education, experience, skills, interests, preferred roles, preferred industries, plus name/email/headline/location) — nothing becomes confirmed until the user submits the confirmation step (D-007).
- Explicit confirmation control ("Confirm profile"); after confirmation, redirect to `/dashboard`. `confirmed_at` is set once.
- The uploaded PDF is processed in memory only and **never permanently stored** (D-021 / schema §4.1).
- Validation: required fields (name, email), normalised email (trim, lowercase), unique email; inline field errors.
- If an unconfirmed profile exists, `/onboarding` shows the review form again; a confirmed profile visiting `/onboarding` sees current data with an edit path to `/profile`.

### 4.3 Dashboard (`/dashboard`)
- Profile status card: confirmed / unconfirmed; if unconfirmed, a prominent "Complete your profile" action linking to `/onboarding`.
- Counts: available founders in the curated dataset; saved drafts; genuine test-send activity (count of `send_accepted` + `send_unknown`/`send_failed` test events is stated honestly — accepted ≠ delivered, per D-016).
- Recent outreach activity: latest events across drafts (type, draft, time), with a link to `/outreach`.
- Quick actions: "Discover founders" → `/discover`; "Manage drafts" → `/outreach`.
- **No fabricated analytics**: no charts implying open/reply rates, no invented trends. Empty states for a fresh user ("No drafts yet — discover founders to get started").

### 4.4 Founder discovery (`/discover`)
- Deterministic ranked recommendations from the confirmed profile (D-008): ranked by transparent weighted score, computed at query time.
- Search: founder name, startup name, and relevant keywords (matched against stored fields only — no fuzzy magic, no live scraping).
- Filters: industry, preferred-role relevance, and other available founder/startup attributes (e.g. location, stage) — only filters the data actually supports.
- Founder cards: name, role, startup, match score, and 2–3 concise match reasons derived from the real scoring factors (e.g. shared industry, overlapping skills). Actions: **View Profile**, **Generate Email**.
- "Generate Email" from a card creates (or navigates to) a draft for that founder — the composer flow is identical from either entry.
- States: loading skeletons; empty (no confirmed profile → prompt); no-match (filters too narrow → "clear filters" action); error (data fetch failed → retry).
- Missing founder information is shown as missing; recommendations never invent reasons.

### 4.5 Founder profile (`/founders/[id]`)
- Identity: name, role, headline, avatar (if available), location, startup link.
- Startup overview: description, industry, stage, size, website (from the `startups` record).
- Professional background: education, experience, skills, interests — each section shown only when data exists; otherwise a neutral "Not available in our curated record" line (F3-AC2).
- **Why You Match**: genuine commonalities between the confirmed profile and this founder (shared education institutions/companies, overlapping skills/interests/industries), derived from the same scoring factors — never invented (D-009).
- Source links: the record's `source_urls`, presented as supporting references.
- Email block: availability, source type (`email_source_type`), verification status (`email_verification_status`, with the honest caveat per D-016 that verification is a heuristic). If no email is stored: say so plainly.
- Action: **Generate Email** → composer.
- 404 for unknown/invalid ids; loading skeleton while fetching.

### 4.6 Email composer (`/outreach/[id]`)
- Header: intended founder (name, startup, their email on the draft) clearly separated from the **actual permitted test recipient** (configured address) — the two are visually distinct (D-011).
- **Generate**: personalised subject + body via Groq (D-019), grounded strictly in profile + founder facts (D-009); template fallback when Groq is unavailable or errors (generation method recorded: `ai` | `template` | `manual`).
- Editable subject and body (subject capped at 255 chars per schema). Editing a reviewed draft **atomically resets status to `draft`**, clears `reviewed_at`, records `draft_edited` (R-8).
- Personalisation context panel: the genuine facts/score used for this draft (from `personalisation_context`) so the user can verify grounding.
- Actions: **Save Draft** · **Regenerate** (discards current edits — confirm first) · **Mark Reviewed** (sets `reviewed`, records `draft_reviewed`) · **Send Test Email**.
- Send Test Email is only enabled when status is `reviewed`. The UI states the recipient is a test address, not the founder.
- Send outcomes are recorded per the approved idempotency rules (`docs/DATABASE_SCHEMA.md` §11): one reservation + at most one outcome per logical request; the client reuses the same idempotency key on retry; uncertain outcomes (`send_unknown`) are shown as "Outcome unknown — not resent automatically" and never auto-retried.
- Honest status language: pending → "Sending…"; accepted → "Accepted by SMTP (not confirmed delivered)"; failed → error message with retry as a *new* explicit request; uncertain → as above; simulated → "Simulated — no email was sent" (R-3).
- Loading states for generate/send; inline errors for AI/SMTP failures; success toast after save/review.

### 4.7 Outreach tracker (`/outreach`)
- Searchable table of drafts: founder, startup, subject, draft status, last activity time.
- Filters: by status (`draft`, `reviewed`, `archived` by default view; archived toggle).
- Row actions: view/edit (→ composer), archive (records `archived`), restore from archived.
- Detail view: chronological event history per draft (append-only; each event with type, timestamp, and — for send events — mode `test`/`simulated`, actual recipient, error info where present).
- Manual recording: **Record reply** and **Record follow-up** (notes field) — the only reply/follow-up mechanism in MVP (D-012; O-4 deferred).
- Status badges always distinguish test vs simulated sends; SMTP acceptance is labelled as acceptance, never delivery; no open/click metrics anywhere.
- States: empty ("No drafts yet"), filtered-empty, loading, error.

### 4.8 My profile (`/profile`)
- View all confirmed professional information; edit any field with the same validation rules as onboarding (required name/email, normalised unique email, structured lists editable).
- Save updates `profiles`; the app recalculates matching from the current confirmed information (scores are computed at query time, so discovery reflects edits immediately — D-008).
- **Delete profile**: explicit, destructive action with a confirmation step explaining the cascade (drafts and their events are deleted per approved R-1/R-9 privacy rules) and requiring an explicit confirm; after deletion the user returns to `/onboarding`.
- Confirmation status shown; no second "confirm" step needed for ordinary edits (profile stays confirmed), but the user can re-review before major changes if they choose.

## 5. Cross-cutting behaviour

- **Validation & recovery:** all mutations validated server-side with Zod (D-018); client shows inline field errors; network/server failures show retry actions, never silent loss of edits (composer keeps content in the form state).
- **State vocabulary** (UI): loading · empty · no-match · success · error · uncertain (sends only). Every screen above must define at least loading + error; empty states where a list can be empty.
- **Honesty rules:** never fabricate data, reasons, scores, deliveries or analytics; label heuristics (email verification) and unknowns (`send_unknown`) as such.
- **Session security:** signed expiring cookies, server-side checks, login rate limiting, CSRF protection on mutations (R-4); full spec deferred to SECURITY.md.

## 6. MVP boundaries

**In scope:** the routes and screens above; curated dataset (~20 startups, D-004); Groq AI with template fallback; Gmail SMTP restricted test send; simulated-send option (labelled).

**Out of scope (do not build):** public registration or multi-user admin · payments/subscriptions · mass or real founder email sending · automated follow-ups · live email scraping or lookup · advanced analytics (open/click tracking) · dark mode · complex animation · any infrastructure beyond the approved stack.

## 7. Functional priorities

1. **P0 — Working end-to-end journey** (N-1, top evaluation criterion): onboarding → confirm → discover → founder view → generate → review → test send → track. This works before anything is polished.
2. **P1 — Honest tracking & gating**: review reset, test/simulated distinction, idempotent send flow, confirmation gates.
3. **P2 — Matching quality**: scoring factors and match reasons, filters, search.
4. **P3 — UI polish**: design-system consistency, responsive refinements, micro-interactions (see `docs/UI_UX.md`).

Dashboard polish and dataset expansion never precede P0.