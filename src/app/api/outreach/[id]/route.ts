import { apiError } from "@/server/api-envelope";
import { editSchema } from "@/lib/outreach";
import { editDraft,getDraft } from "@/server/outreach";
import { guard,handleError,parseBody,validId,outreachOk } from "@/server/outreach-handler";
export const runtime="nodejs";
type Context={params:Promise<{id:string}>};
export async function GET(request:Request,{params}:Context){const denied=await guard(request);if(denied)return denied;const {id}=await params;if(!validId(id))return apiError(404,"NOT_FOUND","Draft not found.");try{return outreachOk(await getDraft(id));}catch(e){return handleError(e);}}
export async function PATCH(request:Request,{params}:Context){const denied=await guard(request,true);if(denied)return denied;const {id}=await params;if(!validId(id))return apiError(404,"NOT_FOUND","Draft not found.");const body=await parseBody(request,editSchema);if(!body)return apiError(422,"VALIDATION_ERROR","Enter a valid subject and body without header control characters.");try{return outreachOk(await editDraft(id,body));}catch(e){return handleError(e);}}
