import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  GraduationCap,
  Headphones,
  HeartPulse,
  Languages,
  PhoneCall,
  PhoneIncoming,
  Sparkles,
  Store,
  Stethoscope,
  Target,
  UtensilsCrossed,
} from "lucide-react";
import { GradientField, buttonStyles, cn } from "@meninges/ui";

export const metadata: Metadata = {
  title: "Meninges Labs — AI multilingual voice receptionists for Indian businesses",
  description:
    "Meninges Labs builds AI voice receptionists and voice agents for Indian businesses. Answer calls, qualify enquiries, book appointments and support customers in English, Hindi and other Indian languages.",
  alternates: { canonical: "https://app.meningeslabs.com" },
};

const DEMO_MAILTO =
  "mailto:info@meningeslabs.com?subject=Voice%20agent%20demo&body=Business%20name%3A%0AIndustry%3A%0AMonthly%20call%20volume%3A%0ALanguages%20needed%3A%0AWhat%20you%20want%20handled%3A";

const SOLUTIONS = [
  {
    icon: PhoneIncoming,
    title: "AI voice receptionists",
    body: "24/7 intelligent receptionists that answer incoming business calls, respond to common enquiries and route callers to the right person.",
  },
  {
    icon: CalendarCheck,
    title: "AI appointment booking",
    body: "Voice agents that handle appointment enquiries, check availability through approved integrations and schedule bookings.",
  },
  {
    icon: Headphones,
    title: "AI customer support",
    body: "Voice agents that answer common customer questions, collect the details of an issue and route complex cases to human support.",
  },
  {
    icon: Target,
    title: "AI lead qualification",
    body: "Agents that ask the relevant questions, understand requirements and capture a qualified enquiry before your team calls back.",
  },
  {
    icon: Sparkles,
    title: "AI sales enquiry agents",
    body: "Voice agents that answer product and service questions, explain approved information and capture interested prospects.",
  },
  {
    icon: Building2,
    title: "Industry-specific voice agents",
    body: "Purpose-built voice agents for clinics, hospitals, real estate, education, hospitality, retail and professional services.",
  },
];

const INDUSTRIES = [
  {
    icon: Stethoscope,
    name: "Healthcare and dental clinics",
    problem: "The front desk is on another call while patients hang up.",
    helps: "Answers appointment requests, shares timings and location, and books or reschedules within approved slots.",
    example: "“I need to see the doctor tomorrow evening.”",
  },
  {
    icon: Building2,
    name: "Real estate",
    problem: "Enquiries arrive at night and go cold by morning.",
    helps: "Qualifies budget, location and timeline, then passes only serious buyers to your agents.",
    example: "“Is the 3BHK in Whitefield still available?”",
  },
  {
    icon: GraduationCap,
    name: "Education and coaching",
    problem: "Admission season floods one phone line.",
    helps: "Explains courses and fees, answers eligibility questions and books counselling sessions.",
    example: "“What are the fees for the NEET batch?”",
  },
  {
    icon: UtensilsCrossed,
    name: "Hospitality",
    problem: "Guests call about availability while staff serve guests.",
    helps: "Handles table and room enquiries, shares policies and confirms reservations.",
    example: "“Do you have a table for six tonight?”",
  },
  {
    icon: Store,
    name: "Retail and local businesses",
    problem: "The same stock and delivery questions all day.",
    helps: "Answers routine questions, checks approved information and captures orders or callbacks.",
    example: "“Do you deliver to Jayanagar?”",
  },
  {
    icon: HeartPulse,
    name: "Professional services",
    problem: "Consultations are missed and become someone else's client.",
    helps: "Screens enquiries, explains services and books a consultation with the right person.",
    example: "“I need help with a property dispute.”",
  },
];

const STEPS = [
  {
    title: "Discovery call",
    body: "We listen to real calls, map the questions that repeat and agree what the agent should handle — and what it must never decide.",
  },
  {
    title: "Voice design",
    body: "We write the conversation, choose the languages and tone, and define where a human takes over.",
  },
  {
    title: "Build and test",
    body: "The agent is trained on your information, connected to your number and tested against recorded conversations.",
  },
  {
    title: "Go live and monitor",
    body: "Calls are transcribed and summarised in your portal. We review failures and improve the agent every month.",
  },
];

const LANGUAGES = ["English", "Hindi", "Telugu", "Tamil", "Kannada", "Malayalam", "Marathi", "Bengali"];

export default function Page() {
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <GradientField variant="warm" />

      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/lockup-header.png" alt="Meninges Labs" className="h-8 w-auto" />
          </Link>
          <nav className="hidden items-center gap-6 text-[13px] font-medium text-muted-foreground md:flex" aria-label="Main">
            <a href="#solutions" className="hover:text-foreground">Voice solutions</a>
            <a href="#industries" className="hover:text-foreground">Industries</a>
            <a href="#how" className="hover:text-foreground">How it works</a>
            <Link href="/auth/login" className="hover:text-foreground">Client sign in</Link>
          </nav>
          <a href={DEMO_MAILTO} className={cn(buttonStyles({ size: "sm" }), "shrink-0")}>
            Book a demo
          </a>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pb-14 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:px-8 lg:pb-20 lg:pt-16">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary-soft px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-primary">
              <PhoneCall className="size-3.5" aria-hidden />
              AI voice receptionists · India
            </p>
            <h1 className="mt-5 font-display text-[38px] leading-[1.05] tracking-[-0.03em] sm:text-[52px] lg:text-[60px]">
              Every call deserves an intelligent answer.
            </h1>
            <p className="mt-5 max-w-[46ch] text-[15.5px] leading-relaxed text-muted-foreground sm:text-base">
              Multilingual AI voice receptionists that help Indian businesses answer calls, manage enquiries
              and deliver better customer experiences — around the clock.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href={DEMO_MAILTO} className={buttonStyles({ size: "lg" })}>
                Book a demo
                <ArrowRight className="size-4" aria-hidden />
              </a>
              <a href="#solutions" className={buttonStyles({ variant: "outline", size: "lg" })}>
                Explore voice solutions
              </a>
            </div>
            <p className="mt-4 flex items-center gap-2 text-[12px] text-muted-foreground">
              <CheckCircle2 className="size-3.5 text-primary" aria-hidden />
              Built for business-to-business deployments, not demos.
            </p>
          </div>

          {/* Call visual */}
          <div className="min-w-0">
            <div className="relative rounded-[24px] border border-border bg-surface p-5 shadow-[0_36px_80px_-50px_rgba(38,59,89,0.55)] sm:p-6">
              <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    <PhoneIncoming className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold">Incoming call</p>
                    <p className="truncate text-[11.5px] text-muted-foreground">+91 ••••• 48210 · Reception line</p>
                  </div>
                </div>
                <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-[10.5px] font-semibold text-success">
                  <span className="live-dot" aria-hidden />
                  Live
                </span>
              </div>

              <div className="mt-4 space-y-3 text-[13px] leading-relaxed">
                <div className="max-w-[92%] rounded-2xl rounded-bl-[6px] bg-surface-muted px-3.5 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Caller</p>
                  <p className="mt-1">Namaste, mujhe kal shaam ka appointment chahiye.</p>
                </div>
                <div className="ml-auto max-w-[92%] rounded-2xl rounded-br-[6px] bg-primary px-3.5 py-2.5 text-primary-foreground">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] opacity-80">Meninges agent</p>
                  <p className="mt-1">Namaste. Kal shaam 6 baje aur 7:30 baje available hai. Kaunsa slot theek rahega?</p>
                </div>
                <div className="max-w-[92%] rounded-2xl rounded-bl-[6px] bg-surface-muted px-3.5 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Caller</p>
                  <p className="mt-1">6 baje kar dijiye.</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border pt-4 text-[11.5px] text-muted-foreground">
                <span>Hindi → English</span>
                <span aria-hidden>·</span>
                <span>02:14</span>
                <span aria-hidden>·</span>
                <span className="font-medium text-foreground">Appointment booked</span>
              </div>
            </div>
            <p className="mt-3 text-center text-[11px] text-muted-foreground">
              Illustrative call flow. Your agent is built from your own scripts and information.
            </p>
          </div>
        </section>

        {/* Languages */}
        <section className="border-y border-border/70 bg-surface/60">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 text-[13px] font-medium">
                <Languages className="size-4 text-primary" aria-hidden />
                Conversations in the language your customers actually speak.
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {LANGUAGES.map((language) => (
                  <li
                    key={language}
                    className="rounded-full border border-border bg-background px-2.5 py-1 text-[11.5px] font-medium text-muted-foreground"
                  >
                    {language}
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-3 text-[11.5px] leading-relaxed text-muted-foreground">
              Language coverage depends on your agent configuration. We confirm supported languages and accents during
              discovery before anything is promised to your customers.
            </p>
          </div>
        </section>

        {/* Solutions */}
        <section id="solutions" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-[62ch]">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-primary">Voice solutions</p>
            <h2 className="mt-3 font-display text-[30px] leading-tight tracking-[-0.02em] sm:text-[38px]">
              Six ways a voice agent earns its place on your line.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
              Each deployment starts from the calls you already miss. We scope one job first, prove it on real traffic,
              then extend the agent.
            </p>
          </div>

          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SOLUTIONS.map(({ icon: Icon, title, body }) => (
              <article key={title} className="card-surface min-w-0 p-5">
                <span className="flex size-9 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
                  <Icon className="size-4" aria-hidden />
                </span>
                <h3 className="mt-4 text-[15px] font-semibold tracking-[-0.01em]">{title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Industries */}
        <section id="industries" className="scroll-mt-20 border-y border-border/70 bg-surface/60">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="max-w-[62ch]">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-primary">Industries</p>
              <h2 className="mt-3 font-display text-[30px] leading-tight tracking-[-0.02em] sm:text-[38px]">
                Built around how your industry actually answers the phone.
              </h2>
            </div>

            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {INDUSTRIES.map(({ icon: Icon, name, problem, helps, example }) => (
                <article key={name} className="card-surface flex min-w-0 flex-col p-5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-primary-soft text-primary">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <h3 className="min-w-0 text-[14.5px] font-semibold tracking-[-0.01em]">{name}</h3>
                  </div>
                  <p className="mt-3 text-[12.5px] font-medium text-foreground/80">{problem}</p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{helps}</p>
                  <p className="mt-3 rounded-lg border border-border bg-background px-3 py-2 text-[12.5px] italic text-muted-foreground">
                    {example}
                  </p>
                  <a
                    href={DEMO_MAILTO}
                    className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-medium text-primary hover:underline"
                  >
                    See this live
                    <ArrowRight className="size-3.5" aria-hidden />
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-[62ch]">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-primary">How it works</p>
            <h2 className="mt-3 font-display text-[30px] leading-tight tracking-[-0.02em] sm:text-[38px]">
              From your first missed call to a working agent.
            </h2>
          </div>
          <ol className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step.title} className="card-surface min-w-0 p-5">
                <span className="text-[11px] font-semibold tracking-[0.16em] text-primary">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 text-[14.5px] font-semibold">{step.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Conversion */}
        <section className="border-t border-border/70 bg-surface/70">
          <div className="mx-auto w-full max-w-4xl px-4 py-16 text-center sm:px-6 lg:py-20">
            <h2 className="font-display text-[30px] leading-tight tracking-[-0.02em] sm:text-[40px]">
              Voice AI built around your business.
            </h2>
            <p className="mx-auto mt-4 max-w-[52ch] text-[15px] leading-relaxed text-muted-foreground">
              Every business has different call volumes, workflows, languages and requirements. Book a discovery call to
              discuss a suitable voice-agent solution — no template pricing, no guesswork.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <a href={DEMO_MAILTO} className={buttonStyles({ size: "lg" })}>
                Book a demo
                <ArrowRight className="size-4" aria-hidden />
              </a>
              <a href="tel:+917671979762" className={buttonStyles({ variant: "outline", size: "lg" })}>
                Talk to our team
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/70">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
          <div className="min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/lockup-header.png" alt="Meninges Labs" className="h-7 w-auto" />
            <p className="mt-3 max-w-[36ch] text-[12.5px] leading-relaxed text-muted-foreground">
              AI voice receptionists and voice agents for Indian businesses. We build the agent, you keep the
              relationship.
            </p>
          </div>
          <div className="text-[13px]">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Contact</p>
            <ul className="mt-3 space-y-1.5 text-muted-foreground">
              <li>
                <a href="mailto:info@meningeslabs.com" className="hover:text-foreground">info@meningeslabs.com</a>
              </li>
              <li>
                <a href="tel:+917671979762" className="hover:text-foreground">+91 76719 79762</a>
              </li>
            </ul>
          </div>
          <div className="text-[13px]">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Company</p>
            <ul className="mt-3 space-y-1.5 text-muted-foreground">
              <li><Link href="/settings/terms" className="hover:text-foreground">Terms</Link></li>
              <li><Link href="/settings/privacy" className="hover:text-foreground">Privacy</Link></li>
              <li><Link href="/auth/login" className="hover:text-foreground">Client sign in</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border/70">
          <p className="mx-auto w-full max-w-6xl px-4 py-4 text-[11.5px] text-muted-foreground sm:px-6 lg:px-8">
            © {new Date().getFullYear()} Meninges Labs. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
