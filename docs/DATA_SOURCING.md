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
- Idempotency against the database: the seed script uses **upserts keyed on the unique identifiers** (slug / composite / partial unique index), so re-running ingestion updates existing records instead of failing or duplicating.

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

## 7. Change log

| Date | Change |
|------|--------|
| 2026-12-06 | Initial approved data sourcing specification: targets, manual curation strategy, evidence requirements, seed design (`data/seed/`, Zod, idempotent ingestion, quality checks), conservative email-discovery workflow, cost methodology. No dataset collected; no costs claimed. |