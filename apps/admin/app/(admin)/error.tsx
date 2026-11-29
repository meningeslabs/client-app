"use client";

import { Button } from "@meninges/ui";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-[22px]">Admin data could not be loaded.</h1>
      <p className="mt-2 text-[12.5px] text-muted-foreground">
        No changes were made. Retry the request or check the server logs.
      </p>
      <Button variant="outline" size="sm" className="mt-4" onClick={reset}>Try again</Button>
    </div>
  );
}
