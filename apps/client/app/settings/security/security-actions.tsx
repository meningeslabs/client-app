"use client";

import { useState } from "react";
import { LogOut, ShieldCheck } from "lucide-react";
import { Alert, Button, Spinner } from "@meninges/ui";
import { getSupabaseBrowser } from "@meninges/db/client";

export function SecurityActions() {
  const [busy, setBusy] = useState<"one" | "all" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signOut(scope: "local" | "global") {
    setBusy(scope === "global" ? "all" : "one");
    setError(null);
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setError("Authentication is not configured.");
      setBusy(null);
      return;
    }
    const { error: signOutError } = await supabase.auth.signOut({ scope });
    if (signOutError) {
      setError("We could not end the session. Please try again.");
      setBusy(null);
      return;
    }
    window.location.assign("/auth/login");
  }

  return (
    <div className="space-y-3">
      {error ? <Alert tone="error">{error}</Alert> : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" onClick={() => signOut("local")} disabled={busy !== null}>
          {busy === "one" ? <Spinner label="Signing out" /> : <LogOut className="size-4" aria-hidden />}
          Sign out
        </Button>
        <Button variant="ghost" onClick={() => signOut("global")} disabled={busy !== null}>
          {busy === "all" ? <Spinner label="Signing out everywhere" /> : <ShieldCheck className="size-4" aria-hidden />}
          Sign out of all devices
        </Button>
      </div>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Signing out everywhere revokes refresh sessions. You can sign back in with a new email link
        or Google account.
      </p>
    </div>
  );
}
