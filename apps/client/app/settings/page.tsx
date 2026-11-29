import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  LifeBuoy,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
} from "lucide-react";
import { Card, CardBody, PageHeader } from "@meninges/ui";
import { requireWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

const sections = [
  { href: "/settings/profile", title: "Profile & account", body: "Your name, contact details and business information.", icon: UserRound },
  { href: "/settings/security", title: "Security", body: "Sign-in method, session information and account access.", icon: Lock },
  { href: "/settings/notifications", title: "Notifications", body: "Choose which workspace updates you want to receive.", icon: Bell },
  { href: "/settings/privacy", title: "Privacy Policy", body: "How account, business and payment information is handled.", icon: ShieldCheck },
  { href: "/settings/terms", title: "Terms & Conditions", body: "The terms that govern your use of the workspace.", icon: ShieldCheck },
  { href: "/settings/support", title: "Support", body: "Get help with projects, payments or your account.", icon: LifeBuoy },
  { href: "/settings/about", title: "About", body: "About Meninges Labs and this platform.", icon: SlidersHorizontal },
];

export default async function SettingsPage() {
  const workspace = await requireWorkspace();

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Settings."
        description={`Manage ${workspace.client.business_name}'s workspace and your account.`}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {sections.map(({ href, title, body, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-start gap-3.5 rounded-[14px] border border-border bg-surface p-4 shadow-card transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lift"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-surface-muted text-secondary transition-colors group-hover:bg-primary-soft group-hover:text-primary">
              <Icon className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-sans text-[13.5px] font-semibold">{title}</h2>
                <ArrowUpRight className="size-3.5 text-muted-foreground/50 transition-colors group-hover:text-primary" aria-hidden />
              </div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{body}</p>
            </div>
          </Link>
        ))}
      </div>

      <Card className="mt-5">
        <CardBody className="flex flex-wrap items-center justify-between gap-3 text-[12px]">
          <div>
            <p className="font-medium">Signed in as {workspace.email}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {workspace.client.business_name} · Role: {workspace.role}
            </p>
          </div>
          <span className="font-mono text-[10.5px] uppercase tracking-wide text-muted-foreground">
            Workspace {workspace.client.id.slice(0, 8)}
          </span>
        </CardBody>
      </Card>
    </div>
  );
}
