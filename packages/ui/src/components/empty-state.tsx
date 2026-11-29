import type { ReactNode } from "react";
import { cn } from "../cn";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  compact = false,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[16px] border border-dashed border-border-strong bg-surface/70 text-center",
        compact ? "px-5 py-8" : "px-6 py-12 sm:py-16",
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-40 w-72 rounded-full bg-[radial-gradient(ellipse_at_center,#f2d3bd_0%,transparent_70%)] opacity-70 blur-2xl"
      />
      <div className="relative mx-auto flex max-w-sm flex-col items-center">
        {icon ? (
          <div className="mb-4 flex size-12 items-center justify-center rounded-[14px] border border-border bg-surface text-primary shadow-card">
            {icon}
          </div>
        ) : null}
        <h3 className="font-sans text-[15px] font-semibold text-foreground">{title}</h3>
        {description ? (
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
        {action ? <div className="mt-5">{action}</div> : null}
      </div>
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description = "We could not load this information. Please try again.",
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <EmptyState
      title={title}
      description={description}
      action={action}
      compact
      icon={<span className="font-display text-xl">!</span>}
    />
  );
}
