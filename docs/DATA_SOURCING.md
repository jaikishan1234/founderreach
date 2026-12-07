# FounderReach — Data Sourcing Specification

Status: **Approved specification (2026-12-06).** Companion to `docs/DATABASE_SCHEMA.md` (§4.2–4.3, §8, §13 — source of truth for field definitions), `docs/DECISIONS.md` (D-004, D-005, D-016) and `docs/ARCHITECTURE.md` §5.9. No dataset has been collected yet; this document defines *how* it will be collected.

---

## 1. Dataset targets

- **20 real Indian startups** and **approximately 20–40 real founders** (founders per curated startup).
- These are **internal MVP targets, not assignment-mandated minimums** (D-004: "a working approach on a real sample matters more than a big database").
- **Prioritise accuracy, relevance and completeness over quantity.** A 20-record dataset where every field is sourced beats a 40-record dataset padded with unverified information.
- Selection focus: startups that a candidate **interested in technology and startup careers would genuinely consider** — actively building, recognisable in the Indian startup ecosystem, with plausible early-career and engineering roles.
- Unknown values stay empty (`NULL`/empty arrays) — never fabricated, never padded (schema §10.11).

## 2. Collection strategy

**Method: manual research and curation only** (D-005). No automated pipelines, no bulk scraping.

Preferred sources (mapping to the approved `source_type` vocabulary, schema §8.2):

| Source | `source_type` |
|--------|---------------|
| Official startup websites (about, team, careers pages) | `official_website` |
| Public professional profiles (e.g. public LinkedIn profile pages) | `professional_profile` |
| Published founder interviews and press coverage | `news_article` |
| Reputable startup directories (curated, publicly accessible listings) | `startup_directory` |
| Public job listings | `job_board` |
| Founders' professional/personal websites | `personal_website` |
| Anything else legitimate and public | `other` |

**Source-respect rules (D-005, R-C1, SECURITY.md §8):**

- Check each source's terms of service before use; manual curation does not automatically guarantee compliance.
- Respect access restrictions: no logging in behind paywalls or auth walls, no circumventing robots/terms, no access-control bypasses.
- Collect **only** the fields the schema defines — no unnecessary private information (no personal phone numbers, home addresses, personal social accounts beyond professional profiles).
- **Never fabricate records.** Every row must trace to real, consulted sources.

## 3. Evidence requirements

Every startup and founder record must carry `source_urls` (JSONB, ≥ 1 entry, Zod-validated) with, per reference (schema §8.2–8.3):

- `url` — the exact source page consulted.
- `source_type` — one of the approved seven values above.
- `accessed_at` — the date the source was consulted.
- `supports` — which fields of the record this source backs (e.g. `["description", "industry", "founded_year"]`).

Rules:

- Each **non-empty** field of a record must be supported by at least one source reference listing it in `supports`.
- Fields with no available evidence stay empty — do not infer education, employment history, interests or skills without a supporting source.
- **Verified fact vs. inference:** a fact directly stated by a source is verifiable; anything derived (e.g. guessing a founder's skill from their job title) must not be stored as fact. If something genuinely cannot be sourced, leave it out.
- `last_verified_at` records when the record's professional information was last manually re-checked.
- Email evidence is recorded separately via `email_source_url`, `email_source_type` and `email_verification_*` columns (§5, §6).

## 4. Seed data design (`data/seed/`)

Structured JSON files under `data/seed/`, validated and ingested by the seed script (`scripts/`, ARCHITECTURE.md §5.9). No seed rows for `profiles`, `email_drafts` or `outreach_events` (schema §13).

### 4.1 File layout

- `data/seed/startups.json` — array of startup records.
- `data/seed/founders.json` — array of founder records.
- No free-text side files; all evidence lives inside the records' `source_urls`.

### 4.2 Startup seed format

Fields mirror schema §4.2 exactly (source of truth): `name`, `slug`, `website_url`, `domain`, `description`, `industry`, `tags`, `location`, `founded_year`, `company_stage`, `company_size`, `linkedin_url`, `careers_url`, `logo_url`, `source_urls`. Unknown optional fields omitted or `null`. `slug`: URL-safe, lowercase, derived from `name`.

### 4.3 Founder seed format

Fields mirror schema §4.3: `startup_slug` (relationship key — see §4.4), `full_name`, `role`, `headline`, `bio`, `location`, `avatar_url`, `education`, `experience`, `skills`, `interests`, `linkedin_url`, `personal_website_url`, `email`, `email_source_type`, `email_verification_status`, `email_source_url`, `email_verification_method`, `email_checked_at`, `source_urls`.

### 4.4 Source reference format and relationship mapping

- Source references use the approved shape from schema §8.2 (see §3 above).
- **Stable identifiers:** seed records do not carry database UUIDs. Startups are identified by unique `slug`; founders by `(startup_slug, full_name)` — matching the DB-level unique constraint on `(startup_id, full_name)`.
- The seed script resolves `startup_slug` → `startups.id` at ingestion; founders reference their startup by slug, never by UUID.

### 4.5 Zod validation

Each file is validated against shared Zod schemas (`src/schemas/`, ARCHITECTURE.md §2) derived from the database schema:

- Required fields present and correctly typed; enum values restricted to approved vocabularies (`source_type`, `email_source_type`, `email_verification_status`).
- `source_urls`: ≥ 1 well-formed reference; every `supports` entry must name a field actually present on the record.
- URLs must be syntactically valid `http(s)` URLs; email normalised (trim, lowercase); domain/slug normalised (trim, lowercase).
- String length caps per the schema's `VARCHAR(n)` definitions.

### 4.6 Normalisation and duplicate detection

- Normalise before comparison: slugs and domains lowercase; emails trim+lowercase; LinkedIn URLs canonical form.
- Pre-ingest duplicate checks within the seed files: duplicate `slug`, duplicate `(startup_slug, full_name)`, duplicate `linkedin_url`, duplicate `domain` → validation error, ingestion aborts.
- Idempotency against the database: the seed script identifies existing rows by slug or founder composite key, inserts missing rows, and applies only explicitly listed `audit_update_fields` to existing rows. Other existing fields remain untouched.

### 4.7 Ingestion

- Repeatable and **idempotent**: safe to run any number of times; a fresh database is fully populated by one run; a re-run converges to the same state.
- Insert order: startups first, then founders (FK requires startups).
- All queries parameterised (project security rule); unpooled connection (`DATABASE_URL_UNPOOLED`) for seeding.

### 4.8 Validation failure reporting

- The seed script validates **all files before writing anything** (validate-then-write), so a single bad record fails the run without partial ingestion.
- Failure report lists, per file: record identifier (slug or startup+name), field, and the specific validation error — enough to fix the record without re-reading the whole file.

### 4.9 Dataset quality checks

Run after ingestion (report-only, non-blocking warnings where noted):

- Counts: startups ≥ target 20 (warning below), founders within 20–40.
- Every record has ≥ 1 valid source reference; every non-empty field appears in some `supports`.
- No duplicate slugs/domains/composite names post-ingestion.
- Coverage summary: per-field fill rates (e.g. "14/20 records have `founded_year`") — reported honestly, low coverage is acceptable, empty padding is not.
- Every startup is an Indian startup (reviewer check during curation, not a programmatic rule).

## 5. Founder email discovery (conservative workflow)

A stepwise, evidence-first workflow. **Invent nothing; verify honestly** (D-016).

1. **Publicly listed professional contact information** — email published on a public professional profile or interview page. If found: `email_source_type = 'public'`, `email_source_url` = the page.
2. **Official company contact pages and professional websites** — team/about/contact pages listing a founder address. Same `public` treatment.
3. **Documented company email pattern** — only where sufficient evidence exists (e.g. the company publishes multiple staff addresses showing a consistent pattern), record a *possible* address derived from the pattern.
4. **Label inference explicitly** — pattern-derived addresses get `email_source_type = 'inferred'`, `email_verification_status = 'unverified'` (or `unknown`). **Never present an inferred address as verified.**
5. **Syntax and domain-level checks where appropriate** — syntax validation (RFC-shaped, ≤ 254 chars) and DNS **MX lookup** on the domain. MX checks establish that the *domain* can receive mail — **not** that an individual mailbox exists.
6. **Record evidence, method and limitations** — populate `email_source_url`, `email_verification_method`, `email_checked_at`, `email_verification_status` (`unverified` | `valid` | `invalid` | `catch_all` | `unknown`) per the approved enums.

Hard limits:

- **Never invent addresses** or represent inferred addresses as verified.
- **No intrusive SMTP mailbox probing** and **no verification messages to real founders** — the assignment forbids sending to real people (R-C2), and probing real founders' mailboxes is intrusive.
- `email_verification_status = 'valid'` never implies deliverability (D-016); catch-all domains are recorded as `catch_all`.
- Approved enums preserved unchanged: `email_source_type`: `public` | `inferred` | `unknown`; `email_verification_status`: `unverified` | `valid` | `invalid` | `catch_all` | `unknown` (schema §5).

## 6. Cost methodology

Recorded in a methodology section of the submission; **do not invent actual costs, collected records or verified email counts** — measure during implementation and fill in real values.

Per-component methodology:

| Component | Method |
|-----------|--------|
| **Actual monetary cost** | Sum of paid services used for data collection (expected ₹0 — all sources are free public pages; any paid tool used is recorded with its real price). |
| **Estimated manual research time** | Time logged per record during curation (start minutes:timestamp → done), aggregated to total hours and per-record average. Log time as the work happens. |
| **Data coverage and quality** | The §4.9 quality-check output: record counts, per-field fill rates, source-type distribution. |
| **Email discovery and verification limitations** | Counts of emails found by method (public page / company page / inferred pattern), verification statuses assigned, and the honest caveat that MX/syntax checks prove domain capability only (D-016). |
| **Estimated cost per 1,000 founders** | Extrapolated: (measured hours per founder record) × (assumed blended hourly cost) + (measured monetary cost per founder × 1000). Stated as an estimate with its formula shown. |
| **Assumptions behind the estimate** | Every assumption listed explicitly (e.g. "research time per founder: X min, measured from N records", "no paid sources needed", "extrapolation is linear — larger datasets may have higher fixed overhead"). |
| **Potential paid alternatives for future scaling** | Named categories only (e.g. paid people-data APIs, email verification APIs) with the note that they were **not used** in MVP, plus the privacy/ToS considerations that would need review before adopting them. |

## 7. Research and audit results — 2026-12-07

Scope: the existing 11 companies and 20 founders. Company and founder pages, public searches and selected primary records were checked; this is a targeted review, not a certification that every historical field and source is current. Some company pages (CRED, Zepto and Dream11) and older directory pages were inaccessible through the research tool. Their remaining entries require further independent review. Some biographies and interests remain absent intentionally.

### Corrections and sources

- Postman's [press biographies](https://www.postman.com/company/press-media/) and [BITS Goa's annual report](https://www.bits-goa.ac.in/files/ANNUAL-REPORT/Annual-Report-2021.pdf) identify Abhinav Asthana as a BITS Goa alumnus, not an IIT Roorkee computer science graduate. Corrected his education and added evidenced past work. Corrected Ankit Sobti's B.E. and added his MBA and past work, and corrected Abhijit Kane's title and education using Postman and [BITS Pilani](https://ikac.bits-pilani.ac.in/NAAC-SSR_2018-19_2022-23/Criteria_7/7.2.1/721_Best_Practices.pdf).
- [Freshworks' filing](https://ir.freshworks.com/static-files/88af4495-6d67-4efb-bf11-4ae23f60f9ad) records Girish Mathrubootham's retirement from the executive chairman and board roles in December 2025; corrected the title and corrected both education entries using the [company's proxy statement](https://materials.proxyvote.com/default.aspx?docHostID=v%2FV67BkTA%2FPieeju8pnEvlNup%2F18EKLY0I3ajQVCW60%3D&encr=Y).
- Corrected Kiran Jonnalagadda to co-founder using his [Hasgeek profile](https://hasgeek.com/jace/in/projects). Corrected Dream11's outdated real-money description using the [2026 court document](https://www.dot.gov.in/static/uploads/2026/03/7277ecc3a5152baf3468f0caa143ebb5.pdf). Removed skill and interest lists on 15 records where no field-level source supported them; empty values are preferable to speculative matching evidence.
- Removed both Zepto founders' Stanford education entries: the seed represented the institution itself as a credential, and reports conflict about whether they attended or deferred enrollment ([NDTV](https://www.ndtv.com/world-news/at-ndtv-world-summit-zepto-ceo-aadit-palicha-shares-story-behind-dropping-out-of-stanford-to-build-company-6837966/amp/1); [Forbes India](https://earthenconnect.com/wp-content/uploads/2025/11/Forbes-India-17th-October-2025-QCom-Special_Digital.pdf)). Added Shashank Kumar's prior Microsoft role from [Razorpay's biography](https://d6xcmfyh68wv8.cloudfront.net/newsroom-content/uploads/2025/01/Shashank-Kumar_MD-Co-Founder-Razorpay.docx-7-1.pdf).
- Existing background references not individually corroborated in this pass remain a limitation, particularly entries linked to unavailable directory pages and descriptions of company stage, location and funding. An `accessed_at` on an older reference is not proof that it was verified during this audit.

### Contact discovery and verification

- **2 public, 0 inferred, 0 independently mailbox-verified, 18 unavailable** out of 20. [Shashank Kumar's professional site](https://shashankkr.com/) publishes his Razorpay address. [BrowserStack's historical 2019/2020 privacy policy](https://www.browserstack.com/privacy-8-jan-2020) names Nakul Aggarwal and his professional address in its EU-representative section. The latter is old and was published for a specific privacy purpose; current ownership, availability and suitability for outreach are not established. Both are marked `public` / `unverified`.
- Public DNS MX lookups on `razorpay.com` and `browserstack.com` returned mail exchangers. The check is domain-level only; it says nothing about either individual mailbox or delivery. The source URL, method and check date are retained alongside each contact.
- Searched company leadership/contact pages, professional sites, publications and founder-name/domain queries for the existing founders. Searches yielded generic support/escalation addresses, masked directory entries and role-based contacts that cannot be attributed to an individual; none were promoted to a founder address. A candidate on PyPI was found via search but its email was not visible in the accessible page, so it was not added. Restricted sites were not bypassed.
- [Hunter's free plan](https://help.hunter.io/en/articles/11060999-what-s-included-in-hunter-s-free-plan) was researched but not used, and no account, third-party verification result or paid API was obtained. Provider verification may involve SMTP-level checks; the method and privacy terms would need review before any future use. No mailbox probing or verification emails were performed. Independently verified mailbox status remains unknown. Confirming mailbox ownership would require a consent-based, founder-controlled channel or other independent evidence; it was not done here.

### Cost and effort estimate

Actual paid outlay for this batch: **₹0**. Search, public pages and DNS were free; no credits or paid services were purchased. No per-founder research timer was kept, so the sample does not establish a measured average. For planning only, assume 5–10 minutes of manual searching, source review, recording and domain checks per founder: 1,000 × 5–10 / 60 = **83–167 hours**. At an illustrative ₹500/hour (not a market quote), that is **approximately ₹41,700–₹83,300 in labor**, plus ₹0 in tool fees under the same free workflow. It estimates attempted discovery, not successful contacts or independent mailbox verification; achieving mailbox verification would require an additional consent-based process with unestimated effort and cost. Outcomes and labor do not necessarily scale linearly.

### Ingestion safety

Seeded records use application-generated IDs and stable natural keys. `audit_update_fields` explicitly selects which existing founder/startup fields the seed may update; it leaves other columns and all profile, draft and event records alone. Validation now accepts sourced email metadata, rejects missing source attribution and prevents inferred emails being marked valid. Two seed runs against Neon compared counts, IDs and user-data fingerprints; the second run also matched the first run's seeded-data fingerprint. See PROGRESS.md for the observed result.

## Contact-first enrichment — 2026-12-07

This section supersedes the earlier 20-founder contact counts. Added seven companies and seven founders, selected from public professional invitations rather than repeated searches of established founders. The seed now contains 18 companies and 27 founders: eight publicly documented addresses, zero inferred, zero independently verified mailboxes, and 19 unavailable. Previously there were two public addresses out of 20; Nakul Aggarwal's old privacy-policy address has been cleared because it was published for a specific privacy purpose and its current suitability is unknown. The existing founder is retained. Thus the comparable suitable-contact baseline is one of 20, before adding seven new contacts.

| Founder / company | Contact discovery and professional context | Other evidence |
|---|---|---|
| Shubham Palriwala / Agnost AI | [Founder-authored growth hiring post](https://www.linkedin.com/posts/shubhampalriwala_were-hiring-our-first-growth-engineer-at-activity-7459079663693328386-xG6p); no current vacancy is asserted. | [YC founder/company profile](https://www.ycombinator.com/companies/agnost-ai); San Francisco HQ, Bengaluru operations. |
| Sumit Ghosh / Jurisphere AI | [Founder professional website](https://sumit-ghosh.com/) explicitly invites email; the personal-domain address is published for professional contact. | [Founder CV](https://sumit-ghosh.com/files/resume-ai-product-engineer.pdf) and [company announcement](https://www.jurisphere.ai/blog/jurisphere-raises-2-2-million-to-build-outcome-based-legal-ai-platform/). |
| Srushti Reddy V / SynSphere Technologies | [Public startup introduction](https://co-founders-hub.co.in/introductions?intent=contribute) invites business collaboration and partnerships. | [Founder profile](https://in.linkedin.com/in/srushti-reddy-v-068135263) and [startup introduction](https://co-founders-hub.co.in/introductions?intent=startup). |
| Manish Gupta / BizNeuro AI | [Founder hiring post and follow-up](https://www.linkedin.com/posts/activity-7473210007522746368-AKAa); post also invites product discussion. The hiring opportunity may have closed. | [Professional profile](https://in.linkedin.com/in/manish-gupta-phd-aiexpert) and [company website](https://www.bizneuro.ai/). |
| Vaibhav Sisinty / GrowthSchool | [Founder profile](https://tal.club/meet/vaibhav-sisinty) explicitly invites people interested in joining to email. | Same source describes background and company; GrowthSchool is more mature than the other additions (self-reported 120+ staff), retained because its invitation is relevant. |
| Tishnu Thankappan / Stibe Labs | [Public professional collaboration post](https://www.linkedin.com/posts/chinujohnson_itprojects-vendorpartnership-businesspartnership-activity-7505927271405260800-Ixsq) gives a company address while discussing technology partnerships; it does not establish an open job. | [Company profile](https://in.linkedin.com/company/stibe) and [founder partnership post](https://www.linkedin.com/posts/pramod-gaikwad-cto_usa-usbusiness-businesspartnership-activity-7505916449690046464-07I1). |
| Pradeep Chhabria / Chronon | [Founder public profile and hiring post](https://in.linkedin.com/in/pradeepchhabria); the specific internship may no longer be open. | [Wellfound founder and founding-engineer listing](https://wellfound.com/jobs/3305073-founding-engineer) and [company profile](https://in.linkedin.com/company/chronon-tech-ai). |

Sources were accessed 2026-12-07; individual seed `source_urls` identify supported fields. Some public LinkedIn pages were available as search snippets but could not be opened consistently. Claims are limited to visible evidence; missing education or technical background is left empty. A founder's invitation for a business partnership is not evidence of hiring or blanket consent to unrelated messages; consult its source and context. Historical hiring posts do not establish a current vacancy. Agnost has a US headquarters as well as Bengaluru operations. These records are not mailbox ownership or deliverability assurances.

Methods included YC and Wellfound discovery, founder professional websites, public hiring/collaboration posts, a founder-introduction board, targeted web searches and ordinary public DNS queries. Masked results, private/personal inboxes, generic inboxes, unsupported guesses, inaccessible source details and purpose-specific historical privacy contacts were excluded. Seven new email domains returned MX records on 2026-12-07 (`agnost.ai`, `sumit-ghosh.com`, `synsphere.in`, `bizneuro.ai`, `growthschool.io`, `stibe.in`, `chronon.co.in`); Zod checks address syntax. Neither proves individual mailbox existence or acceptance. No SMTP recipient probing or real email was sent. The free tier of [Hunter](https://help.hunter.io/en/articles/11060999-what-s-included-in-hunter-s-free-plan) was investigated, not used; provider results and terms would need independent review, and consent-based founder confirmation would be needed for stronger ownership evidence.

**Costs:** actual tool spend ₹0; no paid sources or verification services. No per-record stopwatch was kept. An illustrative 5–10 minutes per attempted founder gives 83–167 hours per 1,000 attempts; at an assumed ₹500/hour this is approximately ₹41,700–₹83,300 labor plus ₹0 tool fees. This is not a measured average, success guarantee, or independent mailbox-verification cost; consent-based verification requires additional unestimated effort. See PROGRESS.md for database verification.

## 8. Change log

| Date | Change |
|------|--------|
| 2026-12-06 | Initial approved data sourcing specification: targets, manual curation strategy, evidence requirements, seed design (`data/seed/`, Zod, idempotent ingestion, quality checks), conservative email-discovery workflow, cost methodology. No dataset collected; no costs claimed. |
