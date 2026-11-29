export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { Logo, GradientField, Alert } from "@meninges/ui";
import { isSupabaseConfigured, getSessionUser } from "@meninges/db/server";
import { AdminLoginForm } from "./login-form";
import { safeNextPath } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Admin sign in" };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();
  const user = await getSessionUser();

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <GradientField variant="aurora" />
      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <Link href="https://app.meninges.com" className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" aria-hidden />
          Client portal
        </Link>
      </header>
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-[400px] rounded-[22px] border border-border bg-surface/95 p-6 shadow-[0_28px_70px_-40px_rgba(23,23,23,0.45)] backdrop-blur sm:p-8">
          <div className="flex items-center gap-2 text-primary">
            <ShieldAlert className="size-4" aria-hidden />
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em]">Internal administration</p>
          </div>
          <h1 className="mt-3 text-[28px] leading-tight">Admin access.</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            Restricted to authorised Meninges Labs administrators.
          </p>

          {params.error === "unauthorized" ? (
            <Alert tone="error" className="mt-5" title="Access denied">
              This account is not an administrator. Use an authorised account or contact the platform owner.
            </Alert>
          ) : null}
          {params.error && params.error !== "unauthorized" ? (
            <Alert tone="error" className="mt-5">Sign-in could not be completed. Please try again.</Alert>
          ) : null}
          {!configured ? (
            <Alert tone="warning" className="mt-5" title="Supabase not configured">
              Add the Supabase environment variables before signing in.
            </Alert>
          ) : null}
          {user ? (
            <Alert tone="info" className="mt-5" title="A session already exists">
              Signed in as {user.email}. If this account is an administrator you can continue;
              otherwise sign out and use an authorised account.
            </Alert>
          ) : null}

          <div className="mt-5">
            <AdminLoginForm next={safeNextPath(params.next, "/dashboard")} disabled={!configured} />
          </div>
        </div>
      </main>
    </div>
  );
}
