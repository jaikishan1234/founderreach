import nodemailer from "nodemailer";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { emailDrafts, founders, outreachEvents } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { deliverTest, generatedEmailSchema, normalizeEmail, resolveTestRecipient, validAddress } from "@/lib/outreach";
import { OutreachError } from "@/server/outreach";

async function existingRequest(key:string, draftId:string) {
  const db=getDb();const [request]=await db.select().from(outreachEvents).where(eq(outreachEvents.idempotencyKey,key)).limit(1);
  if(!request)return null; if(request.draftId!==draftId)throw new OutreachError(409,"This idempotency key belongs to another draft.");
  const [outcome]=await db.select().from(outreachEvents).where(eq(outreachEvents.requestEventId,request.id)).limit(1);
  const status=outcome ? ({send_accepted:"accepted",send_failed:"failed",send_unknown:"unknown",send_simulated:"simulated"} as Record<string,string>)[outcome.eventType] ?? "pending" : "pending";
  return {status,event:outcome ?? request};
}
export async function sendDraft(id:string,key:string,mode:"test"|"simulated") {
  const duplicate=await existingRequest(key,id);if(duplicate)return duplicate;
  const env=getEnv();
  let recipient:string|null=null;
  if(mode==="test") {
    if(!env.SMTP_HOST || env.SMTP_PORT!==465 || !env.SMTP_USER || !env.SMTP_PASS || !validAddress(env.SMTP_FROM || env.SMTP_USER)) throw new OutreachError(503,"SMTP is not configured for secure test sending. Simulation is available.");
    const knownFounders=await getDb().select({email:founders.email}).from(founders);
    recipient=resolveTestRecipient(env.TEST_EMAIL_ALLOWLIST,knownFounders.map(x=>x.email));
    if(!recipient)throw new OutreachError(503,"A valid test-only recipient is required in TEST_EMAIL_ALLOWLIST.");
  }
  const db=getDb();
  const reservation=await db.transaction(async tx=>{
    const [draft]=await tx.select().from(emailDrafts).where(eq(emailDrafts.id,id)).for("update");
    if(!draft)throw new OutreachError(404,"Draft not found.");
    const [prior]=await tx.select().from(outreachEvents).where(eq(outreachEvents.idempotencyKey,key)).limit(1);if(prior){if(prior.draftId!==id)throw new OutreachError(409,"This idempotency key belongs to another draft.");return null;}
    if(draft.status!=="reviewed" || !draft.reviewedAt)throw new OutreachError(409,"Review the saved draft before sending.");
    if(!generatedEmailSchema.safeParse({subject:draft.subject,body:draft.body}).success)throw new OutreachError(422,"Invalid subject or body.");
    if(recipient && draft.recipientEmail && recipient===normalizeEmail(draft.recipientEmail)) throw new OutreachError(409,"A founder address cannot be used as a test recipient.");
    const [request]=await tx.insert(outreachEvents).values({id:crypto.randomUUID(),draftId:id,eventType:"send_requested",sendMode:mode,actualRecipientEmail:recipient,subjectSnapshot:draft.subject,bodySnapshot:draft.body,idempotencyKey:key,createdAt:sql`clock_timestamp()`}).onConflictDoNothing({target:outreachEvents.idempotencyKey}).returning();
    if(!request)return null;
    if(mode==="simulated") {const [event]=await tx.insert(outreachEvents).values({id:crypto.randomUUID(),draftId:id,eventType:"send_simulated",sendMode:"simulated",requestEventId:request.id,notes:"Simulated only; no email was sent.",createdAt:sql`clock_timestamp()`}).returning();return {request,event};}
    return {request,event:null};
  });
  if(!reservation) {const prior=await existingRequest(key,id);if(prior)return prior;throw new OutreachError(409,"Send request already exists.");}
  if(reservation.event)return {status:"simulated",event:reservation.event};
  const request=reservation.request;
  const delivery=await deliverTest(async()=>{
    const from=normalizeEmail(env.SMTP_FROM || env.SMTP_USER!);
    const transport=nodemailer.createTransport({host:env.SMTP_HOST,port:465,secure:true,auth:{user:env.SMTP_USER,pass:env.SMTP_PASS},connectionTimeout:15000,greetingTimeout:15000,socketTimeout:20000});
    return transport.sendMail({from,to:recipient!,envelope:{from,to:[recipient!]},subject:request.subjectSnapshot!,text:request.bodySnapshot!});
  });
  const result=delivery.status,messageId=delivery.messageId;
  const eventType=result==="accepted"?"send_accepted":result==="failed"?"send_failed":"send_unknown";
  const [event]=await db.insert(outreachEvents).values({id:crypto.randomUUID(),draftId:id,eventType,sendMode:"test",actualRecipientEmail:recipient,requestEventId:request.id,provider:"smtp",providerMessageId:messageId,errorCode:result==="accepted"?null:result.toUpperCase(),errorMessage:result==="failed"?"The test provider rejected or could not accept the request.":result==="unknown"?"The provider outcome is uncertain; do not retry automatically.":null}).onConflictDoNothing().returning();
  await db.update(emailDrafts).set({updatedAt:new Date()}).where(and(eq(emailDrafts.id,id),sql`${emailDrafts.status} <> 'archived'`));
  return event?{status:result,event}:await existingRequest(key,id);
}
