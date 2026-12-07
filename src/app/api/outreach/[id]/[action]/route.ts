import { apiError } from "@/server/api-envelope";
import { eventSchema,sendSchema } from "@/lib/outreach";
import { addManualEvent,archiveDraft,editDraft,generateEmail,generationData,getDraft,reviewDraft } from "@/server/outreach";
import { sendDraft } from "@/server/send";
import { guard,handleError,parseBody,validId,outreachOk } from "@/server/outreach-handler";
export const runtime="nodejs";
export async function POST(request:Request,{params}:{params:Promise<{id:string;action:string}>}){
 const {id,action}=await params;const denied=await guard(request,true,action==="send"?"send":action==="generate"?"generate":undefined);if(denied)return denied;if(!validId(id))return apiError(404,"NOT_FOUND","Draft not found.");
 try {
  if(action==="review")return outreachOk(await reviewDraft(id));
  if(action==="archive")return outreachOk(await archiveDraft(id));
  if(action==="generate"){const {draft}=await getDraft(id);const data=await generationData(draft.founderId);const generated=await generateEmail(data.facts);return outreachOk(await editDraft(id,{subject:generated.subject,body:generated.body},generated,data.facts));}
  if(action==="events"){const input=await parseBody(request,eventSchema);if(!input)return apiError(422,"VALIDATION_ERROR","Choose a manual event and provide notes.");return outreachOk(await addManualEvent(id,input.event_type,input.notes));}
  if(action==="send"){const input=await parseBody(request,sendSchema);if(!input)return apiError(422,"VALIDATION_ERROR","A valid idempotency key is required.");return outreachOk(await sendDraft(id,input.idempotency_key,input.mode));}
  return apiError(404,"NOT_FOUND","Action not found.");
 }catch(e){return handleError(e);}
}
