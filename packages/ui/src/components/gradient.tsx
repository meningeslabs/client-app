import { cn } from "../cn";

/**
 * Lightweight ambient graphic built from CSS gradients and one SVG.
 * Used selectively (auth, empty states, welcome areas) — not on every page.
 */
export function GradientField({
  variant = "warm",
  className,
}: {
  variant?: "warm" | "aurora" | "compact";
  className?: string;
}) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {variant === "aurora" ? (
        <div className="absolute -right-24 -top-28 size-[420px] animate-ambient rounded-full bg-[radial-gradient(circle_at_35%_35%,#e9c7d7_0%,#e7b79a_45%,transparent_72%)] opacity-60 blur-3xl" />
      ) : (
        <div className="absolute -right-28 -top-32 size-[400px] animate-ambient rounded-full bg-[radial-gradient(circle_at_40%_40%,#f3c6a6_0%,#e79a6a_45%,transparent_72%)] opacity-70 blur-3xl" />
      )}
      <div className="absolute -bottom-40 -left-24 size-[380px] rounded-full bg-[radial-gradient(circle_at_center,#dfe5ef_0%,transparent_70%)] opacity-70 blur-3xl" />
      <svg
        className="absolute right-[-10%] top-[8%] hidden h-[340px] w-[520px] text-secondary/15 sm:block"
        viewBox="0 0 520 340"
        fill="none"
      >
        <circle cx="300" cy="170" r="92" stroke="currentColor" />
        <circle cx="300" cy="170" r="143" stroke="currentColor" strokeDasharray="2 7" />
        <circle cx="300" cy="170" r="194" stroke="currentColor" opacity="0.45" />
        <path d="M164 170h272M300 34v272" stroke="currentColor" strokeDasharray="2 9" opacity="0.6" />
      </svg>
      <div className="absolute inset-0 grid-lines opacity-60" />
    </div>
  );
}

export function GradientRule({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("h-px w-full bg-gradient-to-r from-transparent via-primary/40 to-transparent", className)}
    />
  );
}
