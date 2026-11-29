import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, LifeBuoy, Mail, Phone, ReceiptText, ShieldCheck } from "lucide-react";
import { Alert, Card, CardBody, CardHeader, PageHeader, buttonStyles } from "@meninges/ui";
import { getCompanyDetails } from "@meninges/db/server";

export const metadata: Metadata = { title: "Support" };

export default function SupportPage() {
  const company = getCompanyDetails();

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Support."
        description="Get help with your projects, agreements, payments or workspace access."
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Contact Meninges Labs" description="The fastest route is email, with your project or reference number." />
          <CardBody className="space-y-3 pt-4">
            {company.supportEmail ? (
              <a
                href={`mailto:${company.supportEmail}`}
                className="flex items-center gap-3 rounded-[12px] border border-border bg-surface-muted p-3.5 transition-colors hover:border-border-strong"
              >
                <span className="flex size-9 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
                  <Mail className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Support email</p>
                  <p className="truncate text-[13px] font-medium text-foreground">{company.supportEmail}</p>
                </div>
                <ArrowRight className="ml-auto size-4 text-muted-foreground" aria-hidden />
              </a>
            ) : (
              <Alert tone="warning" title="Support contact not configured">
                Ask your project contact for the support email. It will be published here once
                COMPANY_SUPPORT_EMAIL is configured.
              </Alert>
            )}

            {company.supportPhone ? (
              <a
                href={`tel:${company.supportPhone}`}
                className="flex items-center gap-3 rounded-[12px] border border-border bg-surface p-3.5 transition-colors hover:border-border-strong"
              >
                <span className="flex size-9 items-center justify-center rounded-[10px] bg-secondary text-secondary-foreground">
                  <Phone className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Phone</p>
                  <p className="text-[13px] font-medium text-foreground">{company.supportPhone}</p>
                </div>
              </a>
            ) : null}

            <ul className="space-y-2 border-t border-border pt-3 text-[11.5px] leading-relaxed text-muted-foreground">
              <li>Include your business name, offer or contract reference, and a clear description of the issue.</li>
              <li>For payment issues, include the Razorpay payment reference shown in Billing. Never send card numbers or secrets by email.</li>
              <li>For agreement changes, do not sign first — contact us so the agreement can be revised safely.</li>
            </ul>
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Common requests" />
            <CardBody className="space-y-2 pt-3">
              {[
                { href: "/offers", label: "Review an offer or agreement", icon: ReceiptText },
                { href: "/billing", label: "Check a payment or renewal", icon: ReceiptText },
                { href: "/settings/security", label: "Manage account access", icon: ShieldCheck },
              ].map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-2.5 rounded-[9px] border border-border px-3 py-2.5 text-[12px] font-medium transition-colors hover:border-border-strong hover:bg-surface-muted"
                >
                  <Icon className="size-3.5 text-muted-foreground" aria-hidden />
                  {label}
                  <ArrowRight className="ml-auto size-3.5 text-muted-foreground" aria-hidden />
                </Link>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardBody className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-secondary text-secondary-foreground">
                <LifeBuoy className="size-4" aria-hidden />
              </span>
              <div>
                <p className="text-[12.5px] font-medium">One request per issue</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                  Keeping messages specific helps us trace the right project, payment or agreement
                  without delays.
                </p>
                <Link href="/settings/about" className={buttonStyles({ variant: "ghost", size: "sm", className: "mt-2 -ml-2" })}>
                  About Meninges Labs
                </Link>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
