export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Building2, Sparkles } from "lucide-react";
import { Logo, GradientField, Alert } from "@meninges/ui";
import {
  getClientContext,
  getSessionUser,
  getSupabaseAdmin,
  isServiceRoleConfigured,
} from "@meninges/db/server";
import { safeNextPath } from "@/lib/safe-next";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "Set up your workspace" };

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; offer?: string; invited?: string }>;
}) {
  const params = await searchParams;
  const user = await getSessionUser();
  if (!user) redirect("/auth/login?next=/auth/onboarding");

  const ctx = await getClientContext();
  if (ctx?.client && ctx.profile?.full_name) redirect(safeNextPath(params.next));

  let offerTitle: string | null = null;
  if (params.offer && isServiceRoleConfigured()) {
    const admin = getSupabaseAdmin();
    const { data: offer } = await admin!
      .from("offers")
      .select("id,title,invited_email")
      .eq("id", params.offer)
      .maybeSingle();
    if (offer && offer.invited_email?.toLowerCase() === user.email?.toLowerCase()) {
      offerTitle = offer.title;
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <GradientField variant="aurora" />
      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <Link
          href="/auth/login"
          className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Back
        </Link>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-8 sm:px-8">
        <div className="grid w-full gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div className="hidden lg:block">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-surface/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
              <Sparkles className="size-3" aria-hidden />
              One last step
            </p>
            <h1 className="mt-5 max-w-sm text-[40px] leading-[1.05]">
              Welcome to <span className="italic text-primary">Meninges Labs.</span>
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Let&apos;s set up your workspace. This connects your account to your business so we
              can keep every project, agreement and payment in one place.
            </p>
            <ul className="mt-8 space-y-3 text-[13px] text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Building2 className="size-3" aria-hidden />
                </span>
                One business workspace, shared with your team.
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Sparkles className="size-3" aria-hidden />
                </span>
                Existing offers and invitations are linked automatically.
              </li>
            </ul>
          </div>

          <div className="w-full rounded-[22px] border border-border bg-surface/95 p-6 shadow-[0_28px_70px_-40px_rgba(23,23,23,0.45)] backdrop-blur sm:p-8">
            <div className="lg:hidden">
              <h1 className="text-[28px] leading-tight">Welcome to Meninges Labs.</h1>
              <p className="mt-2 text-[13px] text-muted-foreground">Let&apos;s set up your workspace.</p>
            </div>
            <div className="hidden lg:block">
              <h2 className="font-sans text-[17px] font-semibold">Your workspace details</h2>
              <p className="mt-1 text-[13px] text-muted-foreground">
                You can update these later in Settings.
              </p>
            </div>

            {offerTitle ? (
              <Alert tone="info" title="Offer waiting for you" className="mt-5">
                <span className="font-medium text-foreground">{offerTitle}</span> will be linked to
                your workspace after setup.
              </Alert>
            ) : null}

            {!isServiceRoleConfigured() ? (
              <Alert tone="warning" title="Database is not configured" className="mt-5">
                Add <code className="font-mono text-[11px]">SUPABASE_SERVICE_ROLE_KEY</code> on the
                server before creating a workspace.
              </Alert>
            ) : null}

            <div className="mt-5">
              <OnboardingForm
                defaultName={(user.user_metadata?.full_name as string | undefined) ?? ""}
                email={user.email ?? ""}
                next={safeNextPath(params.next)}
                offerId={params.offer}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
