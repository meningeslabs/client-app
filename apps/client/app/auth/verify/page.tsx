import type { Metadata } from "next";
import Link from "next/link";
import { MailOpen } from "lucide-react";
import { Logo, GradientField, buttonStyles } from "@meninges/ui";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifyPage() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <GradientField variant="warm" />
      <header className="relative z-10 mx-auto w-full max-w-5xl px-5 py-5 sm:px-8">
        <Logo />
      </header>
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-[22px] border border-border bg-surface/95 p-7 text-center shadow-[0_28px_70px_-40px_rgba(23,23,23,0.45)] backdrop-blur sm:p-9">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
            <MailOpen className="size-5" aria-hidden />
          </div>
          <h1 className="mt-5 text-[26px]">Check your email</h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
            Open the sign-in link we sent you. The link is single-use and expires shortly. If it has
            expired, request a new one from the sign-in page.
          </p>
          <Link href="/auth/login" className={buttonStyles({ variant: "outline", className: "mt-6 w-full" })}>
            Return to sign in
          </Link>
          <p className="mt-5 text-[11.5px] leading-relaxed text-muted-foreground">
            Still stuck? Contact{" "}
            <Link href="/settings/support" className="font-medium text-foreground underline underline-offset-2">
              Meninges Labs support
            </Link>
            .
          </p>
        </div>
      </main>
    </div>
  );
}
