import type { Metadata } from "next";
import { KeyRound, Mail, ShieldCheck } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader, Separator } from "@meninges/ui";
import { requireWorkspace } from "@/lib/session";
import { getSessionUser } from "@meninges/db/server";
import { formatDateTime } from "@/lib/format";
import { SecurityActions } from "./security-actions";

export const metadata: Metadata = { title: "Security" };

export default async function SecurityPage() {
  await requireWorkspace();
  const user = await getSessionUser();
  const provider = user?.app_metadata?.provider;

  const method =
    provider === "google"
      ? "Google sign-in"
      : provider === "email"
        ? "Email magic link"
        : "Workspace sign-in";

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Security."
        description="How your account is secured and where you are signed in."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Authentication" action={<KeyRound className="size-4 text-muted-foreground" aria-hidden />} />
          <CardBody className="space-y-3 pt-4 text-[12px]">
            <div className="flex items-start justify-between gap-3">
              <span className="text-muted-foreground">Method</span>
              <span className="text-right font-medium">{method}</span>
            </div>
            <Separator />
            <div className="flex items-start justify-between gap-3">
              <span className="text-muted-foreground">Email</span>
              <span className="break-all text-right font-mono text-[11px]">{user?.email ?? "—"}</span>
            </div>
            <Separator />
            <div className="flex items-start justify-between gap-3">
              <span className="text-muted-foreground">Email verified</span>
              <span>{user?.email_confirmed_at ? formatDateTime(user.email_confirmed_at) : "Not verified"}</span>
            </div>
            <Separator />
            <div className="flex items-start justify-between gap-3">
              <span className="text-muted-foreground">Last sign-in</span>
              <span>{user?.last_sign_in_at ? formatDateTime(user.last_sign_in_at) : "—"}</span>
            </div>
            <Separator />
            <div className="flex items-start justify-between gap-3">
              <span className="text-muted-foreground">Account created</span>
              <span>{user?.created_at ? formatDateTime(user.created_at) : "—"}</span>
            </div>
            <p className="rounded-[9px] bg-surface-muted px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
              We use passwordless authentication. No password is stored by this application.
            </p>
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Session" action={<ShieldCheck className="size-4 text-success" aria-hidden />} />
            <CardBody className="pt-4">
              <SecurityActions />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Account access" action={<Mail className="size-4 text-muted-foreground" aria-hidden />} />
            <CardBody className="space-y-2 pt-4 text-[12px] leading-relaxed text-muted-foreground">
              <p>Access is limited to members of your business workspace. Every server operation re-checks your membership.</p>
              <p>Need to add a teammate or remove access? Contact Meninges Labs support. Team invitation management is not yet available in the client portal.</p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
