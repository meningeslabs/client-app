import { cn } from "../cn";

/** The real monogram artwork, cropped into a circle. No generated wordmark. */
const sizes = { sm: "size-8", md: "size-9", lg: "size-12" } as const;

export function Logo({
  showWordmark = false,
  size = "md",
  className,
}: {
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <img
        src="/brand/monogram.png"
        alt=""
        width={96}
        height={96}
        className={cn(
          "shrink-0 rounded-full object-cover ring-1 ring-black/5 shadow-[0_2px_8px_-2px_rgba(23,23,23,0.25)]",
          sizes[size],
        )}
      />
      {showWordmark ? (
        <span className="font-display text-[15px] font-semibold tracking-[-0.01em] text-foreground">
          Meninges Labs
        </span>
      ) : null}
    </span>
  );
}

export function Monogram({ className }: { className?: string }) {
  return (
    <img
      src="/brand/monogram.png"
      alt="Meninges Labs"
      width={192}
      height={192}
      className={cn("size-12 rounded-full object-cover ring-1 ring-black/5", className)}
    />
  );
}
