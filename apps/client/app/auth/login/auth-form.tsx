"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Check, Lock, Mail } from "lucide-react";
import { Alert, Button, Spinner, inputStyles } from "@meninges/ui";
import { cn } from "@meninges/ui";
import { safeNextPath } from "@/lib/safe-next";

export function AuthForm({ disabled }: { disabled: boolean }) {
  // Read on the client so the page itself can be served statically from the CDN.
  const params = useSearchParams();
  const router = useRouter();
  const next = safeNextPath(params.get("next") ?? undefined);
  const callbackError = params.get("error");
  // Google only renders when the provider is actually enabled in Supabase.
  const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "1";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Magic link stays the default; password is for reviewers and invited accounts.
  const [mode, setMode] = useState<"link" | "password">("link");
  const [status, setStatus] = useState<"idle" | "google" | "email" | "password" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  const callbackUrl = () => {
    const url = new URL("/auth/callback", window.location.origin);
    if (next !== "/dashboard") url.searchParams.set("next", next);
    return url.toString();
  };

  function validEmail(value: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
  }

  async function signInWithGoogle() {
    setError(null);
    setStatus("google");
    try {
      // Loaded on click: keeps supabase-js out of the first paint on this page.
      const { getSupabaseBrowser } = await import("@meninges/db/client");
      const supabase = getSupabaseBrowser();
      if (!supabase) throw new Error("not configured");
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl(),
          queryParams: { access_type: "offline", prompt: "consent" },
        },
      });
      if (oauthError) throw oauthError;
      // Browser redirects to Google; leave the loading state active.
    } catch {
      setStatus("idle");
      setError("Google sign-in could not be started. Please try email instead.");
    }
  }

  async function signInWithEmail(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setEmailError(null);
    const value = email.trim().toLowerCase();
    if (!validEmail(value)) {
      setEmailError("Enter a valid email address.");
      return;
    }
    setStatus("email");
    try {
      const { getSupabaseBrowser } = await import("@meninges/db/client");
      const supabase = getSupabaseBrowser();
      if (!supabase) throw new Error("not configured");
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: value,
        options: { emailRedirectTo: callbackUrl(), shouldCreateUser: true },
      });
      if (otpError) throw otpError;
      setStatus("sent");
    } catch {
      setStatus("idle");
      setError("We could not send the sign-in link. Please try again in a moment.");
    }
  }

  async function signInWithPassword(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setEmailError(null);
    const value = email.trim().toLowerCase();
    if (!validEmail(value)) {
      setEmailError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Enter your password.");
      return;
    }
    setStatus("password");
    try {
      const { getSupabaseBrowser } = await import("@meninges/db/client");
      const supabase = getSupabaseBrowser();
      if (!supabase) throw new Error("not configured");
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: value, password });
      if (signInError) {
        setStatus("idle");
        setError("Email or password is incorrect.");
        return;
      }
      router.replace(next);
      router.refresh();
    } catch {
      setStatus("idle");
      setError("Sign-in could not be completed. Please try again.");
    }
  }

  if (status === "sent") {
    return (
      <div className="text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-success-soft text-success">
          <Check className="size-5" aria-hidden />
        </div>
        <h2 className="mt-4 font-sans text-[15px] font-semibold">Check your inbox</h2>
        <p className="mx-auto mt-1.5 max-w-xs text-[13px] leading-relaxed text-muted-foreground">
          We sent a secure sign-in link to <span className="font-medium text-foreground">{email}</span>.
          The link expires shortly and can only be used once.
        </p>
        <Button variant="outline" size="md" className="mt-5 w-full" onClick={() => setStatus("idle")}>
          Use a different email
        </Button>
        <p className="mt-4 text-[11.5px] text-muted-foreground">
          Didn&apos;t receive it? Check spam, then request a new link.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {callbackError ? <Alert tone="error">Sign-in could not be completed. Please try again.</Alert> : null}

      {googleEnabled ? (
        <>
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full justify-center bg-surface"
            onClick={signInWithGoogle}
            disabled={disabled || status !== "idle"}
          >
            {status === "google" ? (
              <Spinner label="Opening Google sign-in" />
            ) : (
              <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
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
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Or continue with email
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      ) : null}

      <form onSubmit={mode === "link" ? signInWithEmail : signInWithPassword} className="space-y-2.5" noValidate>
        <label htmlFor="email" className="sr-only">
          Email address
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={cn(inputStyles, "pl-10")}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "email-error" : undefined}
            disabled={disabled || status === "email" || status === "password"}
            required
          />
        </div>
        {mode === "password" ? (
          <>
            <label htmlFor="password" className="sr-only">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={cn(inputStyles, "pl-10")}
                disabled={disabled || status === "password"}
                required
              />
            </div>
          </>
        ) : null}
        {emailError ? (
          <p id="email-error" role="alert" className="text-xs font-medium text-error">
            {emailError}
          </p>
        ) : null}
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={disabled || status === "email" || status === "password"}
        >
          {status === "email" ? <Spinner label="Sending sign-in link" /> : null}
          {status === "password" ? <Spinner label="Signing in" /> : null}
          {mode === "link" ? "Continue with email" : "Sign in"}
          {status !== "email" && status !== "password" ? <ArrowRight className="size-4" aria-hidden /> : null}
        </Button>
      </form>

      {error ? <Alert tone="error">{error}</Alert> : null}

      <button
        type="button"
        className="mx-auto block text-[12px] font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        onClick={() => {
          setError(null);
          setEmailError(null);
          setMode(mode === "link" ? "password" : "link");
        }}
      >
        {mode === "link" ? "Use a password instead" : "Email me a sign-in link instead"}
      </button>
    </div>
  );
}
