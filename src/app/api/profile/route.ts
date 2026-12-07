import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles } from "@/db/schema";
import { apiError, apiOk } from "@/server/api-envelope";
import { requireSession } from "@/server/auth/guard";
import { isSameOrigin } from "@/server/auth/origin";
import { getProfile } from "@/server/profile";
import { updateProfile } from "@/server/profile-handler";
import { profileToApi } from "@/lib/profile";

export async function GET() { const auth = await requireSession(); if (auth.response) return auth.response; const profile = await getProfile(); return apiOk({ profile: profile ? profileToApi(profile) : null, confirmed: !!profile?.confirmedAt }); }
export async function PUT(request: Request) { return updateProfile(request, false); }
export async function DELETE(request: Request) {
  const auth = await requireSession(); if (auth.response) return auth.response;
  if (!isSameOrigin(request)) return apiError(403, "FORBIDDEN", "Invalid request origin.");
  const profile = await getProfile(); if (profile) await getDb().delete(profiles).where(eq(profiles.id, profile.id)); return apiOk({ ok: true });
}
