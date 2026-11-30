"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { Button, Spinner, inputStyles } from "@meninges/ui";
import { getSupabaseBrowser } from "@meninges/db/client";

export function AdminLoginForm({ next, disabled }: { next: string; disabled: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) || password.length < 1) {
      setError("Enter your admin email and password.");
      return;
    }
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setError("Authentication is not configured.");
      return;
    }
    setBusy(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: value,
      password,
    });
    if (signInError) {
      setBusy(false);
      setError(
        signInError.message.toLowerCase().includes("invalid")
          ? "Email or password is incorrect."
          : "Sign-in failed. Please try again.",
      );
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-2.5" noValidate>
      <label htmlFor="admin-email" className="sr-only">
        Admin email address
      </label>
      <div className="relative">
        <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          id="admin-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          placeholder="Admin email address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={`${inputStyles} pl-10`}
          disabled={disabled || busy}
          required
        />
      </div>
      <label htmlFor="admin-password" className="sr-only">
        Password
      </label>
      <div className="relative">
        <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={`${inputStyles} pl-10`}
          disabled={disabled || busy}
          required
        />
      </div>
      <Button type="submit" size="md" className="w-full" disabled={disabled || busy}>
        {busy ? <Spinner label="Signing in" /> : null}
        Sign in
        {busy ? null : <ArrowRight className="size-4" aria-hidden />}
      </Button>

      {error ? <p role="alert" className="text-[11.5px] font-medium text-error">{error}</p> : null}
      <p className="pt-1 text-[10.5px] leading-relaxed text-muted-foreground">
        Admin accounts are created by the platform owner in Supabase Authentication, then authorised in
        the admin_users table. Access is re-checked on every server request.
      </p>
    </form>
  );
}
