type Education = { institution?: string; degree?: string; credential_name?: string; field?: string };
type Job = { company?: string };
type Subject = { skills: unknown; interests: unknown; education: unknown; experience: unknown };
type Candidate = Subject & { preferredRoles: unknown; preferredIndustries: unknown };
type Founder = Subject & { role: string };
type Startup = { industry: string; tags: unknown; description: string; careersUrl: string | null };
const aliases: Record<string,string> = { js: "javascript", ts: "typescript", ml: "machine learning", ai: "artificial intelligence" };
export function normalise(value: string) { const v = value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " "); return aliases[v] ?? v; }
const strings = (v: unknown): string[] => Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!normalise(x)) : [];
const unique = (v: unknown) => [...new Set(strings(v).map(normalise))];
const objects = <T>(v: unknown): T[] => Array.isArray(v) ? v.filter(x => x && typeof x === "object") as T[] : [];
const contains = (haystack: string, needle: string) => (` ${normalise(haystack)} `).includes(` ${normalise(needle)} `);
// The specification does not enumerate families. Recognize only explicit, known
// institution systems; never infer a family from a generic word like "university".
function institutionFamily(name: string): string | null {
  const n = normalise(name);
  if (/^(iit|indian institute of technology)( |$)/.test(n)) return "iit";
  if (/^(iim|indian institute of management)( |$)/.test(n)) return "iim";
  if (/^(nit|national institute of technology)( |$)/.test(n)) return "nit";
  if (/^(bits|birla institute of technology and science)( |$)/.test(n)) return "bits";
  return null;
}
export function match(profile: Candidate, founder: Founder, startup: Startup) {
  const skills = unique(profile.skills), founderSkills = unique(founder.skills);
  const matchedSkills = skills.filter(s => founderSkills.includes(s));
  const industries = unique(profile.preferredIndustries);
  const industry = industries.find(i => [startup.industry, ...strings(startup.tags)].some(x => contains(x, i) || contains(i, x)));
  const roles = unique(profile.preferredRoles);
  const role = roles.find(r => contains(founder.role, r));
  const domainRole = roles.find(r => contains(startup.description, r));
  const interests = unique(profile.interests), founderInterests = unique(founder.interests);
  const matchedInterests = interests.filter(i => founderInterests.includes(i));
  const education = objects<Education>(profile.education), founderEducation = objects<Education>(founder.education);
  const school = education.find(e => e.institution && founderEducation.some(f => f.institution && normalise(e.institution!) === normalise(f.institution)));
  const familyMatch = education.flatMap(e => founderEducation.map(f => ({e,f}))).find(({e,f}) => {
    if (!e.institution || !f.institution) return false;
    const family = institutionFamily(e.institution);
    if (!family || family !== institutionFamily(f.institution)) return false;
    return !!e.field && !!f.field && !!normalise(e.field) && normalise(e.field) === normalise(f.field);
  });
  const company = objects<Job>(profile.experience).find(e => e.company && objects<Job>(founder.experience).some(f => f.company && normalise(e.company!) === normalise(f.company)));
  const breakdown = { skills: skills.length ? Math.round(30 * matchedSkills.length / skills.length) : 0, industry: industry ? 25 : 0, role: role ? 20 : domainRole ? 10 : 0, interests: interests.length ? Math.round(Math.min(10, 10 * matchedInterests.length / Math.min(interests.length, 2))) : 0, education: school ? 10 : familyMatch ? 5 : 0, experience: company ? 5 : 0 };
  const educationReason = school ? `Shared institution: ${school.institution}` : `Related institutions and shared study: ${familyMatch?.e.institution} and ${familyMatch?.f.institution}`;
  const reasons = [[breakdown.skills, `Shared skills: ${matchedSkills.join(", ")}`], [breakdown.industry, `Industry interest: ${industry}`], [breakdown.role, role ? `Your preferred role appears in the founder's title: ${role}` : `Your preferred role appears in the company description: ${domainRole}`], [breakdown.interests, `Shared interests: ${matchedInterests.join(", ")}`], [breakdown.education, educationReason], [breakdown.experience, `Shared past company: ${company?.company}`]] as [number,string][];
  return { match_score: Object.values(breakdown).reduce((a,b) => a+b,0), score_breakdown: breakdown, match_reasons: reasons.filter(([n]) => n > 0).sort((a,b) => b[0]-a[0]).slice(0,3).map(([,s]) => s) };
}
