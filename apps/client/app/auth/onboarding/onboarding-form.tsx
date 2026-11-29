"use client";

import { useActionState } from "react";
import { ArrowRight, Building2 } from "lucide-react";
import { Alert, Button, Field, Input, Select, Spinner } from "@meninges/ui";
import { completeOnboarding, type OnboardingState } from "./actions";

const initialState: OnboardingState = {};

export function OnboardingForm({
  defaultName,
  email,
  next,
  offerId,
}: {
  defaultName: string;
  email: string;
  next: string;
  offerId?: string;
}) {
  const [state, formAction, pending] = useActionState(completeOnboarding, initialState);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      {offerId ? <input type="hidden" name="offerId" value={offerId} /> : null}

      <Field label="Full name" htmlFor="fullName" error={state.fieldErrors?.fullName}>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="name"
          defaultValue={defaultName}
          placeholder="Your full name"
          required
          aria-invalid={Boolean(state.fieldErrors?.fullName)}
        />
      </Field>

      <Field
        label="Business name"
        htmlFor="businessName"
        hint="This is how your workspace is addressed."
        error={state.fieldErrors?.businessName}
      >
        <div className="relative">
          <Building2 className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            id="businessName"
            name="businessName"
            autoComplete="organization"
            placeholder="Your business or practice"
            className="pl-10"
            required
            aria-invalid={Boolean(state.fieldErrors?.businessName)}
          />
        </div>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Business category" htmlFor="businessType" hint="Optional">
          <Select id="businessType" name="businessType" defaultValue="">
            <option value="">Select a category</option>
            <option value="agency">Agency</option>
            <option value="healthcare">Healthcare</option>
            <option value="real_estate">Real estate</option>
            <option value="architecture">Architecture / interiors</option>
            <option value="hospitality">Hospitality</option>
            <option value="manufacturing">Manufacturing</option>
            <option value="professional_services">Professional services</option>
            <option value="other">Other</option>
          </Select>
        </Field>

        <Field label="Phone number" htmlFor="phone" hint="Optional" error={state.fieldErrors?.phone}>
          <Input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+91 98765 43210"
            aria-invalid={Boolean(state.fieldErrors?.phone)}
          />
        </Field>
      </div>

      <div className="rounded-[12px] border border-border bg-surface-muted px-3.5 py-3">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Account email</p>
        <p className="mt-0.5 truncate font-mono text-[12.5px] text-foreground">{email}</p>
      </div>

      {state.error ? <Alert tone="error">{state.error}</Alert> : null}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <Spinner label="Creating workspace" /> : null}
        {pending ? "Creating workspace…" : "Create workspace"}
        {!pending ? <ArrowRight className="size-4" aria-hidden /> : null}
      </Button>
    </form>
  );
}
