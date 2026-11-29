"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@meninges/ui";

export default function SettingsError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="rounded-[14px] border border-error/20 bg-error-soft px-5 py-8 text-center">
      <p className="text-[14px] font-semibold text-error">We couldn&apos;t load these settings.</p>
      <p className="mt-1 text-[12px] text-error/80">Your data is safe. Please try again.</p>
      <Button variant="outline" size="sm" className="mt-4" onClick={reset}>
        <RotateCcw className="size-3.5" aria-hidden />
        Try again
      </Button>
    </div>
  );
}
