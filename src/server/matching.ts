type Education = { institution?: string; degree?: string; credential_name?: string; field?: string };
type Job = { company?: string };
type Subject = { skills: unknown; interests: unknown; education: unknown; experience: unknown };
type Candidate = Subject & { preferredRoles: unknown; preferredIndustries: unknown };
type Founder = Subject & { role: string };
type Startup = { industry: string; tags: unknown; description: string; careersUrl: string | null; hiringAreas?: unknown; sourceUrls?: unknown };
// Keep punctuation that distinguishes language names before stripping separators.
export function normalise(value: string) {
  return value.toLowerCase()
    .replace(/(^|[^\p{L}\p{N}])c\s*\+\+(?=$|[^\p{L}\p{N}])/gu, "$1cplusplus")
    .replace(/(^|[^\p{L}\p{N}])c\s*#(?=$|[^\p{L}\p{N}])/gu, "$1csharp")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ")
    .replace(/\bnode\s+js\b/g, "nodejs").replace(/\bnext\s+js\b/g, "nextjs")
    .replace(/\bpostgres\b/g, "postgresql").replace(/\bjs\b/g, "javascript")
    .replace(/\bts\b/g, "typescript").replace(/\bml\b/g, "machine learning")
    .replace(/\bai\b/g, "artificial intelligence").replace(/\bdev tools\b/g, "developer tools")
    .replace(/\bfinancial technology\b/g, "fintech").replace(/\bsoftware as a service\b/g, "saas");
}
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
  const companyFields = [startup.industry, ...strings(startup.tags)].filter(Boolean);
  const sources = objects<{url?:string;supports?:unknown}>(startup.sourceUrls);
  const sourceSupports = (field:string) => sources.some(s => typeof s.url === "string" && /^https?:\/\//i.test(s.url) && strings(s.supports).includes(field));
  const sourcedCompanyFields = [ ...(sourceSupports("industry") ? [startup.industry] : []), ...(sourceSupports("tags") ? strings(startup.tags) : []) ].filter(Boolean);
  const industryPairs = industries.flatMap(i => companyFields.filter(x => contains(x, i) || contains(i, x)).map(evidence => ({ interest:i, evidence:normalise(evidence) })));
  const industry = industryPairs[0]?.interest;
  const roles = unique(profile.preferredRoles);
  const role = roles.find(r => contains(founder.role, r));
  // A general company description or a careers URL is not evidence of hiring.
  // The existing dataset has no structured hiring-area field, so this can only
  // score when explicitly supplied with a source that supports that field.
  const hasHiringSource = sourceSupports("hiring_areas");
  const domainRole = hasHiringSource ? roles.find(r => strings(startup.hiringAreas).some(area => contains(area, r))) : undefined;
  const interests = unique(profile.interests), founderInterests = unique(founder.interests);
  const sharedInterests = interests.filter(i => founderInterests.includes(i));
  const companyInterests = interests.filter(i => !sharedInterests.includes(i) && sourcedCompanyFields.some(field => {
    const evidence = normalise(field);
    if (!contains(evidence, i)) return false;
    // Suppress every company field already credited by industry, including
    // equivalent variants and a preferred-industry match for the same interest.
    return !industryPairs.some(pair => pair.evidence === evidence || contains(pair.interest, i) || contains(i, pair.interest));
  }));
  const matchedInterests = [...sharedInterests, ...companyInterests];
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
  const reasons = [[breakdown.skills, `Shared skills: ${matchedSkills.join(", ")}`], [breakdown.industry, `Industry preference: ${industry}`], [breakdown.role, role ? `Your preferred role appears in the founder's title: ${role}` : `Your preferred role appears in a sourced company hiring area: ${domainRole}`], [sharedInterests.length ? breakdown.interests : 0, `Shared founder interests: ${sharedInterests.join(", ")}`], [companyInterests.length ? breakdown.interests : 0, `Your interests align with company industry or tags: ${companyInterests.join(", ")}`], [breakdown.education, educationReason], [breakdown.experience, `Shared past company: ${company?.company}`]] as [number,string][];
  const gaps = [!skills.length && "Your profile has no skills recorded.", !industries.length && "Your preferred industries are missing.", !roles.length && "Your preferred roles are missing.", !founderSkills.length && "Founder skills are not recorded.", !founderInterests.length && "Founder interests are not recorded.", !founderEducation.length && "Founder education is not recorded.", !objects<Job>(founder.experience).length && "Founder experience is not recorded.", !sourcedCompanyFields.length && "Company industry and tags lack field-level source support."].filter((x):x is string => !!x);
  return { match_score: Object.values(breakdown).reduce((a,b) => a+b,0), score_breakdown: breakdown, match_reasons: reasons.filter(([n]) => n > 0).sort((a,b) => b[0]-a[0]).slice(0,3).map(([,s]) => s), match_evidence_gaps:gaps };
}
