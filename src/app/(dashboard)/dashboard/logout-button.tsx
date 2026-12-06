"use client";

// Sign-out control for the dashboard header: POSTs /api/auth/logout, then
// redirects to /login. Spinner state while the request is in flight.
import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";

export function LogoutButton() {
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);

  async function onLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <Button variant="outline" onClick={onLogout} disabled={signingOut}>
      {signingOut ? (
        <>
          <Loader2 className="animate-spin" aria-hidden="true" />
          Signing out…
        </>
      ) : (
        <>
          <LogOut aria-hidden="true" />
          Sign out
        </>
      )}
    </Button>
  );
}