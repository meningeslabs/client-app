"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { Button, Spinner, inputStyles } from "@meninges/ui";
import { getSupabaseBrowser } from "@meninges/db/client";

export function AdminLoginForm({ next, disabled }: { next: string; disabled: boolean }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "google" | "email" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  const callbackUrl = () => {
    const url = new URL("/auth/callback", window.location.origin);
    url.searchParams.set("next", next);
    return url.toString();
  };

  async function google() {
    setError(null);
    setStatus("google");
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setStatus("idle");
      setError("Authentication is not configured.");
      return;
    }
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl(), queryParams: { prompt: "select_account" } },
    });
    if (oauthError) {
      setStatus("idle");
      setError("Google sign-in could not be started.");
    }
  }

  async function emailSignIn(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      setError("Enter a valid email address.");
      return;
    }
    setStatus("email");
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setStatus("idle");
      setError("Authentication is not configured.");
      return;
    }
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: value,
      options: { emailRedirectTo: callbackUrl(), shouldCreateUser: false },
    });
    if (otpError) {
      setStatus("idle");
      setError("Could not send the sign-in link. Ask the platform owner to authorise this email.");
      return;
    }
    setStatus("sent");
  }

  if (status === "sent") {
    return (
      <div className="rounded-[12px] border border-border bg-surface-muted p-4 text-center">
        <p className="text-[13px] font-medium">Check your inbox</p>
        <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
          A one-time sign-in link was sent to <span className="font-medium text-foreground">{email}</span>.
        </p>
        <Button variant="ghost" size="sm" className="mt-3" onClick={() => setStatus("idle")}>
          Use another email
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Button variant="outline" size="lg" className="w-full bg-surface" onClick={google} disabled={disabled || status !== "idle"}>
        {status === "google" ? <Spinner label="Opening Google" /> : (
          <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.15-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
            <path fill="#FBBC05" d="M5.85 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.67-2.84Z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.97 10.97 0 0 0 12 1 11 11 0 0 0 2.18 7.05l3.67 2.84C6.71 7.3 9.14 5.38 12 5.38Z" />
          </svg>
        )}
        Continue with Google
      </Button>

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">or email link</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={emailSignIn} className="space-y-2.5" noValidate>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="Admin email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={`${inputStyles} pl-10`}
            disabled={disabled || status === "email"}
            aria-label="Admin email address"
          />
        </div>
        <Button type="submit" size="md" className="w-full" disabled={disabled || status !== "idle"}>
          {status === "email" ? <Spinner label="Sending" /> : null}
          Send sign-in link
          {status !== "email" ? <ArrowRight className="size-4" aria-hidden /> : null}
        </Button>
      </form>

      {error ? <p role="alert" className="text-[11.5px] font-medium text-error">{error}</p> : null}
      <p className="text-[10.5px] leading-relaxed text-muted-foreground">
        Admin access is verified server-side against the admin_users table. Frontend access alone is
        never sufficient.
      </p>
    </div>
  );
}
