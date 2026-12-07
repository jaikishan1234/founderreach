import { z } from "zod";
import { requireSession } from "@/server/auth/guard";
import { apiError, apiOk } from "@/server/api-envelope";
import { founderRows } from "@/server/discovery";
import { getProfile } from "@/server/profile";
import { match } from "@/server/matching";
export async function GET(_request: Request, { params }: { params: Promise<{id:string}> }) {
  const auth = await requireSession(); if (auth.response) return auth.response;
  const {id} = await params; if (!z.uuid().safeParse(id).success) return apiError(404,"NOT_FOUND","Founder not found.");
  const row = (await founderRows()).find(x => x.founder.id === id); if (!row) return apiError(404,"NOT_FOUND","Founder not found.");
  const profile = await getProfile(); return apiOk({ ...row, ...(profile?.confirmedAt ? { match: match(profile,row.founder,row.startup) } : {}) });
}
