# FounderReach — Requirements

Product: **FounderReach** — a cold-emailing outreach tool for job seekers targeting Indian startups.
Assignment: Proofr Founding Full-Stack Tech Internship (reference tool: mpped.com / Mapped).
Source of truth: `reference/ASSIGNMENT_BRIEF.pdf` (Mapped was inaccessible — paid wall).

Legend: **[EXPLICIT]** = stated in the assignment brief · **[APPROVED]** = our approved product decision · **[OPTIONAL]** = nice-to-have · **[CONSTRAINT]** = hard rule.

---

## 1. Explicit Assignment Requirements

### 1.1 Core functional flows (mandatory — must run end-to-end on a real sample)

| ID | Requirement | [EXPLICIT] details |
|----|-------------|--------------------|
| R-F1 | Add your background | User uploads a CV **or** adds a profile and a few answers. The tool extracts facts: education, past companies, skills, interests. |
| R-F2 | Find the right people | Ranked list of people with role, company, and the reason each is relevant to this user. |
| R-F3 | Profile view | Per-person view: their experience and background. |
| R-F4 | Review and send emails | Short personalised email per person, built from what user and person have in common. User reviews and edits it, then sends. |
| R-F5 | Track outreach | Simple way to see who was contacted and what happened next. |
| R-F6 | Own database | Own database of startups in India (companies + founders) as the recommendation pool — the mandated difference from Mapped (which covers investment banking). Sourcing must be self-done and explained. |

### 1.2 Explicit constraints

| ID | Constraint |
|----|------------|
| R-C1 | **[CONSTRAINT]** No scraping against a site's rules; respect the terms of every site and API used. |
| R-C2 | **[CONSTRAINT]** Never send emails to real founders during the assignment. A test send to yourself is sufficient. |
| R-C3 | **[CONSTRAINT]** Never put API keys (or any secrets) in the repository. |
| R-C4 | **[CONSTRAINT]** Work must be original — do not copy any tool (including Mapped). |
| R-C5 | **[CONSTRAINT]** Build as frugally as possible; the brief states "No API keys needed. Use open-source models or free tools only." Per the approved correction, this is **not** an absolute ban on credentials or free services — but the AI inference strategy is **unresolved** (see DECISIONS.md). |
| R-C6 | **[CONSTRAINT]** Submission deadline: Monday 7 December 2026, 6 PM IST, via the Tally form. |

### 1.3 Explicit evaluation criteria (in the brief's order)

1. **A working tool** — the whole flow runs end-to-end on a real sample. (Heaviest.)
2. **Judgment** — methodology doc: clear thinking, honest trade-offs, sensible choices.
3. **Data and founder emails** — quality of the database; credibility of the founder-email approach.
4. **Engineering and frugality** — how cleanly and cheaply it was built.
5. **Product thinking** (brownie points) — going beyond Mapped, scaling, product direction.
6. **UI/UX** (brownie points) — strong UI in the spirit of the reference tool; simpler is acceptable.

Also explicit: shortlisted candidates do a **code walkthrough** — code must be explainable.

### 1.4 Explicit submission deliverables (via https://tally.so/r/KplXXz)

1. **The tool** — hosted link, or GitHub link with clear setup steps. Any platform is fine.
2. **GitHub repository** — source code with a short README.
3. **Methodology Doc** — Google Doc, open to anyone with the link, with these headings **in this order**: Approach · Data sourcing · Email-finding method · Matching and personalisation · Tools and AI used · Tech stack and architecture · Costs · Limitations and trade-offs · Beyond the product (brownie points).
4. **Database & founder-email note** (in the form) — how many startups, how sourced, how founder emails would be found and checked, and **cost per 1,000 founders**.
5. **Optional**: beyond-the-product ideas (if not fully covered in the Doc).
6. **About you** — details, portfolio, hours spent, short personal questions.

### 1.5 Explicitly NOT required

- Perfection ("we are not looking for perfection").
- Hour cap (none; "spend the hours it needs").
- A product Proofr will use (they will not).
- A large database — "a working approach on a real sample matters more than a big database".

---

## 2. Approved Product Decisions (from the approval round)

| ID | Decision |
|----|----------|
| P-1 | Product name: **FounderReach**. |
| P-2 | Target audience: job seekers interested in Indian startups. |
| P-3 | **Single-user MVP** (no multi-tenancy, no public signup flow required). |
| P-4 | Initial dataset target: **20 real, well-researched Indian startups**, expandable later. (Our implementation decision, not an assignment requirement.) |
| P-5 | Data sourcing: **manually curated** from legitimate public sources, each record carrying source references. No scraping. Each source's terms must still be respected — manual curation does not automatically guarantee ToS compliance. |
| P-6 | Background input: **PDF resume upload AND manual profile entry** (both supported). This "both" is our approved product decision; the assignment itself specifies CV upload **OR** profile entry (see R-F1). |
| P-7 | **User confirmation of extracted background facts** before they feed matching. |
| P-8 | Matching: **transparent weighted scoring** with explainable relevance reasons (no opaque ranking). |
| P-9 | Emails: personalised, **grounded in actual user and founder information** (no invented common ground). |
| P-10 | **Mandatory email review and editing before sending** (no fully autonomous send). |
| P-11 | **Restricted test-recipient sending only** (our approved implementation decision, not an explicit brief requirement): a genuine test send to ourselves is supported as a real delivery path. This does not exclude other testing approaches — a local email-testing mode may also be supported — but **simulated delivery must be clearly distinguished from actual delivery** in the UI and in status tracking. |
| P-12 | Outreach status tracking (who was contacted, what happened next). |
| P-13 | UI: original, professional, responsive. |

---

## 3. Derived Functional Requirements (operationalising the approved decisions)

### F1 — Background onboarding
- AC1: User can create/enter a manual profile (name, headline, education, past companies, skills, interests, free-text answers).
- AC2: User can upload a PDF resume; the system extracts candidate facts (education, past companies, skills, interests) and presents them for **confirmation/editing** (P-7) before use.
- AC3: Extraction failures degrade gracefully — the user can fall back to manual entry.

### F2 — Ranked prospect list
- AC1: Prospects come **only** from our curated Indian-startup database (P-5; R-F6).
- AC2: Each prospect shows: name, role, company, and a **relevance reason** derived from the transparent weighted scoring (P-8).
- AC3: Ranking is reproducible and explainable — the weights and contributing factors are documented and inspectable in the code. Exposing the weight configuration in the UI is not required.
- AC4: Empty/zero-match states handled (e.g., confirmed profile matches nothing → clear message).

### F3 — Founder profile view
- AC1: Per-person view shows experience/background fields from the curated dataset, with source references.
- AC2: Missing fields are shown as missing, never fabricated.

### F4 — Email generation, review and send
- AC1: A short personalised email is generated per prospect, citing only facts present in user profile + founder record (P-9).
- AC2: User **must** review and may edit the email before any send action exists (P-10).
- AC3: **Restricted test sending**: the only permitted real recipients are configured test recipients (i.e., ourselves) [R-C2, P-11]. Any attempt to address a non-test recipient is blocked.
- AC4: A genuine test send to ourselves is supported (real delivery through an email transport — transport choice is **unresolved**, see DECISIONS.md).
- AC5: If a local/testing email mode is offered, simulated vs. actual delivery is **visually distinct** everywhere (badge/status), never ambiguous.
- AC6: No API keys or secrets in code; any credentials live in untracked local config only [R-C3].

### F5 — Outreach tracking
- AC1: Status per prospect (e.g., draft → reviewed → sent / test-sent / simulated), with timestamps.
- AC2: The tracking view makes clear which sends were genuine test sends vs. simulated [P-11].

### F6 — Startup database
- AC1: Initial target of 20 real Indian startups with founders [P-4].
- AC2: Every record carries its source reference(s) [P-5].
- AC3: Dataset is structured for later expansion (schema is **unresolved** — deferred by instruction).

---

## 4. Non-Functional Requirements

| ID | NFR |
|----|-----|
| N-1 | End-to-end flow demonstrable on the real sample dataset (top evaluation criterion). |
| N-2 | Frugality: minimise running costs; document costs incl. cost per 1,000 founders for the email-finding method. |
| N-3 | Evaluator-runability: either a hosted link or a repo with unambiguous setup steps (README). |
| N-4 | Code clarity: evaluators expect the candidate to explain the code in a walkthrough. |
| N-5 | Security hygiene: no secrets committed; parameterised data access; validate/limit external input (project rule). |
| N-6 | Responsive UI, original design [P-13]. |
| N-7 | Deterministic, offline-friendly behaviour wherever feasible (supports the frugality criterion and testability). |

---

## 5. Optional Features (brownie points — deferred, not in MVP scope yet)

- O-1: "Beyond Mapped" product thinking (scale engineering, product direction) — primarily a methodology-doc section.
- O-2: UI/UX polish beyond the functional core.
- O-3: Expanded database size / automation of enrichment.
- O-4: Reply tracking, follow-up sequencing, analytics (out of MVP; candidate for the doc's "Beyond the product").

---

## 6. Explicitly Out of Scope for MVP

- Multi-user / auth beyond single-user local use.
- Real bulk sending to founders (forbidden during assignment) [R-C2].
- Paid data providers / scraping pipelines [R-C1].
- Production hosting commitments (setup-steps repo is an accepted submission path).

---

## 7. Open Items (tracked in DECISIONS.md — intentionally NOT decided here)

- Technology stack, AI inference strategy/model, database schema, API design, email transport mechanism.