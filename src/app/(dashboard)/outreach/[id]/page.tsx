import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getDraft,OutreachError } from "@/server/outreach";
import { getEnv } from "@/lib/env";
import { resolveTestRecipient } from "@/lib/outreach";
import { getDb } from "@/db";
import { founders } from "@/db/schema";
import { Composer } from "./composer";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!z.string().uuid().safeParse(id).success)notFound();let row:Awaited<ReturnType<typeof getDraft>>;try{row=await getDraft(id);}catch(e){if(e instanceof OutreachError && e.status===404)notFound();throw e;}
 const env=getEnv();const founderEmails=await getDb().select({email:founders.email}).from(founders);const recipient=resolveTestRecipient(env.TEST_EMAIL_ALLOWLIST,founderEmails.map(x=>x.email));const smtpReady=!!(recipient&&env.SMTP_HOST&&env.SMTP_PORT===465&&env.SMTP_USER&&env.SMTP_PASS&&(env.SMTP_FROM||env.SMTP_USER));
 return <main className="mx-auto max-w-6xl px-5 py-10"><Link href="/outreach" className="text-sm font-medium text-violet-700">← All outreach</Link><div className="mt-5"><p className="text-sm font-semibold uppercase tracking-widest text-violet-600">Email composer</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Write to {row.founder.fullName}</h1><p className="mt-2 text-slate-500">{row.founder.role} · {row.startup.name}</p></div><Composer initial={JSON.parse(JSON.stringify(row))} testRecipient={recipient} smtpReady={smtpReady}/></main>;
}
