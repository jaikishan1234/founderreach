import { z } from "zod";

const text = (max: number) => z.string().trim().max(max).default("");
const list = z.array(z.string().trim().min(1).max(150)).max(100).default([]);
export const educationSchema = z.object({ institution: text(200), degree: text(150), field: text(150), start_year: z.number().int().min(1900).max(2100).nullable().optional(), end_year: z.number().int().min(1900).max(2100).nullable().optional() });
export const experienceSchema = z.object({ company: text(200), role: text(150), start_date: text(30), end_date: text(30), summary: text(1000) });
const url = z.string().trim().max(2048).refine(v => !v || /^https?:\/\//i.test(v) && URL.canParse(v), "Enter a valid http(s) URL").default("");
export const profileSchema = z.object({
  fullName: z.string().trim().min(1).max(150), email: z.string().trim().toLowerCase().email().max(254),
  headline: text(200), bio: text(5000), location: text(150), education: z.array(educationSchema).max(30).default([]), experience: z.array(experienceSchema).max(30).default([]),
  skills: list, interests: list, preferredRoles: list, preferredIndustries: list,
  linkedinUrl: url, githubUrl: url, portfolioUrl: url,
});
export type ProfileInput = z.infer<typeof profileSchema>;
export const extractedSchema = profileSchema.partial().strict();

const names: Record<string, string> = { full_name:"fullName", preferred_roles:"preferredRoles", preferred_industries:"preferredIndustries", linkedin_url:"linkedinUrl", github_url:"githubUrl", portfolio_url:"portfolioUrl", profile_source:"profileSource", confirmed_at:"confirmedAt", created_at:"createdAt", updated_at:"updatedAt" };
const reverseNames = Object.fromEntries(Object.entries(names).map(([snake, camel]) => [camel, snake]));
export function profileFromApi(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [names[key] ?? key, item]));
}
export function profileToApi<T extends object>(value: T): Record<string, unknown> {
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [reverseNames[key] ?? key, item]));
}
