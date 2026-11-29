export const dynamic = "force-dynamic";

import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Braces,
  Check,
  FileSignature,
  Globe,
  Layers,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { Logo, GradientField, GradientRule, buttonStyles } from "@meninges/ui";
import { getSessionUser } from "@meninges/db/server";

const capabilities = [
  { icon: Bot, title: "AI agents & assistants", copy: "Voice and assistant systems configured around real workflows." },
  { icon: Globe, title: "Websites", copy: "Fast, considered digital presence engineered to convert." },
  { icon: Braces, title: "Software", copy: "Custom applications, portals and internal tooling." },
  { icon: Workflow, title: "Automation", copy: "Connected operations that remove repetitive work." },
  { icon: Layers, title: "Digital services", copy: "Managed execution across your digital infrastructure." },
  { icon: ShieldCheck, title: "Ongoing care", copy: "Monitoring, subscriptions and support after handover." },
];

export default async function LandingPage() {
  const user = await getSessionUser();

  return (
    <div className="min-h-dvh overflow-x-hidden">
      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link
            href="/settings/about"
            className="hidden rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground sm:block"
          >
            About
          </Link>
          <Link href={user ? "/dashboard" : "/auth/login"} className={buttonStyles({ size: "sm" })}>
            {user ? "Open workspace" : "Sign in"}
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </nav>
      </header>

      <main>
        <section className="relative border-b border-border/70">
          <GradientField />
          <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-5 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-20 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div className="animate-fade-up">
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-surface/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary backdrop-blur">
                <span className="size-1.5 rounded-full bg-primary" aria-hidden />
                Client workspace
              </p>
              <h1 className="max-w-xl text-[40px] leading-[1.04] sm:text-[56px] lg:text-[64px]">
                The architecture of <span className="text-gradient-warm italic">autopilot.</span>
              </h1>
              <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted-foreground sm:text-base">
                One considered workspace for every Meninges Labs engagement — projects,
                proposals, agreements, payments and the systems we run for your business.
              </p>
              <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
                <Link href={user ? "/dashboard" : "/auth/login"} className={buttonStyles({ size: "lg" })}>
                  {user ? "Go to dashboard" : "Enter your workspace"}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link
                  href="/settings/support"
                  className={buttonStyles({ variant: "outline", size: "lg" })}
                >
                  Talk to us
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] text-muted-foreground">
                {["Secure sign-in", "Signed agreements", "Verified payments"].map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <Check className="size-3.5 text-primary" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative animate-fade-up lg:justify-self-end" style={{ animationDelay: "120ms" }}>
              <div className="absolute -inset-4 rounded-[28px] bg-gradient-to-br from-primary/10 via-transparent to-secondary/10 blur-xl" aria-hidden />
              <div className="relative w-full max-w-md rounded-[22px] border border-border bg-surface/95 p-5 shadow-[0_32px_80px_-42px_rgba(23,23,23,0.5)] backdrop-blur sm:p-6">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Engagement overview
                  </p>
                  <span className="rounded-full bg-success-soft px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-success">
                    Live
                  </span>
                </div>
                <div className="mt-5 space-y-3">
                  <div className="flex items-center gap-3 rounded-[13px] border border-border bg-surface-muted p-3.5">
                    <span className="flex size-9 items-center justify-center rounded-[10px] bg-secondary text-secondary-foreground">
                      <FileSignature className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">Website &amp; booking system</p>
                      <p className="text-[11.5px] text-muted-foreground">Agreement executed · advance verified</p>
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-success">Active</span>
                  </div>
                  <div className="flex items-center gap-3 rounded-[13px] border border-border bg-surface p-3.5">
                    <span className="flex size-9 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
                      <Bot className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">Reception voice agent</p>
                      <p className="text-[11.5px] text-muted-foreground">Running · renewal in 21 days</p>
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-primary">Live</span>
                  </div>
                  <div className="rounded-[13px] border border-border bg-surface p-4">
                    <div className="flex items-baseline justify-between">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">This month</p>
                      <p className="font-mono text-sm font-medium">412 calls</p>
                    </div>
                    <div className="mt-3 flex h-14 items-end gap-1.5" aria-hidden>
                      {[38, 54, 42, 68, 58, 76, 64, 84, 72, 90, 78, 96].map((height, index) => (
                        <span
                          key={index}
                          className="flex-1 rounded-t-[3px] bg-gradient-to-t from-primary/25 to-primary"
                          style={{ height: `${height}%` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <p className="mt-4 text-center text-[10.5px] text-muted-foreground">
                  Illustrative workspace preview
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              What we engineer
            </p>
            <h2 className="mt-3 text-[28px] leading-tight sm:text-[36px]">
              Digital infrastructure, assembled around your business.
            </h2>
          </div>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {capabilities.map(({ icon: Icon, title, copy }) => (
              <div
                key={title}
                className="group rounded-[16px] border border-border bg-surface p-5 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card"
              >
                <span className="flex size-10 items-center justify-center rounded-[11px] border border-border bg-surface-muted text-secondary transition-colors group-hover:border-primary/25 group-hover:bg-primary-soft group-hover:text-primary">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <h3 className="mt-4 font-sans text-[14.5px] font-semibold">{title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{copy}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8">
          <div className="relative overflow-hidden rounded-[24px] bg-secondary px-6 py-10 text-secondary-foreground sm:px-10 sm:py-14">
            <div aria-hidden className="absolute -right-20 -top-24 size-72 rounded-full bg-[radial-gradient(circle,#b84b19_0%,transparent_65%)] opacity-60 blur-2xl" />
            <div className="relative max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e8b795]">
                Built for clarity
              </p>
              <h2 className="mt-3 text-[26px] leading-tight text-secondary-foreground sm:text-[34px]">
                Every proposal, agreement and payment — in one place.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-secondary-foreground/70">
                Review scope and revision limits, sign agreements securely, and follow the
                work from advance payment to handover.
              </p>
              <Link
                href={user ? "/dashboard" : "/auth/login"}
                className={buttonStyles({ size: "lg", className: "mt-7 bg-primary text-primary-foreground hover:bg-[#a24115]" })}
              >
                {user ? "Open your workspace" : "Sign in to your workspace"}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Logo size="sm" />
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[12px] text-muted-foreground">
            <Link href="/settings/privacy" className="hover:text-foreground">Privacy</Link>
            <Link href="/settings/terms" className="hover:text-foreground">Terms</Link>
            <Link href="/settings/support" className="hover:text-foreground">Support</Link>
            <span>© {new Date().getFullYear()} Meninges Labs</span>
          </div>
        </div>
        <GradientRule />
      </footer>
    </div>
  );
}
