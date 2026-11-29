"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@meninges/ui";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log only a non-sensitive digest; never dump private data or secrets.
    console.error("Workspace error", error.digest ?? "no-digest");
  }, [error]);

  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-error-soft text-error">
        <AlertTriangle className="size-5" aria-hidden />
      </div>
      <h1 className="mt-4 text-[24px]">We couldn&apos;t load this page.</h1>
      <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
        Something went wrong on our side. Your data is safe — please try again.
      </p>
      <Button variant="outline" className="mt-5" onClick={reset}>
        <RotateCcw className="size-4" aria-hidden />
        Try again
      </Button>
    </div>
  );
}
