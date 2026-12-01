export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Monogram, GradientField, Alert } from "@meninges/ui";
import { isSupabaseConfigured } from "@meninges/db/server";
import { AuthForm } from "./auth-form";
import { InstallButton } from "@/components/install-button";
import { safeNextPath } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const configured = isSupabaseConfigured();

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <GradientField variant="warm" />

      <header className="relative z-10 mx-auto flex w-full max-w-[1120px] items-center justify-between px-4 pt-4 sm:px-6">
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Meninges Labs
        </span>
        <InstallButton variant="header" />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="w-full max-w-[420px]">
          <div className="rounded-[22px] border border-border bg-surface/95 p-6 shadow-[0_28px_70px_-40px_rgba(23,23,23,0.45)] backdrop-blur sm:p-8">
            <div className="flex flex-col items-center text-center">
              <Monogram className="size-16 shadow-[0_10px_30px_-12px_rgba(23,23,23,0.45)]" />
              <h1 className="mt-4 font-display text-[26px] leading-tight tracking-[-0.02em]">Meninges Labs.</h1>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                Client portal
              </p>
              <p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground">
                Sign in to your workspace.
              </p>
            </div>

            {!configured ? (
              <Alert tone="warning" title="Authentication is not configured" className="mt-6">
                Add <code className="font-mono text-[11px]">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code className="font-mono text-[11px]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to
                enable sign-in.
              </Alert>
            ) : null}

            {params.error ? (
              <Alert tone="error" className="mt-5">
                Sign-in could not be completed. Please try again.
              </Alert>
            ) : null}

            <div className="mt-6">
              <AuthForm next={next} disabled={!configured} />
            </div>

            <p className="mt-6 border-t border-border pt-5 text-center text-[11.5px] leading-relaxed text-muted-foreground">
              By continuing, you agree to our{" "}
              <Link href="/settings/terms" className="font-medium text-foreground underline decoration-border-strong underline-offset-2 hover:text-primary">
                Terms &amp; Conditions
              </Link>{" "}
              and{" "}
              <Link href="/settings/privacy" className="font-medium text-foreground underline decoration-border-strong underline-offset-2 hover:text-primary">
                Privacy Policy
              </Link>
              .
            </p>
          </div>

          <p className="mt-5 flex items-center justify-center gap-1.5 text-[11.5px] text-muted-foreground">
            <ShieldCheck className="size-3.5" aria-hidden />
            Secured with Supabase Auth
          </p>
        </div>
      </main>
    </div>
  );
}
