// Zod schemas for seed data validation (docs/DATA_SOURCING.md §5).
import { z } from "zod";

export const provenanceSchema = z.object({
  url: z.string().url(),
  source_type: z.enum(["official_website", "startup_directory", "news_article", "job_board", "social_media", "other"]),
  accessed_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be ISO date YYYY-MM-DD"),
});

export const sourceUrlSchema = provenanceSchema.extend({
  supports: z.array(z.string()).min(1),
});

export const educationEntrySchema = z.object({
  credential_name: z.string().min(1),
  field: z.string().optional(),
  institution: z.string().min(1),
  provenance: provenanceSchema,
});

export const startupSchema = z.object({
  name: z.string().min(2),
  slug: z.string().regex(/^[a-z0-9-]+$/).nullable(),
  website_url: z.string().url().nullable(),
  domain: z.string().nullable(),
  description: z.string().nullable(),
  industry: z.string().nullable(),
  tags: z.array(z.string()).nullable(),
  location: z.string().nullable(),
  founded_year: z.number().int().nullable(),
  company_stage: z.string().nullable(),
  company_size: z.string().nullable(),
  linkedin_url: z.string().url().nullable(),
  careers_url: z.string().url().nullable(),
  logo_url: z.string().url().nullable(),
  source_urls: z.array(sourceUrlSchema).min(1),
  audit_update_fields: z.array(z.enum(["description", "source_urls"])).optional().default([]),
});

export const founderSchema = z.object({
  startup_slug: z.string(),
  full_name: z.string().min(2),
  role: z.string().min(2),
  title: z.string().nullable(),
  education: z.array(educationEntrySchema).optional().default([]),
  skills: z.array(z.string()).optional().default([]),
  interests: z.array(z.string()).optional().default([]),
  experience: z.array(z.object({company:z.string().min(1),role:z.string().optional(),summary:z.string().optional()})).optional().default([]),
  email: z.string().trim().toLowerCase().email().max(254).nullable().optional(),
  email_source_type: z.enum(["public", "inferred", "unknown"]).optional(),
  email_source_url: z.string().url().nullable().optional(),
  email_verification_status: z.enum(["unverified", "valid", "invalid", "catch_all", "unknown"]).optional(),
  email_verification_method: z.string().max(100).nullable().optional(),
  email_checked_at: z.iso.datetime().nullable().optional(),
  audit_update_fields: z.array(z.enum(["role", "title", "education", "experience", "skills", "interests", "source_urls", "email"])).optional().default([]),
  source_urls: z.array(sourceUrlSchema).min(1),
}).superRefine((f,ctx) => {
  if (f.email && (!f.email_source_url || !f.email_source_type || f.email_source_type === "unknown")) ctx.addIssue({code:"custom",message:"An email requires a public or inferred source and source URL",path:["email"]});
  if (f.email_source_type === "inferred" && f.email_verification_status === "valid") ctx.addIssue({code:"custom",message:"Inferred addresses cannot be marked valid",path:["email_verification_status"]});
  if (f.audit_update_fields.includes("email") && f.email === undefined) ctx.addIssue({code:"custom",message:"Email updates require a sourced address or explicit null",path:["email"]});
  if (f.audit_update_fields.includes("email") && f.email === null && (f.email_source_type !== "unknown" || f.email_source_url != null || f.email_verification_status !== "unknown" || f.email_verification_method != null || f.email_checked_at != null)) ctx.addIssue({code:"custom",message:"Clearing an email requires unknown status and cleared metadata",path:["email"]});
});

export const startupsFileSchema = z.array(startupSchema).min(1);
export const foundersFileSchema = z.array(founderSchema).min(1);

export type StartupSeed = z.infer<typeof startupSchema>;
export type FounderSeed = z.infer<typeof founderSchema>;
export type SourceUrl = z.infer<typeof sourceUrlSchema>;
export type EducationEntry = z.infer<typeof educationEntrySchema>;
