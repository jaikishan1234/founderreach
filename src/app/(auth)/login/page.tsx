"use client";

// Login page — docs/UI_UX.md §4: centred card (max-w-sm), product name,
// password field, primary "Sign in" button, inline error area. Nothing else.
// Violet theme, Geist typography, Lucide icons; loading + error states.
import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Lock, LogIn, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Brand } from "@/components/brand";
import Link from "next/link";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginCard />
    </Suspense>
  );
}

function LoginCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = React.useState("");
  const [fieldError, setFieldError] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldError(null);
    setFormError(null);

    if (!password) {
      setFieldError("Password is required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (res.ok) {
        // Successful sign-in → go to the requested protected page or dashboard.
        const next = searchParams.get("next");
        router.replace(next && next.startsWith("/") ? next : "/dashboard");
        router.refresh();
        return;
      }
      if (res.status === 429) {
        setFormError("Too many sign-in attempts. Please wait before trying again.");
      } else if (res.status === 503) {
        setFormError(body?.error?.message ?? "Sign-in is temporarily unavailable.");
      } else {
        // 401/403/500: generic message, no hint about which part failed.
        setFormError("Incorrect password. Please try again.");
      }
    } catch {
      setFormError("Network error — please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-dvh bg-[#f8f7fb] p-4 sm:p-6"><div className="mx-auto grid min-h-[calc(100dvh-3rem)] max-w-6xl overflow-hidden rounded-[28px] border border-slate-200 bg-white lg:grid-cols-2"><div className="hidden flex-col justify-between bg-[#ebe5fa] p-12 lg:flex"><Brand/><div><p className="text-xs font-bold uppercase tracking-[.16em] text-violet-700">A more thoughtful introduction</p><h1 className="display-serif mt-5 max-w-sm text-6xl leading-[1.04]">Find the people behind your next <em>opportunity.</em></h1><p className="mt-6 max-w-sm text-sm leading-7 text-slate-600">Discover curated founders, understand the connection and make your first note count.</p></div><p className="text-xs text-slate-500">Built for deliberate, human outreach.</p></div><div className="flex flex-col justify-center px-6 py-14 sm:px-14"><div className="mb-10 lg:hidden"><Brand/></div><p className="text-xs font-bold uppercase tracking-[.16em] text-violet-700">Your workspace</p><h1 className="mt-3 text-3xl font-semibold tracking-tight">Welcome back<span className="text-violet-700">.</span></h1><p className="mt-2 text-sm text-slate-500">Sign in to pick up where you left off.</p>
      <Card className="mt-8 w-full max-w-sm border-slate-200 shadow-none">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10">
            <Lock className="size-5 text-primary" aria-hidden="true" />
          </div>
          <CardTitle className="text-xl font-semibold">FounderReach</CardTitle>
          <CardDescription>Sign in with your access password to continue.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your access password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                aria-invalid={fieldError ? true : undefined}
                aria-describedby={fieldError ? "password-error" : undefined}
                required
              />
              {fieldError ? (
                <p id="password-error" className="flex items-center gap-1.5 text-sm text-destructive">
                  <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />
                  {fieldError}
                </p>
              ) : null}
            </div>

            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            ) : null}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="animate-spin" aria-hidden="true" />
                  Signing in…
                </>
              ) : (
                <>
                  <LogIn aria-hidden="true" />
                  Sign in
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card><Link href="/" className="mt-6 text-sm font-medium text-violet-700">← Back to FounderReach</Link></div></div>
    </main>
  );
}