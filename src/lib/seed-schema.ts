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
});

export const founderSchema = z.object({
  startup_slug: z.string(),
  full_name: z.string().min(2),
  role: z.string().min(2),
  title: z.string().nullable(),
  education: z.array(educationEntrySchema).optional().default([]),
  skills: z.array(z.string()).optional().default([]),
  interests: z.array(z.string()).optional().default([]),
  source_urls: z.array(sourceUrlSchema).min(1),
});

export const startupsFileSchema = z.array(startupSchema).min(1);
export const foundersFileSchema = z.array(founderSchema).min(1);

export type StartupSeed = z.infer<typeof startupSchema>;
export type FounderSeed = z.infer<typeof founderSchema>;
export type SourceUrl = z.infer<typeof sourceUrlSchema>;
export type EducationEntry = z.infer<typeof educationEntrySchema>;