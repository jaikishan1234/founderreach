# FounderReach — Methodology

## 1. Approach

The brief describes a job seeker who wants to identify relevant people, understand why they are relevant, and write a truthful first email. I built FounderReach as a small, working version of that workflow for Indian startups: a user supplies and confirms a profile, discovers ranked founders, reads their sourced background, prepares an editable email, reviews it, and tracks restricted test activity.

The brief uses Mapped as a reference. FounderReach has its own interface, dataset and implementation; it does not copy Mapped's branding or artwork. The assignment reference was not fully accessible during the documented planning work, so the implementation follows the written brief and the project's independently selected UI references rather than claiming a complete review of Mapped's screens.

I prioritised a usable end-to-end path over a large speculative database: manual profile entry remains available, matching is inspectable, missing information stays missing, and every generated email requires user review. The application is deployed at [founderreach.vercel.app](https://founderreach.vercel.app), with source at [github.com/jaikishan1234/founderreach](https://github.com/jaikishan1234/founderreach). The user reports production authentication working and a genuine restricted SMTP test delivery manually verified locally. This document was prepared from repository evidence and those reported results; it does not independently re-test the deployment.

## 2. Data sourcing

The committed sample contains **18 startup companies and 27 founders**, chosen for relevance to people interested in Indian technology companies, including developer tools, SaaS, AI, fintech and software. The sample includes Indian-founded or India-operating companies; Agnost AI, for example, has a San Francisco headquarters and Bengaluru operations, which should not be confused with an Indian headquarters. GrowthSchool is more mature than the smaller early-stage additions but was retained for its public professional invitation.

The original set of 11 companies and 20 founders was followed by contact-first research into seven additional companies and founders. Research used official company and founder sites, company announcements, public professional profiles and hiring/collaboration posts, [Y Combinator](https://www.ycombinator.com/companies/agnost-ai), [Wellfound](https://wellfound.com/company/chronon), a public founder-introduction board, university material and selected public filings. These are different levels of evidence: first-party sources are preferred for current company and personal details; directories and news are leads or secondary corroboration. The work was manual and limited to accessible public material, without bypassing site restrictions.

Curated seed records keep source URLs, source types, access dates and the fields each source supports. The audit corrected documented education and role errors and removed unsupported skills and interests instead of guessing. Some older sources or pages were inaccessible, several biographies remain sparse, and historical claims such as job advertisements can become stale. A public partnership invitation is not a current job opening or blanket permission for unrelated outreach. See [DATA_SOURCING.md](DATA_SOURCING.md) and the source references in `data/seed/` for the actual audit and field-level evidence.

Seed JSON is Zod-validated. The seed script uses stable natural keys to find existing companies and founders, creates application-generated UUIDs for new rows, and only updates existing fields explicitly listed for audit. Earlier repeated Neon seed runs preserved existing IDs, counts on the second run and fingerprints of user data. Seeding is not a substitute for source maintenance: links, roles, company status and contact suitability need periodic rechecking.

## 3. Email-finding method

The current sample contains **8 publicly documented professional addresses**, **0 inferred addresses**, **0 independently verified mailboxes** and **19 unavailable addresses**, out of 27 founders. The eight addresses include one retained from the original sample and seven found during contact-first enrichment. A historical address published for a privacy-specific purpose was removed from usable contacts while the founder record was retained.

The discovery workflow was:

1. Search official company contact, founder and hiring pages; then inspect founder-owned professional websites, public professional posts and credible startup directories.
2. Attribute an address to a specific founder only when the public source does so. Record the source URL, access/check date, discovery method and status; do not turn generic support addresses, masked results or private/leaked contacts into founder addresses.
3. Treat a documented company naming pattern only as a possible inference, clearly labelled `inferred`; no inferred addresses were added to the current sample. A pattern does not establish that a particular mailbox exists.
4. Check address syntax and, where appropriate, public domain DNS/MX records. This establishes only that a domain advertises mail routing, not that a particular mailbox exists, accepts mail, belongs to the founder or is suitable for a given message.
5. Use stronger evidence, such as a founder-controlled consent or confirmation channel, before describing a mailbox as independently confirmed. No such confirmation was obtained here. No recipient probing or verification emails were sent to founders.

The free tier of Hunter was investigated but not used. A provider's verification label would still need a review of its method, terms, privacy implications and limitations; catch-all and other mail configurations prevent treating a heuristic as delivery proof. The app exposes source and verification status honestly and can create a draft without a founder email. For this assignment its delivery path goes only to an explicitly configured test inbox, never to these contacts.

**Estimated cost per 1,000 founders:** the recorded data-sourcing tool expenditure was **₹0**. No per-record timer was kept. Assuming, for illustration, 5–10 minutes to search, inspect sources, record evidence and perform domain checks per attempted founder gives **83–167 hours for 1,000 attempts**. At an assumed **₹500/hour**, that is approximately **₹41,700–₹83,300 in labour**, plus ₹0 tool fees if the same free workflow remains available. This is an unmeasured planning assumption, not a quoted service price, guaranteed yield or estimate for 1,000 successful contacts. Independent consent-based mailbox verification was not performed; its additional labour and monetary cost are **not estimated**.

## 4. Matching and personalisation

Matching is deterministic, computed from a confirmed profile and the curated founder/company records at request time. Its 100-point maximum is split as follows:

| Evidence | Maximum |
| --- | ---: |
| Shared skills | 30 |
| Preferred industry compared with company industry/tags | 25 |
| Preferred role compared with the founder's role or a documented hiring area | 20 |
| Shared founder interests or source-supported company-interest alignment | 10 |
| Education commonality | 10 |
| Shared past company | 5 |

Skills use the proportion of the candidate's distinct skills matched to founder skills; interests use a capped overlap formula. Normalisation includes a small curated alias map and keeps C, C++ and C# distinct. An exact institution match earns 10 education points; a matching field within a recognised institution family can earn 5. Reasons distinguish shared founder interests from alignment with a company's sourced industry or tags. The same company evidence is not counted in both industry and interest components.

Missing evidence contributes zero and its weight is not redistributed. A founder title match is **not** presented as an open vacancy. The current schema does not contain structured company hiring areas, so that partial role path cannot currently contribute. Many founder skills and company-tag provenance entries are absent, so relevance scores can be low; a score is a transparent heuristic, not a probability of a job, response or compatibility. The interface explains available matches and evidence gaps.

For email generation, the server constructs separate sender, founder, company and matching-evidence context from the confirmed profile and stored records. Groq is prompted to write in the job seeker's first-person voice, address the selected founder, sign with the sender's name, and avoid invented hiring, shared history and technology-stack claims. The output must pass Zod, length, identity and conservative unsupported-claim checks; invalid or unavailable AI output falls back to a deterministic template. These checks are **heuristics, not a factuality guarantee**. The user must inspect and edit the content, then explicitly mark the saved draft reviewed; changing or regenerating it clears the review.

## 5. Tools and AI used

- **ChatGPT:** planning, architectural decisions, debugging guidance and review.
- **Euron Code:** initial planning, foundation and implementation work.
- **Codex:** subsequent implementation, debugging, testing and UI improvements.
- **Groq:** configured server-side model for structured resume extraction and email drafting. The model ID is supplied through `GROQ_MODEL`; no fixed model or pricing is assumed here. A Groq API key is used for AI features, although the manual profile and deterministic template paths do not require it.
- **Free public sources and utilities:** public company/founder pages, directories and publications, public DNS/MX lookups, `unpdf`, Zod and the project's local testing tools. Hunter's free tier was investigated, not used for the dataset.

AI coding tools helped implement and review the work, but generated code and claims needed human direction, testing and correction. In particular, an observed sender/recipient reversal led to explicit role separation and identity regression checks. Resume text sent to Groq is limited and processed for extraction; the uploaded PDF itself is not permanently stored. AI cannot send an email or bypass the review gate.

## 6. Tech stack and architecture

FounderReach is a Next.js App Router application using React, TypeScript, Tailwind CSS, shadcn/ui and Lucide for the interface. It is deployed on Vercel. Server-side route handlers and services use Drizzle with Neon PostgreSQL; Zod validates structured inputs and model outputs. `unpdf` extracts PDF text, Groq provides AI inference, and Nodemailer supplies Gmail-compatible SMTP for restricted test delivery. Vitest covers deterministic matching, validation, authentication and outreach logic.

The main data flow is:

1. An authenticated user enters a profile or uploads a PDF. Extraction happens in memory; a user-confirmed profile is stored in Neon.
2. The discovery service joins curated founders and startups, computes deterministic relevance and serves ranked/searchable results with evidence and source links.
3. The outreach service produces a draft using confirmed sender facts, founder/company facts and matching reasons. The user edits and reviews it; the draft and event history are stored in Neon.
4. A test send resolves the actual recipient server-side from `TEST_EMAIL_ALLOWLIST` and excludes known founder addresses. In a database transaction the app reserves the request with an idempotency key and immutable message snapshot, commits, and only then calls SMTP. A terminal accepted, failed or unknown event refers to the reservation. Simulation is a separate event and never invokes SMTP.

Sessions are signed and time-limited; protected routes check authentication, mutations use origin checks, and login/AI/send operations use database-backed rate limits. The single-user design avoids extra infrastructure such as queues or Redis. Reservation-first idempotency prevents duplicate processing of the same key but cannot guarantee exactly-once delivery across the database/SMTP boundary; uncertain outcomes are not automatically retried. SMTP acceptance is not confirmed inbox delivery.

The database is initialized with the repository's initial SQL and direct migration script. The normal Drizzle migrator failed in the documented Neon setup, and the direct script is **not** a migration-history manager or a safe blind rerun: the initial SQL includes ordinary `CREATE` statements and can leave partial state after failure. The [README](../README.md) describes the fresh-database procedure and its limitations.

## 7. Costs

The documented research batch used free public sources and DNS lookups, with **₹0 recorded paid data-sourcing tool expenditure**. No paid email-discovery or mailbox-verification service was used. The manual research estimate and its assumptions are in section 3: **83–167 hours**, or **₹41,700–₹83,300 at an illustrative ₹500/hour**, for 1,000 attempts; independent mailbox-verification cost remains unknown.

Neon, Vercel and Groq were selected for a frugal prototype, with a free-tier workflow intended where available. The repository does not contain verified billing statements or usage totals for hosting, database, model inference, email or AI coding tools, so this document does not claim an actual total monthly operating cost. Free-tier limits, eligibility and pricing can change; Groq and SMTP require configured credentials for their live features.

At scale, an operating estimate would separately measure database storage and queries, hosted requests and compute, Groq input/output usage, SMTP capacity, and human sourcing/refresh effort, then apply the provider rates and paid plan limits in force. Independent consent-based verification and ongoing source rechecks would add separately measured effort and possible fees. The current 1,000-founder estimate does not include those unknowns or assume that research effort and success rates scale linearly.

## 8. Limitations and trade-offs

- **Data coverage and freshness:** 18 companies and 27 founders are a small sample; 19 founder addresses are unavailable, none is independently mailbox-verified, and professional backgrounds are incomplete. Public pages may change or disappear. Some references could not be fully accessed during the audit.
- **Matching:** exact/curated alias rules are explainable but miss related concepts and cannot compensate for missing facts. A general company description or careers URL does not establish a current vacancy. Rankings are not hiring or response predictions.
- **AI and PDFs:** scanned PDFs lack OCR and need manual entry. Groq may be unavailable, produce malformed output or make unsupported claims; validation and fallback reduce risk but do not replace user review. Strict identity/claim checks may reject a usable AI draft and choose the template.
- **Delivery and tracking:** only operator-controlled test delivery or simulation is supported. There is no real-founder sending, automatic follow-up, inbox sync, open tracking or click tracking. Test SMTP delivery was reported locally; production Vercel SMTP behavior has not been independently verified in this documentation pass.
- **Security and operations:** a shared application password and stateless signed sessions suit a single-user assignment, not multi-user access or immediate session revocation. Vercel/Groq/Neon availability and free tiers have operational limits. The direct initial migration procedure requires care on existing or partially initialized databases.
- **Testing and presentation:** Phase 8 recorded 51 passing automated tests, a separately passing opt-in Neon test, TypeScript, ESLint and a production build. Public landing and sign-in were visually inspected at desktop and mobile sizes; authenticated pages were checked through read-only route requests rather than visually in the isolated browser session.

## 9. Beyond the product (brownie points)

If taking this further, I would start with **better evidence rather than more outreach volume**: give users a way to inspect and correct source-backed facts, add source freshness and consent/usage context, and build a review queue for stale or conflicting founder records. Relevance explanations could let a user distinguish an actual shared history from a company-domain interest, and show why no score was available.

For a real product, I would validate whether job seekers find the recommendations useful through consented interviews and small task-based studies before optimising for response rates. If real outreach were later authorised, it would need an explicit consent and compliance design, sender controls, domain reputation safeguards, opt-outs and a clear separation between draft assistance and delivery. None of those features is claimed as implemented here.

For engineering scale, I would introduce per-user authentication and ownership, managed secrets and observability, measured provider budgets, a migration-history process, and a durable job/outbox design for asynchronous work and recovery. Source ingestion should use permitted APIs or licensed data with provenance, freshness and deletion workflows; independent contact verification should be consent-based and separately costed. Add queues or other infrastructure only when measured workload and reliability needs justify them. The product direction would stay focused on helping people make relevant, honest introductions rather than maximising automated message volume.
