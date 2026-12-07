# FounderReach — Email Strategy

Status: **Approved specification (2026-12-06).** Companion to `docs/PRODUCT_SPEC.md` (§4.5–4.6), `docs/API_SPEC.md` (§2.4–2.6), `docs/DATABASE_SCHEMA.md` (§4.4–4.5, §10–11), `docs/SECURITY.md` (§6), `docs/AI_STRATEGY.md` (§4), `docs/DECISIONS.md` (D-009, D-010, D-011, D-012, D-016, D-020). Gmail SMTP eligibility and Vercel SMTP compatibility remain **open under D-107**.

---

## 1. Email content

- **Subject:** concise and relevant (≤ 255 chars per schema); states the purpose, no clickbait.
- **Body length:** target **80–150 words**.
- **Tone:** professional and natural — direct, warm, not salesy, not templated-sounding.
- **Evidence-backed personalisation:** every personalisation claim traces to a stored fact shown in `personalisation_context` (commonality + user evidence + founder evidence, schema §8.4).
- Structure:
  1. **Brief candidate introduction** (1–2 sentences: who they are, current/last role or study area — from the confirmed profile only).
  2. **Relevant reason for contacting this founder** (1–3 sentences: a genuine, sourced commonality or a specific, accurate observation about the startup from its stored description/industry — no invented news).
  3. **Clear, low-pressure call to action** (1 sentence: e.g. open to a short conversation or sharing their thinking — never demanding).
- **Prohibited:** fabricated familiarity ("we're both passionate about X" unless a stored fact says so), exaggerated claims about the candidate, and **any unsupported claim that the startup is hiring** (no hiring intent is stored or inferred).
- Example skeletons (illustrative structure only, not real recipients or data):
  - Subject: `Question about <specific, accurate topic> at <Startup>`
  - Body: *intro (current role/study) → sourced commonality or specific observation → ask for a brief chat → sign-off.*

### Template fallback rules

When AI is unavailable or output fails validation (AI_STRATEGY.md §4.3–4.4), the deterministic template:

- Interpolates **only stored, sourced facts** (name, role, startup, one commonality if any, preferred role) into the structure above; no commonality exists → the reason paragraph uses an accurate, stored startup observation instead.
- Enforces the same subject cap and the 80–150 word target (trim to the cap if interpolation overruns).
- Is recorded honestly as `generation_method = 'template'`; the user is told the draft is template-generated.
- Still requires the same review, editing and restricted-send path as AI drafts.

## 2. Draft lifecycle

Follows `docs/PRODUCT_SPEC.md`, `docs/API_SPEC.md` and `docs/DATABASE_SCHEMA.md` §4.4:

1. **Generate or manually compose** a draft (`POST /api/outreach`, `…/generate`; `generation_method`: `ai` | `template` | `manual`).
2. **Edit and save** (`PATCH /api/outreach/[id]`); original generated content preserved in `original_subject`/`original_body`.
3. **Preserve personalisation context** — refreshed on generation; never fabricated.
4. **Explicit review required** (`POST /api/outreach/[id]/review`): marks the *currently saved* content reviewed; sets `status = 'reviewed'`, `reviewed_at`; records `draft_reviewed`.
5. **Review reset:** any edit or regeneration that changes content atomically resets `status` to `draft`, clears `reviewed_at`, records `draft_edited` (R-8, schema §10.6) — application-enforced, one transaction.
6. **Only reviewed drafts may proceed to test sending** — enforced server-side (`status='reviewed'` AND `reviewed_at IS NOT NULL`), never bypassable from the UI (D-010, schema §10.5).
7. **Archive during normal operations** (`status = 'archived'`, `archived` event) — drafts are archived, never deleted (schema §9).

## 3. Email transport

- **Nodemailer with Gmail SMTP** (D-020), SMTPS on port 465 with explicit TLS (SECURITY.md §6).
- Credentials via approved env variables only: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (SECURITY.md §7). Never committed, logged or included in errors (D-014).
- **Gmail eligibility (app-password policies, sender rules, volume behaviour) and Vercel SMTP compatibility are unverified — open under D-107.** No compatibility is claimed here.
- Missing SMTP config or empty allow-list → sending rejects before reservation; the app degrades gracefully, never crashes (SECURITY.md §7).

## 4. Restricted test sending

- **Intended recipient** is the selected founder, stored as `email_drafts.recipient_email` — metadata only.
- **Actual recipient** must be a server-side, env-configured, **allow-listed test address** (`TEST_EMAIL_ALLOWLIST`); resolved server-side, never client-supplied (SECURITY.md §6).
- **The distinction is displayed clearly** in UI and tracker: intended founder vs. actual test recipient are separate fields and separate labels (`outreach_events.actual_recipient_email` is the only place a real recipient appears).
- **Never send to real founders** (R-C2); **never send automatically** — sending is always an explicit, reviewed, user-initiated action (D-010).
- Validate email addresses (normalised, ≤ 254 chars); **strip CR/LF and control characters** from subject/body/recipient before message construction; use Nodemailer's structured envelope (header-injection defence).
- Apply **authentication** (valid session), **rate limiting** (database-backed, SECURITY.md §3) and the **review gate** before any send.

### Reservation-first idempotency (approved R-2, schema §11)

1. Validate session, reviewed draft, content and allow-listed recipient.
2. **Reserve:** in one transaction, re-validate the draft and insert the `send_requested` event carrying the unique `idempotency_key` plus **immutable subject/body/recipient snapshots**; **commit before SMTP**.
3. **Only the successful reservation owner** (no unique-violation) calls SMTP — sending from the stored snapshots, not later-edited content.
4. Record exactly one terminal outcome (`send_accepted` | `send_failed` | `send_unknown`) linked via `request_event_id`; outcomes never duplicate the key.
5. **Duplicates** (same key) return the existing request status without sending again; the client reuses the same key for retries of one logical request.
6. **Never automatically retry uncertain outcomes** — `send_unknown` (e.g. timeout after submission) and crashed reservations stay pending/uncertain; recovery is manual (schema §11).

Honest guarantee (schema §11): this prevents duplicate processing of one logical request; it **cannot guarantee exactly-once delivery across the DB/SMTP boundary**.

## 5. Tracking (approved `outreach_events` schema)

Event types (schema §5, exactly these 11): `draft_created`, `draft_edited`, `draft_reviewed`, `send_requested`, `send_accepted`, `send_failed`, `send_unknown`, `send_simulated`, `reply_recorded`, `follow_up_recorded`, `archived`.

Clear distinctions in UI and status language:

| State | Event / representation | Meaning |
|-------|------------------------|---------|
| Draft activity | `draft_created` / `draft_edited` / `draft_reviewed` | Content lifecycle only |
| Pending sending request | `send_requested` (no outcome yet) | Reserved, outcome not recorded — **not** a send confirmation |
| SMTP acceptance | `send_accepted` (`send_mode='test'`) | **"Provider accepted the message" — not confirmed delivery** (D-016) |
| Sending failure | `send_failed` + sanitised `error_code`/`error_message` | SMTP rejected before/at acceptance |
| Unknown outcome | `send_unknown` | Submitted but outcome uncertain; **never auto-retried**; shown as "unknown" |
| Simulated sending | `send_simulated` (`send_mode='simulated'`) | **Never contacts SMTP, never produces `send_accepted`, never counted as a genuine send** (R-3) |
| Reply | `reply_recorded` (+ `notes`) | **Manually recorded** — no inbox synchronisation |
| Follow-up | `follow_up_recorded` (+ `notes`) | **Manually recorded** — no automated follow-ups |

Prohibited everywhere: tracking pixels, fabricated open/click metrics, inbox synchronisation, automated follow-ups, reply auto-detection (schema §4.5, §14).

### Failure recovery and user-visible status

- `send_failed` → show the sanitised reason; the draft remains reviewed; the user may fix and explicitly send a new request (new key = new logical request).
- `send_unknown` / stale `send_requested` → shown as "outcome unknown — check manually"; never auto-resent; the user may inspect and either record the true outcome manually or consciously start a new request.
- Allow-list rejection → rejected before reservation, recorded as `send_failed` with a sanitised error; the UI states the recipient is not an approved test address.
- Missing SMTP config → sending disabled with an honest "not configured" state (SECURITY.md §7).

## 6. Change log

| Date | Change |
|------|--------|
| 2026-12-06 | Initial approved email strategy: content rules and template fallback, draft lifecycle with review reset, Gmail SMTP transport (unverified, D-107), restricted test sending with reservation-first idempotency, honest event tracking and failure-recovery messaging. |
| 2026-12-07 | Follow-up sourcing: two publicly documented professional addresses found, both unverified; zero inferred or independently verified, 18 unavailable. One source is a historical privacy-policy contact for a specific purpose and may be stale. MX confirms domain routing only. No founder emails, mailbox probes or paid verification were sent or performed. Test sending in a later phase must still use only an allow-listed address. See DATA_SOURCING.md for the evidence and cost assumptions. |
| 2026-12-07 | Contact-first enrichment supersedes those counts: 8 public, 0 inferred, 0 independently mailbox-verified, 19 unavailable among 27 founders. Seven newly sourced contacts were added; the historical privacy-policy address was removed from usable contacts. Sources describe hiring, general professional contact, or business collaboration and must be read in context; a hiring post does not establish that a role is still open. Syntax and MX checks are not mailbox verification. No founder was emailed and no recipient was probed. Details and costs: DATA_SOURCING.md. |
