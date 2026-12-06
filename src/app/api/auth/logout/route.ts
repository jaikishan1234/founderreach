// POST /api/auth/logout (docs/API_SPEC.md §2.1): destroys the session cookie.
// Requires a valid session; origin-checked mutation.
import { cookies } from "next/headers";
import { getEnv } from "@/lib/env";
import { apiError, apiOk } from "@/server/api-envelope";
import { isSameOrigin } from "@/server/auth/origin";
import { requireSession } from "@/server/auth/guard";
import { SESSION_COOKIE } from "@/server/auth/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) {
      return apiError(403, "FORBIDDEN", "Cross-origin request rejected.");
    }
    const { response } = await requireSession();
    if (response) return response;

    const store = await cookies();
    const cleared = apiOk({ ok: true });
    cleared.headers.append(
      "Set-Cookie",
      `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${
        getEnv().NODE_ENV === "production" ? "; Secure" : ""
      }`,
    );
    store.delete(SESSION_COOKIE);
    return cleared;
  } catch {
    return apiError(500, "INTERNAL_ERROR", "Something went wrong. Please try again.");
  }
}