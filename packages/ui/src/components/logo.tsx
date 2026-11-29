import { cn } from "../cn";

export function Logo({
  showWordmark = true,
  size = "md",
  className,
}: {
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const box = size === "sm" ? "size-8 rounded-[9px]" : size === "lg" ? "size-12 rounded-[14px]" : "size-9 rounded-[10px]";
  const text = size === "sm" ? "text-[13px]" : size === "lg" ? "text-lg" : "text-[15px]";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <img
        src="/icons/icon-192.png"
        alt=""
        width={48}
        height={48}
        className={cn("shrink-0 border border-black/5 object-cover shadow-[0_2px_8px_-2px_rgba(23,23,23,0.25)]", box)}
      />
      {showWordmark ? (
        <span className="flex flex-col leading-none">
          <span className={cn("font-display font-semibold tracking-[-0.01em] text-foreground", text)}>
            MENINGES
          </span>
          <span className="mt-0.5 text-[8.5px] font-semibold uppercase tracking-[0.32em] text-primary">
            Labs
          </span>
        </span>
      ) : null}
    </span>
  );
}

export function Monogram({ className }: { className?: string }) {
  return (
    <img
      src="/icons/icon-192.png"
      alt="Meninges Labs"
      width={96}
      height={96}
      className={cn("size-12 rounded-[14px] border border-black/5 object-cover", className)}
    />
  );
}
