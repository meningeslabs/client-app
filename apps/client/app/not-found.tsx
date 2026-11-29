import Link from "next/link";
import { Logo, buttonStyles } from "@meninges/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 text-center">
      <Logo />
      <p className="mt-10 font-mono text-[11px] uppercase tracking-[0.2em] text-primary">404</p>
      <h1 className="mt-2 text-[30px]">This page isn&apos;t part of your workspace.</h1>
      <p className="mt-2 max-w-sm text-[13.5px] text-muted-foreground">
        The link may be outdated or the page may have moved.
      </p>
      <Link href="/dashboard" className={buttonStyles({ className: "mt-6" })}>
        Go to dashboard
      </Link>
    </div>
  );
}
