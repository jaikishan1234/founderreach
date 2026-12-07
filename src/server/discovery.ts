import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { founders, startups } from "@/db/schema";
import { getProfile } from "@/server/profile";
import { match } from "@/server/matching";

export async function founderRows() { return getDb().select({ founder: founders, startup: startups }).from(founders).innerJoin(startups, eq(founders.startupId, startups.id)); }
export async function rankedFounders(filters: { q?: string; industry?: string; location?: string; company_stage?: string }) {
  const profile = await getProfile(); if (!profile?.confirmedAt) return null;
  const rows = await founderRows();
  const has = (s: string | null, q?: string) => !q || (s ?? "").toLowerCase().includes(q.toLowerCase());
  return rows.filter(({founder:f,startup:s}) => has([f.fullName,f.role,f.headline,f.bio,s.name,s.description,s.industry, JSON.stringify(f.skills), JSON.stringify(s.tags)].join(" "), filters.q) && has(s.industry, filters.industry) && has([f.location,s.location].join(" "), filters.location) && has(s.companyStage, filters.company_stage))
    .map(row => ({...row, ...match(profile, row.founder, row.startup)}))
    .sort((a,b) => b.match_score-a.match_score || b.score_breakdown.skills-a.score_breakdown.skills || b.score_breakdown.industry-a.score_breakdown.industry || a.founder.fullName.localeCompare(b.founder.fullName) || a.founder.id.localeCompare(b.founder.id));
}
