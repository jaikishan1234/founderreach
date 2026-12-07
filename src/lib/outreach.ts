import { z } from "zod";

const noControls = (s: string) => !/[\x00-\x1f\x7f]/.test(s);
export const subjectSchema = z.string().trim().min(1).max(255).refine(noControls, "Subject must not contain control characters.");
export const bodySchema = z.string().trim().min(1).max(12000).refine(s => !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(s), "Body contains invalid characters.");
export const generatedEmailSchema = z.object({ subject: subjectSchema, body: bodySchema });
export const editSchema = z.object({subject:subjectSchema.optional(),body:bodySchema.optional()}).strict().refine(x => x.subject !== undefined || x.body !== undefined);
export const createSchema = z.object({founder_id:z.string().uuid(),notes:z.string().trim().max(2000).optional()}).strict();
export const sendSchema = z.object({idempotency_key:z.string().uuid(),mode:z.enum(["test","simulated"]).default("test")}).strict();
export const eventSchema = z.object({event_type:z.enum(["reply_recorded","follow_up_recorded"]),notes:z.string().trim().min(1).max(2000)}).strict();

export function normalizeEmail(value: string) { return value.trim().toLowerCase(); }
export function validAddress(value: string) { return noControls(value) && z.string().email().max(254).safeParse(value).success; }
export function resolveTestRecipient(raw: string | undefined, founderEmails: (string | null)[]) {
  const addresses = (raw ?? "").split(",").map(normalizeEmail).filter(Boolean);
  if (!addresses.length || addresses.some(x => !validAddress(x))) return null;
  const founders = new Set(founderEmails.filter((x): x is string => !!x).map(normalizeEmail));
  return founders.has(addresses[0]) ? null : addresses[0];
}
export function classifySmtpError(error: unknown): "failed" | "unknown" {
  const e = error as {code?:string; responseCode?:number; command?:string};
  // Explicit SMTP rejections and connection/auth failures occur before acceptance;
  // a lost connection or timeout after submission can have an uncertain outcome.
  if (typeof e?.responseCode === "number" && e.responseCode >= 400) return "failed";
  if (["EAUTH","ECONNREFUSED","EDNS","ENOTFOUND","ETLS"].includes(e?.code ?? "")) return "failed";
  return "unknown";
}
export async function deliverTest(send:()=>Promise<{accepted:unknown[];messageId?:string}>) {
  try {const info=await send();return {status:info.accepted.length ? "accepted" as const : "failed" as const,messageId:info.messageId ?? null};}
  catch(error){return {status:classifySmtpError(error),messageId:null};}
}
export function changedContent(old: {subject:string;body:string}, update: {subject?:string;body?:string}) {
  return (update.subject !== undefined && update.subject !== old.subject) || (update.body !== undefined && update.body !== old.body);
}

export type GenerationFacts = {candidate:{name:string;headline:string|null;skills:string[];preferredRoles:string[]}; founder:{name:string;role:string}; startup:{name:string;description:string;industry:string}; match:{match_score:number;match_reasons:string[]}};
export function hasUnsupportedClaims(email:{subject:string;body:string},facts:GenerationFacts) {
  void facts; // Reserved for future evidence-aware validation.
  const text=`${email.subject} ${email.body}`.toLowerCase();
  if (/\b(hiring|vacanc(?:y|ies)|open positions?|job openings?|recruiting|actively seeking (?:an? )?(?:engineer|developer|candidate)|(?:expand(?:ing|s)?|grow(?:ing|s)?|scal(?:e|ing|es)|build(?:ing|s)?) (?:your |the |its |their |an? )?(?:engineering |development |technical )?team)\b/.test(text)) return true;
  if (/\b(?:open|available|current)\s+(?:roles?|positions?|jobs?|opportunities)\b|\b(?:your |the |its |their )?(?:engineering |development |technical )?team\s+(?:is|are|has been)\s+(?:growing|expanding|scaling|recruiting)\b|\b(?:you|your team|the company)\s+(?:are|is)\s+(?:looking|searching)\s+for\s+(?:an?\s+)?(?:software\s+)?(?:engineer|developer|candidate)/.test(text)) return true;
  // No company technology-stack facts are provided to this generator. Even a
  // shared skill is evidence about the people, not the company's stack.
  if (/(?<!full[- ])\bstack\b/i.test(text)) return true;
  if (/\b(?:tech(?:nology)?(?:\s+stack)?|engineering stack|stack)\s+(?:stack\s+)?(?:aligns?|matches?|uses?|includes?|consists?)\b|\b(?:tech(?:nology)?|engineering) stack\b|\b(?:your|their|the company's|the team(?:'s|’s))\s+(?:stack|technolog(?:y|ies)|tools)\b|\b(?:your team|your company|you|the company)\s+(?:uses?|utili[sz]es?|builds? with|works? with)\b/i.test(text)) return true;
  if (/\b(as (?:we|you) (?:discussed|met)|remember (?:when|our)|great (?:meeting|speaking)|following up on our (?:call|conversation))\b/.test(text)) return true;
  if (/\b(we (?:both|also|have both)|both of us|our shared|we share|fellow alumn(?:us|a|i))\b/.test(text)) return true;
  return false;
}
const nameKey = (name:string) => name.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim().replace(/\s+/g," ");
const escapePattern = (text:string) => text.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
/** Conservative checks for obvious identity reversal; unverifiable prose still needs review. */
export function hasCorrectEmailIdentities(body:string, facts:GenerationFacts) {
  const lines=body.trim().split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  if(lines.length<2)return false;
  const greeting=lines[0].match(/^(?:hi|hello|dear|hey)\s+(.+?)[,!:;.]*$/i);
  if(!greeting)return false;
  const sender=nameKey(facts.candidate.name), recipient=nameKey(facts.founder.name);
  if(!sender || !recipient)return false;
  const senderFirst=sender.split(" ")[0], recipientFirst=recipient.split(" ")[0];
  const recipientNames=new Set([recipient,...(recipientFirst!==senderFirst?[recipientFirst]:[])]);
  const senderNames=new Set([sender,...(recipientFirst!==senderFirst?[senderFirst]:[])]);
  if(!recipientNames.has(nameKey(greeting[1])))return false;
  if(!/\b(?:i|my|me)\b/i.test(lines.slice(1,-1).join(" ")))return false;
  const signature=lines.at(-1)!.replace(/^(?:best(?: regards| wishes)?|regards|sincerely|thanks|thank you|warm regards)[,!:;\s]+/i,"");
  if(!senderNames.has(nameKey(signature)))return false;
  // Reject the selected founder introducing themselves as the writer, even
  // when a generated greeting and signature happen to be correct.
  const founderNames=[facts.founder.name,...(senderFirst!==recipientFirst?[facts.founder.name.split(/\s+/)[0]]:[])].filter(Boolean).map(escapePattern).join("|");
  if(new RegExp(`\\b(?:i\\s+am|i['’]m|my name is|this is)\\s+(?:${founderNames})(?=$|[^\\p{L}\\p{N}])`,"iu").test(body))return false;
  const founderRole=/\b(?:co[ -]?founder|founder|chief executive officer|chief technology officer|ceo|cto)\b/i;
  if(founderRole.test(facts.founder.role) && !founderRole.test(facts.candidate.headline ?? "") && /\b(?:i\s+am|i['’]m)\s+(?:the |a |an )?(?:co[ -]?founder|founder|chief executive officer|chief technology officer|ceo|cto)\b/i.test(body))return false;
  return true;
}
export function templateEmail(f: GenerationFacts) {
  const intro = f.candidate.headline ? `My name is ${f.candidate.name}, and my background includes ${f.candidate.headline}.` : `My name is ${f.candidate.name}, and I am exploring opportunities to contribute to a technology team.`;
  const role = f.candidate.preferredRoles[0] ? ` I am especially interested in ${f.candidate.preferredRoles[0]} roles.` : "";
  const skill = f.candidate.skills.length ? ` My profile includes ${f.candidate.skills.slice(0,3).join(", ")}.` : "";
  const observation = f.startup.description.split(/\s+/).slice(0,30).join(" ").trim();
  return {subject:`A question about ${f.startup.name}`.slice(0,255),body:`Hi ${f.founder.name},\n\n${intro}${role}${skill}\n\nI came across ${f.startup.name} and its work in ${f.startup.industry}. ${observation}\n\nI would appreciate the chance to learn more about your work and how someone with my background might contribute. If you are open to it, would you be willing to have a short conversation? I would be glad to share more context about my experience. I know your time is valuable, so even a brief response or a pointer to the right person would be appreciated.\n\nThank you for considering my note.\n\nBest,\n${f.candidate.name}`};
}
