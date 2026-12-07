# FounderReach — UI/UX Specification

Status: **Approved design direction (2026-12-06).** Visual companion to `docs/PRODUCT_SPEC.md`. Layout descriptions are inspiration-grade, not pixel-perfect templates.

## Phase 8 implementation (2026-12-07)

The public `/` page now uses Liftoff's centred editorial hierarchy, Contra's confident mixed typography and Strategy Sculptors' modular composition as inspiration. It presents an explicitly illustrative product preview, seed-derived dataset counts, the four-step workflow and the restricted-test-send limitation; it does not load a private user profile. The Launch App link goes to `/login` (authenticated users are redirected by the existing proxy).

The authenticated workspace uses a violet-accented sidebar on desktop and horizontally scrollable navigation on smaller screens. The dashboard shows live founder, profile, draft and accepted-test-send information and recent real activity. Discovery uses responsive cards, search and filters; founder pages separate company information, background, evidence gaps, contact status and sources. Profile/onboarding has a labelled PDF selection/drop area and manual-entry form. The composer presents intended and actual test recipients in separate panels, and the tracker uses readable statuses and real activity. Loading and error states, keyboard focus and responsive layouts share the workspace style. Existing matching, review and send rules remain unchanged.

All 12 images in `reference/ui/` were visually inspected: landing-02 is Liftoff, landing-03 is Contra and landing-01 is Strategy Sculptors; the dashboard, discovery, founder profile, composer, tracker, resume and onboarding references informed their respective surfaces. No reference assets are embedded in the product.

---

## 1. Design direction

- Modern, professional SaaS interface; **light mode only** for MVP.
- Primary accent **violet `#7C3AED`**; main background **`#F8FAFC`**; white cards with subtle borders.
- **Geist** typography; **Lucide** icons; **Tailwind CSS + shadcn/ui** (D-017).
- Collapsible desktop sidebar; responsive mobile navigation; desktop-first but mobile-friendly.
- Minimal animation (150–200 ms transitions only); no decorative motion.
- Accessibility: WCAG-compliant contrast, visible focus states, full keyboard navigation, labelled form controls. Status conveyed by colour **plus** text or icon — never colour alone.

## 2. Reference images

Selected references (visual inspiration only — do not copy third-party logos, brand identities, illustrations or unrelated features):

| File | Inspires |
|------|----------|
| `reference/ui/dashboard-01.webp`, `dashboard-02.webp` | Dashboard layout, card composition |
| `reference/ui/discovery-01.webp`, `discovery-02.webp` | Founder card grid, search/filter organisation (contact-list reference) |
| `reference/ui/founder-profile-01.webp` | Two-column founder profile |
| `reference/ui/email-composer-01.webp` | Full-page composer |
| `reference/ui/outreach-01.webp` | Tracker table with badges |
| `reference/ui/onboarding-01.jpg`, `resume-upload-01.jpg` | Onboarding form + stepper, upload flow |

*(Note: `onboarding-01` and `resume-upload-01` exist as `.jpg`, not `.webp`.)*

**Approved adaptations:**
- **Dashboard** — soft violet styling combined with structured information hierarchy (not decorative-only panels).
- **Discovery** — responsive founder card grid with search and filters; contact-list reference for information organisation.
- **Founder profile** — two-column: summary/identity on one side, detailed professional background on the other.
- **Email composer** — full-page editor with personalisation context alongside on larger screens (stacked on mobile).
- **Outreach tracker** — clean table with status badges, filters and row actions.
- **Resume upload** — drag-and-drop PDF upload, file details, progress, manual-entry alternative.
- **Onboarding** — main form area with a progress stepper.

## 3. Design system

### 3.1 Colour tokens (semantic)
| Token | Value / source | Use |
|-------|----------------|-----|
| `--background` | `#F8FAFC` | Page background |
| `--card` | `#FFFFFF` | Cards, panels |
| `--border` | slate-200 (`#E2E8F0`) | Subtle borders, dividers |
| `--primary` | `#7C3AED` | Primary buttons, active nav, links, focus rings |
| `--primary-foreground` | white | Text on primary |
| `--muted` / `--muted-foreground` | slate-100 / slate-500 | Secondary surfaces, helper text |
| `--foreground` | slate-900 | Primary text |
| `--success` | green-600 + ✓ | e.g. reviewed, send accepted (with text label) |
| `--warning` | amber-600 + ⚠ | uncertain outcomes, unverified email status |
| `--danger` | red-600 + ✕/icon | errors, destructive actions |
| `--info` | blue-600 + ℹ | simulated-send badge, neutral notices |

All semantic colours ship with an icon or text label in components (badges, toasts, tables).

### 3.2 Typography (Geist)
| Level | Size / weight | Use |
|-------|---------------|-----|
| H1 | 24–28px / 600 | Page titles |
| H2 | 18–20px / 600 | Section headings in cards/panels |
| H3 | 15–16px / 600 | Card titles, table headers |
| Body | 14px / 400 | Default text, form inputs |
| Small | 12–13px / 400 | Helper text, timestamps, badges |
| Mono | Geist Mono, 13px | Emails, ids, event codes |

### 3.3 Spacing, radii, elevation
- Spacing scale: 4px base (4/8/12/16/24/32/48). Card padding 16–24px; page gutter 24px desktop, 16px mobile.
- Radii: cards/buttons/inputs `8px` (`rounded-lg`); badges/pills `9999px` (full).
- Elevation: flat by default — white cards with 1px border; shadow only on dropdowns, popovers and toasts (`shadow-md`).

### 3.4 Components (shadcn/ui base)
- **Buttons:** primary (violet fill), secondary (white + border), ghost, destructive (red). Sizes sm/default. Loading state = spinner + disabled label ("Sending…"). Icons left of label where meaningful.
- **Form controls:** labelled inputs, inline field-level validation errors (red text + icon below the field), helper text in muted small. Selects/filters in a toolbar row above content.
- **Cards:** white, 1px border, `rounded-lg`, optional H3 title row with action slot.
- **Badges (status):** pill, tinted background + darker text + optional icon. Vocabulary: `Draft` (slate), `Reviewed` (green ✓), `Archived` (slate), `Test send` (violet), `Simulated` (blue ℹ), `Accepted` (green, labelled "accepted, not delivered"), `Failed` (red), `Uncertain` (amber ⚠).
- **Tables:** compact rows, H3-sized header, zebra-free, row actions right-aligned (icon buttons with tooltips). Filters above the table; empty state inside the table area.
- **Sidebar & page headers:** sidebar (desktop, collapsible to icon rail) with nav items + Lucide icons; mobile: top bar with hamburger → slide-in nav. Every page has an H1 header row with optional description and primary action.
- **Skeletons & loading:** skeleton blocks matching final layout (card grid → 6 skeleton cards; table → 5 skeleton rows); spinners only for short inline actions.
- **Toasts & inline validation:** toasts (bottom-right) for save/success and failures with retry; destructive confirmations use modal dialogs, not toasts. Field errors inline (see above).
- **Empty & error states:** centred icon + short message + single action button (e.g. "No drafts yet — Discover founders"; "Couldn't load founders — Retry").

### 3.5 Responsive behaviour
- ≥1024px: collapsible sidebar + content max-width ~1200px; composer shows context panel beside the editor.
- 768–1023px: sidebar collapsed to icons; card grids 2-column.
- <768px: top bar + hamburger nav; single-column cards; composer stacks context below the editor; tables become stacked card rows (or horizontal scroll with sticky first column).

## 4. Screen layouts (text wireframes)

**`/login`** — centred card (max-w-sm): product name, password field, primary "Sign in" button, inline error area. Nothing else.

**`/onboarding`** — two zones: left/top progress stepper (Upload → Extract → Review → Confirm), right/main form area. Upload state: dropzone card with file details, progress, error + "Enter manually instead". Review state: sectioned editable form (education, experience, skills, interests, preferred roles/industries) + sticky "Confirm profile" bar.

**`/dashboard`** — page header; grid of status cards: profile status (with CTA if unconfirmed), founders available, saved drafts, test-send activity; below: recent activity list; quick actions as buttons in the header.

**`/discover`** — header + search input; filter toolbar (industry, role, attribute selects); responsive card grid (3/2/1 columns) — each card: name, role, startup, score badge, 2–3 match-reason lines, "View Profile" + "Generate Email" buttons. Empty/no-match/error states replace the grid.

**`/founders/[id]`** — two-column: left = identity summary (name, role, startup link, location, email block with source/verification, source links, "Generate Email" primary); right = stacked sections: startup overview, education, experience, skills, interests, "Why You Match". Missing sections show "Not available in our curated record".

**`/outreach/[id]` (composer)** — full page: header with founder identity + intended recipient (email) and clearly separated "Test recipient: …" chip; main editor (subject input, body textarea); right rail (≥lg): personalisation context panel + generation method; sticky action bar: Save Draft · Regenerate · Mark Reviewed · Send Test Email (disabled until reviewed) + honest send-status banner.

**`/outreach`** — header; toolbar: search + status filter + archived toggle; table: Founder · Startup · Subject · Status badge · Last activity · Actions (view, archive); footer links per row to detail. Detail = same page or slide-over with event timeline (chronological list with type badge, mode badge, timestamps, notes) and "Record reply" / "Record follow-up" actions.

**`/profile`** — page header; form mirroring onboarding review sections (pre-filled from confirmed profile); sticky save bar; separate danger zone at bottom: "Delete profile" with confirmation modal explaining cascade.

## 5. Accessibility checklist

- All interactive elements reachable and operable by keyboard; visible `:focus-visible` rings (violet).
- Every input has a `<label>`; errors announced via `aria-describedby`/`role="alert"`.
- Status badges pair colour with text/icon; contrast ≥ 4.5:1 for text.
- Skeletons announced politely (`aria-busy`); toasts use `role="status"`/`role="alert"`.
- Destructive actions (delete profile, regenerate) require explicit confirmation dialogs.
