// Drizzle schema — docs/DATABASE_SCHEMA.md (finalised 2026-12-06, R-1…R-10 applied).
// One module per approved table per ARCHITECTURE.md §4; re-exported from index.ts.
import { sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import {
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// ─── Enums (§5, §7) ────────────────────────────────────────────────────────────

export const profileSourceEnum = pgEnum("profile_source", ["resume", "manual"]);

export const emailSourceTypeEnum = pgEnum("email_source_type", [
  "public",
  "inferred",
  "unknown",
]);

export const emailVerificationStatusEnum = pgEnum("email_verification_status", [
  "unverified",
  "valid",
  "invalid",
  "catch_all",
  "unknown",
]);

export const generationMethodEnum = pgEnum("generation_method", [
  "ai",
  "template",
  "manual",
]);

export const draftStatusEnum = pgEnum("draft_status", [
  "draft",
  "reviewed",
  "archived",
]);

export const outreachEventTypeEnum = pgEnum("outreach_event_type", [
  "draft_created",
  "draft_edited",
  "draft_reviewed",
  "send_requested",
  "send_accepted",
  "send_failed",
  "send_unknown",
  "send_simulated",
  "reply_recorded",
  "follow_up_recorded",
  "archived",
]);

export const sendModeEnum = pgEnum("send_mode", ["test", "simulated"]);

// ─── 4.1 profiles ──────────────────────────────────────────────────────────────

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  fullName: varchar("full_name", { length: 150 }).notNull(),
  // Unique; normalised (trimmed, lowercase) — application boundary.
  email: varchar("email", { length: 254 }).notNull(),
  headline: varchar("headline", { length: 200 }),
  bio: text("bio"),
  location: varchar("location", { length: 150 }),
  // Structured JSONB arrays: NOT NULL DEFAULT '[]' (R-10; shapes validated by Zod, §8.1).
  education: jsonb("education").notNull().default(sql`'[]'::jsonb`),
  experience: jsonb("experience").notNull().default(sql`'[]'::jsonb`),
  skills: jsonb("skills").notNull().default(sql`'[]'::jsonb`),
  interests: jsonb("interests").notNull().default(sql`'[]'::jsonb`),
  preferredRoles: jsonb("preferred_roles").notNull().default(sql`'[]'::jsonb`),
  preferredIndustries: jsonb("preferred_industries").notNull().default(sql`'[]'::jsonb`),
  linkedinUrl: text("linkedin_url"),
  githubUrl: text("github_url"),
  portfolioUrl: text("portfolio_url"),
  profileSource: profileSourceEnum("profile_source").notNull(),
  // NULL = not yet eligible for matching (D-007).
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  // Unique per docs/DATABASE_SCHEMA.md §4.1/§6.2 (full unique on normalised email).
  unique("profiles_email_key").on(t.email),
]);

// ─── 4.2 startups ──────────────────────────────────────────────────────────────

export const startups = pgTable(
  "startups",
  {
    id: uuid("id").primaryKey(),
    name: varchar("name", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 200 }).notNull(),
    websiteUrl: text("website_url").notNull(),
    // Unique on the normalised (lowercase) value — application boundary.
    domain: varchar("domain", { length: 253 }).notNull(),
    description: text("description").notNull(),
    industry: varchar("industry", { length: 100 }).notNull(),
    tags: jsonb("tags").notNull().default(sql`'[]'::jsonb`),
    location: varchar("location", { length: 150 }),
    foundedYear: integer("founded_year"),
    companyStage: varchar("company_stage", { length: 50 }),
    companySize: varchar("company_size", { length: 50 }),
    linkedinUrl: text("linkedin_url"),
    careersUrl: text("careers_url"),
    logoUrl: text("logo_url"),
    // Required; ≥ 1 source reference (shape §8.2; enforced by Zod at the boundary).
    sourceUrls: jsonb("source_urls").notNull(),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("startups_slug_key").on(t.slug),
    unique("startups_domain_key").on(t.domain),
    index("startups_industry_idx").on(t.industry),
    index("startups_location_idx").on(t.location),
  ],
);

// ─── 4.3 founders ──────────────────────────────────────────────────────────────

export const founders = pgTable(
  "founders",
  {
    id: uuid("id").primaryKey(),
    startupId: uuid("startup_id")
      .notNull()
      .references(() => startups.id, { onDelete: "restrict" }),
    fullName: varchar("full_name", { length: 150 }).notNull(),
    role: varchar("role", { length: 150 }).notNull(),
    headline: varchar("headline", { length: 200 }),
    bio: text("bio"),
    location: varchar("location", { length: 150 }),
    avatarUrl: text("avatar_url"),
    education: jsonb("education").notNull().default(sql`'[]'::jsonb`),
    experience: jsonb("experience").notNull().default(sql`'[]'::jsonb`),
    skills: jsonb("skills").notNull().default(sql`'[]'::jsonb`),
    interests: jsonb("interests").notNull().default(sql`'[]'::jsonb`),
    // Normalised; unique when present (partial unique index below).
    linkedinUrl: text("linkedin_url"),
    personalWebsiteUrl: text("personal_website_url"),
    // Normalised (trimmed, lowercase); nullable; intentionally non-unique (R-5).
    email: varchar("email", { length: 254 }),
    emailSourceType: emailSourceTypeEnum("email_source_type").notNull().default("unknown"),
    emailVerificationStatus: emailVerificationStatusEnum("email_verification_status")
      .notNull()
      .default("unverified"),
    emailSourceUrl: text("email_source_url"),
    emailVerificationMethod: varchar("email_verification_method", { length: 100 }),
    emailCheckedAt: timestamp("email_checked_at", { withTimezone: true }),
    // Required; ≥ 1 source reference for professional info (§8.3).
    sourceUrls: jsonb("source_urls").notNull(),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // MVP dedup composite unique (§4.3).
    unique("founders_startup_id_full_name_key").on(t.startupId, t.fullName),
    // Partial unique on LinkedIn when present: unique index on coalesce(linkedin_url, '')
    // restricted to rows where the column is non-NULL.
    uniqueIndex("founders_linkedin_url_unique")
      .on(sql`coalesce(${t.linkedinUrl}, '')`)
      .where(sql`${t.linkedinUrl} is not null`),
    index("founders_startup_id_idx").on(t.startupId),
    index("founders_email_idx").on(t.email),
    // No match-score column exists — scores are computed dynamically (D-008).
  ],
);

// ─── 4.4 email_drafts ──────────────────────────────────────────────────────────

export const emailDrafts = pgTable(
  "email_drafts",
  {
    id: uuid("id").primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    founderId: uuid("founder_id")
      .notNull()
      .references(() => founders.id, { onDelete: "restrict" }),
    // The intended founder's email — never the actual test recipient (§4.4 rules).
    recipientEmail: varchar("recipient_email", { length: 254 }),
    subject: varchar("subject", { length: 255 }).notNull(),
    body: text("body").notNull(),
    // First generated content, preserved separately from edits.
    originalSubject: varchar("original_subject", { length: 255 }),
    originalBody: text("original_body"),
    // Commonalities + evidence + match score used during generation (§8.4).
    personalisationContext: jsonb("personalisation_context").notNull().default(sql`'{}'::jsonb`),
    generationMethod: generationMethodEnum("generation_method").notNull(),
    aiModel: varchar("ai_model", { length: 100 }),
    status: draftStatusEnum("status").notNull().default("draft"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("email_drafts_profile_id_idx").on(t.profileId),
    index("email_drafts_founder_id_idx").on(t.founderId),
    index("email_drafts_status_idx").on(t.status),
    // No unique (profile_id, founder_id) — multiple drafts per founder allowed.
  ],
);

// ─── 4.5 outreach_events ───────────────────────────────────────────────────────

export const outreachEvents = pgTable(
  "outreach_events",
  {
    id: uuid("id").primaryKey(),
    draftId: uuid("draft_id")
      .notNull()
      .references(() => emailDrafts.id, { onDelete: "cascade" }),
    eventType: outreachEventTypeEnum("event_type").notNull(),
    // Only set on send-related events.
    sendMode: sendModeEnum("send_mode"),
    // The real SMTP envelope recipient (a test address) — never the founder.
    actualRecipientEmail: varchar("actual_recipient_email", { length: 254 }),
    // Immutable snapshots captured at reservation time (§10.1).
    subjectSnapshot: text("subject_snapshot"),
    bodySnapshot: text("body_snapshot"),
    provider: varchar("provider", { length: 50 }),
    providerMessageId: text("provider_message_id"),
    // Unique; set ONLY on send_requested reservations (R-2).
    idempotencyKey: uuid("idempotency_key"),
    // Self-FK: outcome events link to their send_requested reservation (R-2).
    requestEventId: uuid("request_event_id").references((): AnyPgColumn => outreachEvents.id, {
      // RESTRICT per §4.5/§9 (R-2): request events must not be deletable
      // while outcome events reference them.
      onDelete: "restrict",
    }),
    errorCode: varchar("error_code", { length: 100 }),
    errorMessage: text("error_message"),
    notes: text("notes"),
    // Append-only during normal operations (R-9) — no updated_at.
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("outreach_events_draft_id_idx").on(t.draftId),
    index("outreach_events_event_type_idx").on(t.eventType),
    unique("outreach_events_idempotency_key_key").on(t.idempotencyKey),
    // Partial unique: ≤ 1 terminal outcome per reservation (R-2).
    uniqueIndex("outreach_events_request_event_id_unique")
      .on(t.requestEventId)
      .where(sql`${t.eventType} in ('send_accepted', 'send_failed', 'send_unknown')`),
    index("outreach_events_draft_id_created_at_idx").on(t.draftId, t.createdAt),
    index("outreach_events_created_at_idx").on(t.createdAt),
    // NOTE: the request_event_id self-referencing FK is added in the migration
    // post-statement (a self-FK cannot be declared inline in the same CREATE TABLE
    // under Drizzle's emitted DDL); see drizzle/0000_phase2_schema.sql guard.
  ],
);

// ─── 4.6 rate_limits (infrastructure — no user data) ───────────────────────────

export const rateLimits = pgTable(
  "rate_limits",
  {
    // Operation-specific derived key, e.g. extract:<id>, login:<hashed-key>, login:global.
    key: varchar("key", { length: 191 }).primaryKey(),
    requestCount: integer("request_count").notNull().default(0),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("rate_limits_expires_at_idx").on(t.expiresAt),
    // Request-count invariant: CHECK (request_count >= 0).
    check("rate_limits_request_count_check", sql`${t.requestCount} >= 0`),
  ],
);