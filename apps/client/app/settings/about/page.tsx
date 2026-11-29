import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Github, Globe2, ShieldCheck } from "lucide-react";
import { Logo, Card, CardBody, CardHeader, PageHeader, Badge } from "@meninges/ui";

export const metadata: Metadata = { title: "About" };

const capabilities = [
  "AI voice agents and assistants",
  "Websites and digital presence",
  "Custom software and SaaS",
  "Business automation and integrations",
  "Managed digital services",
];

export default function AboutPage() {
  return (
    <div className="animate-fade-up max-w-3xl">
      <PageHeader
        title="About Meninges Labs."
        description="The Architecture of Autopilot. Digital infrastructure, engineered around your business."
      />

      <div className="space-y-4">
        <Card className="overflow-hidden">
          <div className="relative bg-secondary px-5 py-7 text-secondary-foreground sm:px-7">
            <div aria-hidden className="absolute -right-10 -top-16 size-56 rounded-full bg-[radial-gradient(circle,#b84b19_0%,transparent_65%)] opacity-70 blur-2xl" />
            <div className="relative">
              <Logo />
              <p className="mt-5 max-w-md text-[13px] leading-relaxed text-secondary-foreground/75">
                Meninges Labs builds and manages connected digital systems: the presence that earns
                attention, the software that runs operations, and the automations that remove
                repetitive work.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge tone="dark" className="bg-white/10 text-white">Client workspace</Badge>
                <Badge tone="dark" className="bg-white/10 text-white">Version 0.1.0</Badge>
              </div>
            </div>
          </div>
          <CardBody>
            <ul className="grid gap-2 text-[12px] text-muted-foreground sm:grid-cols-2">
              {capabilities.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-[7px] size-1 shrink-0 rounded-full bg-primary" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="This platform" description="What the workspace does, and what it deliberately does not do." />
          <CardBody className="space-y-3 pt-4 text-[12px] leading-relaxed text-muted-foreground">
            <p>
              The portal brings offers, agreements, projects, billing and service renewals into one
              place. Agreements are versioned and hashed; payments are verified server-side; access
              is enforced with database row-level security.
            </p>
            <p>
              The workspace is not an offline payment tool, a call-recording archive, or a replacement
              for the signed project agreement. Live data requires a connection.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Links" />
          <CardBody className="space-y-2 pt-3">
            {[
              { href: "https://app.meninges.com", label: "Client workspace", icon: Globe2, external: true },
              { href: "/settings/privacy", label: "Privacy Policy", icon: ShieldCheck },
              { href: "/settings/terms", label: "Terms & Conditions", icon: ShieldCheck },
              { href: "https://github.com/meningeslabs/client-app", label: "GitHub repository", icon: Github, external: true },
            ].map(({ href, label, icon: Icon, external }) => (
              <Link
                key={label}
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noreferrer" : undefined}
                className="flex items-center gap-2.5 rounded-[9px] border border-border px-3 py-2.5 text-[12px] font-medium transition-colors hover:border-border-strong hover:bg-surface-muted"
              >
                <Icon className="size-3.5 text-muted-foreground" aria-hidden />
                {label}
                {external ? <ArrowUpRight className="ml-auto size-3.5 text-muted-foreground" aria-hidden /> : null}
              </Link>
            ))}
          </CardBody>
        </Card>

        <p className="text-center text-[10.5px] text-muted-foreground">
          © {new Date().getFullYear()} Meninges Labs · The Architecture of Autopilot.
        </p>
      </div>
    </div>
  );
}
