import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowUpRight, ShieldAlert } from "lucide-react";
import { Monogram, GradientField } from "@meninges/ui";
import { isSupabaseConfigured } from "@meninges/db/server";
import { AdminLoginForm } from "./login-form";

export const metadata: Metadata = { title: "Admin sign in" };

// Static on purpose: the page must render from the CDN. A session check here
// made every visit a cold serverless round trip before the form appeared.
export default function AdminLoginPage() {
  const configured = isSupabaseConfigured();
  const clientUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://app.meningeslabs.com";

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <GradientField variant="aurora" />

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-[400px]">
          <div className="rounded-[22px] border border-border bg-surface/95 p-6 shadow-[0_28px_70px_-40px_rgba(23,23,23,0.45)] backdrop-blur sm:p-8">
            <div className="flex flex-col items-center text-center">
              <Monogram className="size-16 shadow-[0_10px_30px_-12px_rgba(23,23,23,0.45)]" />
              <h1 className="mt-4 font-display text-[26px] leading-tight tracking-[-0.02em]">Meninges Labs.</h1>
              <p className="mt-1 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-primary">
                <ShieldAlert className="size-3.5" aria-hidden />
                Admin portal
              </p>
              <p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground">
                Authorised staff only.
              </p>
            </div>

            <div className="mt-5">
              <Suspense fallback={<div className="h-[188px]" aria-hidden />}>
                <AdminLoginForm configured={configured} />
              </Suspense>
            </div>

            <p className="mt-5 border-t border-border pt-4 text-center text-[11.5px] text-muted-foreground">
              <Link href={clientUrl} className="inline-flex items-center gap-1 font-medium text-foreground hover:text-primary">
                Client portal
                <ArrowUpRight className="size-3" aria-hidden />
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
