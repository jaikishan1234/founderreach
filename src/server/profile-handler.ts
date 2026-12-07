import { profileFromApi, profileSchema, profileToApi } from "@/lib/profile";
import { apiError, apiOk } from "@/server/api-envelope";
import { requireSession } from "@/server/auth/guard";
import { isSameOrigin } from "@/server/auth/origin";
import { saveProfile } from "@/server/profile";
export async function updateProfile(request: Request, confirm: boolean) {
  const auth = await requireSession(); if (auth.response) return auth.response;
  if (!isSameOrigin(request)) return apiError(403, "FORBIDDEN", "Invalid request origin.");
  let body; try { body = await request.json(); } catch { return apiError(400, "VALIDATION_ERROR", "Invalid JSON."); }
  const parsed = profileSchema.safeParse(profileFromApi(body)); if (!parsed.success) return apiError(422, "VALIDATION_ERROR", "Please check your profile fields.", Object.fromEntries(parsed.error.issues.map(i => [Object.keys(profileToApi({[String(i.path[0])]:null}))[0] + (i.path.length > 1 ? `.${i.path.slice(1).join(".")}` : ""), i.message])));
  try { const profile = profileToApi(await saveProfile(parsed.data, confirm)); return apiOk(confirm ? { profile, confirmed: true } : profile); } catch { return apiError(500, "INTERNAL_ERROR", "Could not save your profile."); }
}
