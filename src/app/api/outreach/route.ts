import { z } from "zod";
import { NextResponse } from "next/server";
import { apiError } from "@/server/api-envelope";
import { createSchema } from "@/lib/outreach";
import { createDraft,listDrafts } from "@/server/outreach";
import { guard,handleError,parseBody,outreachOk,snakeCase } from "@/server/outreach-handler";
export const runtime="nodejs";
const query=z.object({q:z.string().max(200).optional(),status:z.enum(["draft","reviewed","archived"]).optional(),page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(50).default(20)});
export async function GET(request:Request){const denied=await guard(request);if(denied)return denied;const parsed=query.safeParse(Object.fromEntries(new URL(request.url).searchParams));if(!parsed.success)return apiError(400,"VALIDATION_ERROR","Invalid search parameters.");try{const {q,status,page,limit}=parsed.data;const rows=(await listDrafts()).filter(x=>(status?x.draft.status===status:x.draft.status!=="archived")&&(!q||[x.founder.fullName,x.startup.name,x.draft.subject].some(v=>v.toLowerCase().includes(q.toLowerCase()))));return NextResponse.json({data:snakeCase(rows.slice((page-1)*limit,page*limit)),meta:{page,limit,total:rows.length}},{headers:{"Cache-Control":"no-store"}});}catch(e){return handleError(e);}}
export async function POST(request:Request){const denied=await guard(request,true,"generate");if(denied)return denied;const body=await parseBody(request,createSchema);if(!body)return apiError(422,"VALIDATION_ERROR","A valid founder is required.");try{return outreachOk(await createDraft(body.founder_id,body.notes));}catch(e){return handleError(e);}}
