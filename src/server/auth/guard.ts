// Server-side session guard for protected API routes (docs/SECURITY.md §1).
// Returns the validated session or an appropriate 401 response.
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "@/server/auth/session";
import { apiError } from "@/server/api-envelope";

/** Returns the verified session, or a 401 NextResponse to return from the handler. */
export async function requireSession(): Promise<
  | { session: { issuedAt: number }; response?: undefined }
  | { session?: undefined; response: Response }
> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  const session = verifySession(token);
  if (!session) {
    return { response: apiError(401, "UNAUTHENTICATED", "Sign in to continue.") };
  }
  return { session };
}