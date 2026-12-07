import { z } from "zod";
import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/guard";
import { apiError } from "@/server/api-envelope";
import { rankedFounders } from "@/server/discovery";
const query = z.object({ q: z.string().max(200).optional(), industry: z.string().max(100).optional(), location: z.string().max(150).optional(), company_stage: z.string().max(50).optional(), page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(20) });
export async function GET(request: Request) {
  const auth = await requireSession(); if (auth.response) return auth.response;
  const result = query.safeParse(Object.fromEntries(new URL(request.url).searchParams)); if (!result.success) return apiError(400, "VALIDATION_ERROR", "Invalid search parameters.");
  const { page, limit, ...filters } = result.data; const rows = await rankedFounders(filters);
  return NextResponse.json({ data: rows?.slice((page-1)*limit,page*limit) ?? [], meta: rows ? { page, limit, total: rows.length } : { reason: "profile_not_confirmed" } }, { headers: { "Cache-Control": "no-store" } });
}
