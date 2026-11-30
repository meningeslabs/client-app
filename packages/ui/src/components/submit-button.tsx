"use client";

import { useFormStatus } from "react-dom";
import { Button, Spinner } from "./button";

/**
 * Submit button that locks itself while the server action runs, so a double
 * click cannot create the same record twice.
 */
export function SubmitButton({
  children,
  pendingLabel = "Saving",
  ...props
}: React.ComponentProps<typeof Button> & { pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button {...props} type="submit" disabled={pending || props.disabled} aria-busy={pending}>
      {pending ? <Spinner label={pendingLabel} /> : children}
    </Button>
  );
}
