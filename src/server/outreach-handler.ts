import { z } from "zod";
import { apiError,apiOk } from "@/server/api-envelope";
import { requireSession } from "@/server/auth/guard";
import { isSameOrigin } from "@/server/auth/origin";
import { consumeRateLimit } from "@/server/auth/rate-limit";
import { OutreachError } from "@/server/outreach";
export async function guard(request:Request, mutation=false, limit?:"generate"|"send") {
  const auth=await requireSession(); if(auth.response)return auth.response;
  if(mutation && !isSameOrigin(request))return apiError(403,"FORBIDDEN","Invalid request origin.");
  if(limit){const result=await consumeRateLimit(`${limit}:single-user`,limit==="send"?5:20,3600000);if(!result.allowed)return apiError(429,"RATE_LIMITED","Please try again later.",undefined,{"Retry-After":String(result.retryAfterSeconds)});}
  return null;
}
export function handleError(error:unknown) {if(error instanceof OutreachError)return apiError(error.status,error.status===404?"NOT_FOUND":error.status===409?"CONFLICT":error.status===503?"UPSTREAM_ERROR":"VALIDATION_ERROR",error.message);return apiError(500,"INTERNAL_ERROR","Something went wrong. Please try again.");}
export async function parseBody<T>(request:Request,schema:z.ZodType<T>):Promise<T|null> {try {if(Number(request.headers.get("content-length")??0)>20000)return null;const value=await request.json();const result=schema.safeParse(value);return result.success?result.data:null;}catch{return null;}}
export const validId=(id:string)=>z.string().uuid().safeParse(id).success;
export function snakeCase(value:unknown):unknown {if(value instanceof Date)return value;if(Array.isArray(value))return value.map(snakeCase);if(value && typeof value==="object")return Object.fromEntries(Object.entries(value).map(([k,v])=>[k.replace(/[A-Z]/g,c=>`_${c.toLowerCase()}`),snakeCase(v)]));return value;}
export function outreachOk(value:unknown){return apiOk(snakeCase(value));}
