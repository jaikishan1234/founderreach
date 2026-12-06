// Minimal protected destination (Phase 2 scope): proves the session guard,
// cookie flow and authenticated navigation work. Business dashboard features
// arrive in later phases — nothing beyond sign-out is implemented here.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LayoutDashboard, ShieldCheck } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SESSION_COOKIE, verifySession } from "@/server/auth/session";
import { LogoutButton } from "./logout-button";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const store = await cookies();
  const session = verifySession(store.get(SESSION_COOKIE)?.value);
  if (!session) redirect("/login");

  const signedInAt = new Date(session.issuedAt);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10">
            <LayoutDashboard className="size-4.5 text-primary" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
        </div>
        <LogoutButton />
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            You are signed in
          </CardTitle>
          <CardDescription>
            Signed in at {signedInAt.toLocaleString()}. Your session is valid for 24 hours.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          FounderReach is being built in phases. Dataset collection, founder discovery, the email
          composer and outreach tracking arrive in the next phases — this page confirms that
          authentication, sessions and protected routing already work end to end.
        </CardContent>
      </Card>

      <p className="text-center text-sm text-muted-foreground">
        Phase 2 — database, authentication and rate limiting. Business features follow.
      </p>
    </main>
  );
}
