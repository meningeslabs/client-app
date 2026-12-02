import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Check,
  Globe2,
  Mail,
  Phone,
  PhoneCall,
  Repeat,
  Workflow,
  Wrench,
  Code2,
} from "lucide-react";
import { GradientField, buttonStyles, cn } from "@meninges/ui";

export const metadata = {
  title: "Meninges Labs — AI agents, websites and software",
  description:
    "Meninges Labs builds AI voice agents, websites, custom software and automations for small and mid-sized businesses. Fixed-scope projects and monthly retainers, priced in INR.",
};

/**
 * Public marketing page. Razorpay and Google both require an anonymously
 * readable page that states the services and their pricing: keep it static and
 * keep the numbers in PRICING below in sync with what we actually quote.
 */
const PRICING = [
  {
    name: "Fixed-scope project",
    price: "from ₹35,000",
    cadence: "one-time",
    blurb: "A defined build with a written scope, timeline and price agreed before work starts.",
    points: ["Written offer and signed agreement", "50% advance, balance on handover", "Two revision rounds included"],
    featured: true,
  },
  {
    name: "Monthly retainer",
    price: "from ₹12,000",
    cadence: "per month",
    blurb: "Ongoing development, support and small improvements for systems already in production.",
    points: ["Reserved hours each month", "Bug fixes and small features", "Monthly summary of work done"],
    featured: false,
  },
  {
    name: "Custom engagement",
    price: "quoted",
    cadence: "per project",
    blurb: "Multi-system work with integrations, migrations or compliance requirements.",
    points: ["Discovery call first", "Milestone-based billing", "Tailored support terms"],
    featured: false,
  },
];

const SERVICES = [
  {
    icon: PhoneCall,
    title: "AI voice agents",
    body: "Inbound and outbound calling agents that answer, qualify and log every conversation with a transcript and summary.",
    from: "from ₹45,000 + usage",
  },
  {
    icon: Globe2,
    title: "Websites",
    body: "Fast, accessible marketing sites and landing pages built on modern frameworks, with analytics and SEO wired in.",
    from: "from ₹35,000",
  },
  {
    icon: Bot,
    title: "AI assistants",
    body: "Assistants inside your tools that draft offers, answer customers or summarise documents, grounded in your own data.",
    from: "from ₹50,000",
  },
  {
    icon: Code2,
    title: "Custom software",
    body: "Client portals, dashboards and internal tools, including authentication, roles, payments and reporting.",
    from: "from ₹75,000",
  },
  {
    icon: Workflow,
    title: "Automation",
    body: "Removing manual steps between the tools you already use: forms, sheets, CRMs, WhatsApp and email.",
    from: "from ₹25,000",
  },
  {
    icon: Wrench,
    title: "Ongoing care",
    body: "Monitoring, backups, dependency updates and a named person to call when something breaks.",
    from: "from ₹12,000 / month",
  },
];

const STEPS = [
  ["Offer", "We write down the scope, deliverables, timeline and price. No verbal estimates."],
  ["Agreement", "You review it, sign electronically, and the signed version is stored with a hash."],
  ["Advance", "A 50% advance starts the work. The balance is due on handover."],
  ["Build", "Work happens in the open, with updates you can see in your client portal."],
  ["Handover", "Code, access and documentation are handed over, with support terms spelled out."],
];

export default function HomePage() {
  return (
    <div className="relative min-h-dvh bg-background">
      <GradientField variant="warm" />

      <header className="relative z-10 mx-auto flex w-full max-w-[1120px] items-center justify-between px-4 pt-5 sm:px-6">
        <Link href="/" aria-label="Meninges Labs home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/lockup-header.png" alt="Meninges Labs" className="h-8 w-auto" />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
          <Link href="#services" className="hidden rounded-full px-3 py-2 text-sm text-muted-foreground hover:text-foreground sm:block">
            Services
          </Link>
          <Link href="#pricing" className="hidden rounded-full px-3 py-2 text-sm text-muted-foreground hover:text-foreground sm:block">
            Pricing
          </Link>
          <Link href="#contact" className="hidden rounded-full px-3 py-2 text-sm text-muted-foreground hover:text-foreground sm:block">
            Contact
          </Link>
          <Link href="/auth/login" className={buttonStyles({ size: "sm" })}>
            Client sign in
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </nav>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-[1120px] px-4 pb-20 sm:px-6">
        <section className="pt-16 sm:pt-24">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-primary">Meninges Labs</p>
          <h1 className="mt-4 max-w-[19ch] font-display text-[clamp(2.1rem,5.2vw,3.6rem)] font-medium leading-[1.05] tracking-[-0.02em] text-foreground">
            AI agents, websites and software that earn their keep.
          </h1>
          <p className="mt-5 max-w-[58ch] text-[15px] leading-7 text-muted-foreground sm:text-base">
            We are a small engineering studio working with businesses in India and abroad. Every engagement starts with a
            written offer — scope, deliverables, timeline, price and revision terms — which becomes a signed agreement
            before any payment is taken.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href="mailto:info@meningeslabs.com?subject=Project%20enquiry" className={buttonStyles({ size: "lg" })}>
              Start a project
              <ArrowRight className="size-4" aria-hidden />
            </a>
            <Link href="#pricing" className={buttonStyles({ variant: "outline", size: "lg" })}>
              See pricing
            </Link>
          </div>
          <dl className="mt-12 grid max-w-[620px] grid-cols-2 gap-x-6 gap-y-5 border-t border-border pt-7 sm:grid-cols-3">
            {[
              ["Based in", "India"],
              ["Engagements", "Project or retainer"],
              ["Billing", "INR, GST invoice"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{label}</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="services" className="scroll-mt-24 pt-24">
          <h2 className="font-display text-[clamp(1.5rem,3vw,2.2rem)] tracking-[-0.015em] text-foreground">What we build</h2>
          <p className="mt-3 max-w-[60ch] text-sm leading-7 text-muted-foreground">
            Six things, done properly. If your problem does not fit one of them, say so on the call and we will tell you
            honestly whether we are the right studio.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map(({ icon: Icon, title, body, from }) => (
              <article key={title} className="card-surface flex flex-col gap-3 p-5">
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="text-[15px] font-semibold text-foreground">{title}</h3>
                <p className="text-sm leading-6 text-muted-foreground">{body}</p>
                <p className="mt-auto pt-2 text-[12px] font-medium uppercase tracking-[0.12em] text-primary">{from}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="pricing" className="scroll-mt-24 pt-24">
          <h2 className="font-display text-[clamp(1.5rem,3vw,2.2rem)] tracking-[-0.015em] text-foreground">Pricing</h2>
          <p className="mt-3 max-w-[62ch] text-sm leading-7 text-muted-foreground">
            Prices below are starting points, in Indian rupees and exclusive of 18% GST. The exact figure depends on
            scope and is confirmed in a written offer before you commit to anything.
          </p>
          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            {PRICING.map(({ name, price, cadence, blurb, points, featured }) => (
              <article
                key={name}
                className={cn(
                  "card-surface flex flex-col p-6",
                  featured && "border-primary/40 ring-1 ring-primary/15",
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[15px] font-semibold text-foreground">{name}</h3>
                  {featured ? (
                    <span className="rounded-full bg-primary-soft px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
                      Most common
                    </span>
                  ) : null}
                </div>
                <p className="mt-4 font-display text-3xl tracking-[-0.02em] text-foreground">{price}</p>
                <p className="mt-1 text-[12px] uppercase tracking-[0.14em] text-muted-foreground">{cadence}</p>
                <p className="mt-4 text-sm leading-6 text-muted-foreground">{blurb}</p>
                <ul className="mt-5 space-y-2.5 border-t border-border pt-5 text-sm text-foreground">
                  {points.map((point) => (
                    <li key={point} className="flex gap-2.5">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted-foreground">
            <Repeat className="size-3.5" aria-hidden />
            Third-party costs — call minutes, hosting, paid APIs — are billed at actuals and listed on every invoice.
          </p>
        </section>

        <section className="pt-24">
          <h2 className="font-display text-[clamp(1.5rem,3vw,2.2rem)] tracking-[-0.015em] text-foreground">How a project runs</h2>
          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map(([title, body], index) => (
              <li key={title} className="card-surface p-4">
                <span className="text-[11px] font-semibold tabular-nums text-primary">0{index + 1}</span>
                <h3 className="mt-1.5 text-sm font-semibold text-foreground">{title}</h3>
                <p className="mt-1.5 text-[13px] leading-6 text-muted-foreground">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="contact" className="scroll-mt-24 pt-24">
          <div className="card-surface flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <h2 className="font-display text-2xl tracking-[-0.015em] text-foreground">Tell us what you need.</h2>
              <p className="mt-2 max-w-[52ch] text-sm leading-6 text-muted-foreground">
                One call, then a written offer within two working days. You get the scope and the price before anything
                is billed.
              </p>
            </div>
            <div className="flex flex-col gap-2 text-sm">
              <a href="mailto:info@meningeslabs.com" className="inline-flex items-center gap-2 font-medium text-foreground hover:text-primary">
                <Mail className="size-4 text-primary" aria-hidden />
                info@meningeslabs.com
              </a>
              <a href="tel:+917671979762" className="inline-flex items-center gap-2 font-medium text-foreground hover:text-primary">
                <Phone className="size-4 text-primary" aria-hidden />
                +91 76719 79762
              </a>
              <p className="text-[12px] text-muted-foreground">Monday to Saturday, 10:00–19:00 IST</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-border">
        <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-3 px-4 py-7 text-[12px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Meninges Labs. India.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/settings/terms" className="hover:text-foreground">
              Terms &amp; Conditions
            </Link>
            <Link href="/settings/privacy" className="hover:text-foreground">
              Privacy Policy
            </Link>
            <Link href="/auth/login" className="hover:text-foreground">
              Client sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
