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
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_-10%,rgba(255,255,255,0.95),transparent_55%)]" />
      {variant === "aurora" ? (
        <>
          <div className="absolute -right-24 -top-28 size-[420px] animate-ambient rounded-full bg-[radial-gradient(circle_at_35%_35%,#e9c7d7_0%,#e7b79a_45%,transparent_72%)] opacity-60 blur-3xl" />
          <div
            className="absolute -left-20 top-1/3 size-[320px] animate-ambient rounded-full bg-[radial-gradient(circle_at_center,#f7c9a8_0%,transparent_70%)] opacity-50 blur-3xl"
            style={{ animationDelay: "3s", animationDuration: "15s" }}
          />
        </>
      ) : (
        <>
          <div className="absolute -right-28 -top-32 size-[400px] animate-ambient rounded-full bg-[radial-gradient(circle_at_40%_40%,#f3c6a6_0%,#e79a6a_45%,transparent_72%)] opacity-70 blur-3xl" />
          <div
            className="absolute -left-24 top-1/4 size-[360px] animate-ambient rounded-full bg-[radial-gradient(circle_at_center,#f9dcc4_0%,transparent_70%)] opacity-60 blur-3xl"
            style={{ animationDelay: "2.5s", animationDuration: "17s" }}
          />
        </>
      )}
      <div className="absolute -bottom-40 -left-24 size-[380px] rounded-full bg-[radial-gradient(circle_at_center,#dfe5ef_0%,transparent_70%)] opacity-70 blur-3xl" />
      <div
        className="absolute inset-0 opacity-45"
        style={{
          backgroundImage: "radial-gradient(#e3d3c1 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          maskImage: "radial-gradient(ellipse at 50% 0%, black 20%, transparent 78%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 20%, transparent 78%)",
        }}
      />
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
