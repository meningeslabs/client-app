import Link from "next/link";
import { WifiOff } from "lucide-react";
import { Logo, buttonStyles } from "@meninges/ui";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 text-center">
      <Logo />
      <div className="mt-8 flex size-14 items-center justify-center rounded-[16px] border border-border bg-surface text-secondary shadow-card">
        <WifiOff className="size-6" aria-hidden />
      </div>
      <h1 className="mt-5 text-[26px]">You&apos;re currently offline.</h1>
      <p className="mt-2 max-w-sm text-[13.5px] leading-relaxed text-muted-foreground">
        Your workspace will be available once your connection is restored. Live project, payment
        and account information requires internet access.
      </p>
      <Link href="/dashboard" className={buttonStyles({ variant: "outline", className: "mt-6" })}>
        Try again
      </Link>
    </div>
  );
}
