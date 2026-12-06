CREATE TYPE "public"."draft_status" AS ENUM('draft', 'reviewed', 'archived');--> statement-breakpoint
CREATE TYPE "public"."email_source_type" AS ENUM('public', 'inferred', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."email_verification_status" AS ENUM('unverified', 'valid', 'invalid', 'catch_all', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."generation_method" AS ENUM('ai', 'template', 'manual');--> statement-breakpoint
CREATE TYPE "public"."outreach_event_type" AS ENUM('draft_created', 'draft_edited', 'draft_reviewed', 'send_requested', 'send_accepted', 'send_failed', 'send_unknown', 'send_simulated', 'reply_recorded', 'follow_up_recorded', 'archived');--> statement-breakpoint
CREATE TYPE "public"."profile_source" AS ENUM('resume', 'manual');--> statement-breakpoint
CREATE TYPE "public"."send_mode" AS ENUM('test', 'simulated');--> statement-breakpoint
CREATE TABLE "email_drafts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"founder_id" uuid NOT NULL,
	"recipient_email" varchar(254),
	"subject" varchar(255) NOT NULL,
	"body" text NOT NULL,
	"original_subject" varchar(255),
	"original_body" text,
	"personalisation_context" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"generation_method" "generation_method" NOT NULL,
	"ai_model" varchar(100),
	"status" "draft_status" DEFAULT 'draft' NOT NULL,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "founders" (
	"id" uuid PRIMARY KEY NOT NULL,
	"startup_id" uuid NOT NULL,
	"full_name" varchar(150) NOT NULL,
	"role" varchar(150) NOT NULL,
	"headline" varchar(200),
	"bio" text,
	"location" varchar(150),
	"avatar_url" text,
	"education" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"experience" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"skills" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"interests" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"linkedin_url" text,
	"personal_website_url" text,
	"email" varchar(254),
	"email_source_type" "email_source_type" DEFAULT 'unknown' NOT NULL,
	"email_verification_status" "email_verification_status" DEFAULT 'unverified' NOT NULL,
	"email_source_url" text,
	"email_verification_method" varchar(100),
	"email_checked_at" timestamp with time zone,
	"source_urls" jsonb NOT NULL,
	"last_verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "founders_startup_id_full_name_key" UNIQUE("startup_id","full_name")
);
--> statement-breakpoint
CREATE TABLE "outreach_events" (
	"id" uuid PRIMARY KEY NOT NULL,
	"draft_id" uuid NOT NULL,
	"event_type" "outreach_event_type" NOT NULL,
	"send_mode" "send_mode",
	"actual_recipient_email" varchar(254),
	"subject_snapshot" text,
	"body_snapshot" text,
	"provider" varchar(50),
	"provider_message_id" text,
	"idempotency_key" uuid,
	"request_event_id" uuid,
	"error_code" varchar(100),
	"error_message" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "outreach_events_idempotency_key_key" UNIQUE("idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"full_name" varchar(150) NOT NULL,
	"email" varchar(254) NOT NULL,
	"headline" varchar(200),
	"bio" text,
	"location" varchar(150),
	"education" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"experience" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"skills" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"interests" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"preferred_roles" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"preferred_industries" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"linkedin_url" text,
	"github_url" text,
	"portfolio_url" text,
	"profile_source" "profile_source" NOT NULL,
	"confirmed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_email_key" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" varchar(191) PRIMARY KEY NOT NULL,
	"request_count" integer DEFAULT 0 NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "rate_limits_request_count_check" CHECK ("rate_limits"."request_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "startups" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" varchar(200) NOT NULL,
	"slug" varchar(200) NOT NULL,
	"website_url" text NOT NULL,
	"domain" varchar(253) NOT NULL,
	"description" text NOT NULL,
	"industry" varchar(100) NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"location" varchar(150),
	"founded_year" integer,
	"company_stage" varchar(50),
	"company_size" varchar(50),
	"linkedin_url" text,
	"careers_url" text,
	"logo_url" text,
	"source_urls" jsonb NOT NULL,
	"last_verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "startups_slug_key" UNIQUE("slug"),
	CONSTRAINT "startups_domain_key" UNIQUE("domain")
);
--> statement-breakpoint
ALTER TABLE "email_drafts" ADD CONSTRAINT "email_drafts_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_drafts" ADD CONSTRAINT "email_drafts_founder_id_founders_id_fk" FOREIGN KEY ("founder_id") REFERENCES "public"."founders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "founders" ADD CONSTRAINT "founders_startup_id_startups_id_fk" FOREIGN KEY ("startup_id") REFERENCES "public"."startups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "outreach_events" ADD CONSTRAINT "outreach_events_draft_id_email_drafts_id_fk" FOREIGN KEY ("draft_id") REFERENCES "public"."email_drafts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "outreach_events" ADD CONSTRAINT "outreach_events_request_event_id_outreach_events_id_fk" FOREIGN KEY ("request_event_id") REFERENCES "public"."outreach_events"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "email_drafts_profile_id_idx" ON "email_drafts" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "email_drafts_founder_id_idx" ON "email_drafts" USING btree ("founder_id");--> statement-breakpoint
CREATE INDEX "email_drafts_status_idx" ON "email_drafts" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "founders_linkedin_url_unique" ON "founders" USING btree (coalesce("linkedin_url", '')) WHERE "founders"."linkedin_url" is not null;--> statement-breakpoint
CREATE INDEX "founders_startup_id_idx" ON "founders" USING btree ("startup_id");--> statement-breakpoint
CREATE INDEX "founders_email_idx" ON "founders" USING btree ("email");--> statement-breakpoint
CREATE INDEX "outreach_events_draft_id_idx" ON "outreach_events" USING btree ("draft_id");--> statement-breakpoint
CREATE INDEX "outreach_events_event_type_idx" ON "outreach_events" USING btree ("event_type");--> statement-breakpoint
CREATE UNIQUE INDEX "outreach_events_request_event_id_unique" ON "outreach_events" USING btree ("request_event_id") WHERE "outreach_events"."event_type" in ('send_accepted', 'send_failed', 'send_unknown');--> statement-breakpoint
CREATE INDEX "outreach_events_draft_id_created_at_idx" ON "outreach_events" USING btree ("draft_id","created_at");--> statement-breakpoint
CREATE INDEX "outreach_events_created_at_idx" ON "outreach_events" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "rate_limits_expires_at_idx" ON "rate_limits" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "startups_industry_idx" ON "startups" USING btree ("industry");--> statement-breakpoint
CREATE INDEX "startups_location_idx" ON "startups" USING btree ("location");