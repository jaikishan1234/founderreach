# FounderReach

FounderReach helps job seekers research Indian startup founders and prepare thoughtful, evidence-based outreach. Create a profile, explore ranked recommendations, review a personalised draft and track its progress. During the assignment, real email delivery is restricted to an operator-controlled test inbox; the app never sends to a founder.

**Live app:** [founderreach.vercel.app](https://founderreach.vercel.app)  
**Repository:** [github.com/jaikishan1234/founderreach](https://github.com/jaikishan1234/founderreach)  
**Methodology:** [docs/METHODOLOGY.md](docs/METHODOLOGY.md)

## Workflow and features

1. Sign in with the configured application password. Enter your profile manually or upload a text-based PDF resume; review and confirm extracted details before matching.
2. Search and filter the curated founder dataset. Recommendations use deterministic scores with matching reasons and missing-evidence explanations; founder pages include company details and source links.
3. Generate an editable email with Groq or a deterministic template fallback, or write one manually. A draft can be created even when the founder's email is unavailable.
4. Save and explicitly review the draft. Editing or regenerating it invalidates the prior review. Send a restricted test to a configured test inbox or use the clearly labelled simulation mode.
5. View the event history, record replies and follow-ups manually, and archive drafts.

The seed dataset contains **18 companies and 27 founders**. It includes **8 publicly documented professional email addresses**, **0 inferred addresses**, **0 independently verified mailboxes**, and **19 founders without an address**. Public availability and DNS mail routing do not establish mailbox ownership or deliverability. Counts describe the committed seed data; the public landing page uses those seed counts at build time.

## Stack and architecture

- Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui and Lucide.
- Neon PostgreSQL and Drizzle ORM; Zod validates inputs, seed records and AI output.
- `unpdf` extracts PDF text in memory; Groq provides structured extraction and email generation with manual/template fallbacks.
- Nodemailer uses Gmail-compatible SMTP for explicitly allow-listed test recipients; Vitest covers business logic.

The app is a modular monolith: protected Next.js pages and route handlers call server-side profile, matching, discovery, outreach and authentication services. Neon stores profiles, curated companies/founders, drafts, outreach events and database-backed rate limits. Matching is deterministic and computed on demand. Uploaded PDFs are not permanently stored. See [architecture](docs/ARCHITECTURE.md) and [database schema](docs/DATABASE_SCHEMA.md).

## Local setup

Prerequisites: Node.js **22.13 or later in the 22.x line**, npm, and a Neon PostgreSQL database. Run commands from the repository root:

```bash
git clone https://github.com/jaikishan1234/founderreach.git
cd founderreach
npm ci
```

Copy `.env.example` to `.env.local` and configure the variables below. Keep `.env.local` private and untracked; never commit credentials.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Required Neon pooled connection for the app and seed script. |
| `DATABASE_URL_UNPOOLED` | Direct connection recommended for initialization; the migration script falls back to `DATABASE_URL`. |
| `APP_PASSWORD` | Required shared application access password. |
| `SESSION_SECRET` | Required distinct session-signing secret, at least 32 characters. |
| `APP_URL` | Application origin; use `http://localhost:3000` locally and the deployed HTTPS origin in production. |
| `GROQ_API_KEY`, `GROQ_MODEL` | Required for live AI extraction and generation. Without them, manual profile entry and template email generation remain available. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Required for a genuine test send; the implementation requires secure SMTP on port `465`. |
| `SMTP_FROM` | Optional sender address; defaults to `SMTP_USER` when unset. |
| `TEST_EMAIL_ALLOWLIST` | Comma-separated operator-controlled test addresses; the server resolves the first configured address and rejects it if invalid or matched to a known founder. Never put a founder address here. |
| `RATE_LIMIT_LOGIN_MAX`, `RATE_LIMIT_LOGIN_WINDOW_MINUTES`, `RATE_LIMIT_LOGIN_GLOBAL_MAX` | Optional login rate-limit overrides. |

Start the app after initializing the database:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). For a production-mode local run, use `npm run build` followed by `npm start`.

### Database initialization and seed

For a **new, empty** Neon database only:

```bash
npm run db:check
npm run db:migrate
npm run db:verify
npm run db:seed
```

`db:migrate` runs [the initial SQL file](drizzle/0000_phase2_schema.sql) statement by statement through [the direct migration script](scripts/db-apply-direct.ts). The ordinary Drizzle migrator previously failed with the Neon driver in this project. **This script is not a general migration runner:** the initial SQL contains ordinary `CREATE TYPE` and `CREATE TABLE` statements, does not track applied migrations, and may leave a partially initialized database on failure. Do not rerun it blindly on an existing database; inspect and plan any schema changes separately. `db:verify` checks the expected tables, enums and selected indexes, not every possible schema difference.

The seed reads the JSON files in `data/seed/`, validates them and uses application-generated UUIDs for new records. It identifies existing startups by slug and founders by startup/name; explicit `audit_update_fields` can update selected existing fields. Two prior runs against Neon preserved existing IDs and user-data fingerprints. Seeding does not reset or truncate tables; review audited updates before running it against valuable data.

## Testing

```bash
npx tsc --noEmit
npm run lint
npx vitest run --maxWorkers=1
npm run build
```

The regular suite skips an opt-in Neon integration test. To run it against a configured test database, set `RUN_NEON_OUTREACH_TESTS=1` and run `npx vitest run src/server/__tests__/outreach-neon.test.ts --maxWorkers=1`. It creates and removes a temporary draft and events and uses simulated sending; it does not send external email. The most recent Phase 8 record reports 51 passing regular tests and a separate passing Neon test.

## Security and delivery

Sessions are signed, time-limited, HttpOnly and SameSite; production cookies are Secure. Sensitive mutations use origin checks and validated input. Login, extraction, generation and sending use database-backed rate limits. The server resolves the actual test recipient from `TEST_EMAIL_ALLOWLIST`, rejects known founder addresses, requires a reviewed draft and validates email headers. It records an idempotent send reservation and immutable snapshot before SMTP. An uncertain outcome is not automatically retried. Provider acceptance is **not** confirmation of delivery; simulation never calls SMTP.

Production authentication and a genuine restricted SMTP test delivery in local testing were reported as manually verified. No real founder email should be sent for this assignment.

## Known limitations

- This is a single-user, shared-password application, not a multi-user identity system.
- Founder data is a small, manually curated snapshot; some background and source fields are missing or may become outdated. No founder mailbox is independently verified.
- Matching reflects available evidence, not hiring probability. Missing evidence scores zero, and the current schema has no structured company hiring areas for the partial role score.
- Scanned/image-only PDFs require manual entry. AI output and anti-fabrication checks can fail; inspect every extracted fact and draft before confirmation or review.
- Test-only SMTP is intentional. There is no founder sending, automatic follow-up, inbox synchronisation, or open/click tracking. Vercel SMTP behavior has not been independently verified by this documentation pass.
- The initial direct migration script is limited as described above. See [data sourcing](docs/DATA_SOURCING.md), [security](docs/SECURITY.md) and [progress](docs/PROGRESS.md) for further detail.
