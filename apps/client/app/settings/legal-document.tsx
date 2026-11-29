import { Alert } from "@meninges/ui";

export function LegalDocument({
  title,
  updated,
  intro,
  children,
}: {
  title: string;
  updated: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <article className="animate-fade-up">
      <div className="mb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Meninges Labs</p>
        <h1 className="mt-2 text-[30px] leading-tight sm:text-[36px]">{title}</h1>
        <p className="mt-2 text-[11.5px] text-muted-foreground">Last updated: {updated}</p>
      </div>

      <Alert tone="warning" title="Review draft" className="mb-5">
        This document is a structured draft prepared for review. It is not legal advice and should
        be reviewed by a qualified adviser before it is relied on as final.
      </Alert>

      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-card sm:p-8">
        {intro ? <p className="mb-5 text-[13.5px] leading-relaxed text-foreground">{intro}</p> : null}
        <div className="prose-agreement max-w-none [&_h2]:font-sans">{children}</div>
      </div>
    </article>
  );
}
