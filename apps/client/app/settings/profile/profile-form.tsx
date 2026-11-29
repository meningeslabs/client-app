"use client";

import { useActionState } from "react";
import { CheckCircle2, Mail, Save } from "lucide-react";
import { Alert, Button, Card, CardBody, CardHeader, Field, Input, Select, Spinner } from "@meninges/ui";
import { updateProfile, type ProfileState } from "./actions";

const initial: ProfileState = {};

const businessTypes = [
  ["", "Select a category"],
  ["agency", "Agency"],
  ["healthcare", "Healthcare"],
  ["real_estate", "Real estate"],
  ["architecture", "Architecture / interiors"],
  ["hospitality", "Hospitality"],
  ["manufacturing", "Manufacturing"],
  ["professional_services", "Professional services"],
  ["other", "Other"],
];

export function ProfileForm({
  defaultValues,
}: {
  defaultValues: {
    fullName: string;
    phone: string;
    businessName: string;
    businessType: string;
    email: string;
  };
}) {
  const [state, action, pending] = useActionState(updateProfile, initial);

  return (
    <form action={action} className="space-y-4" noValidate>
      <Card>
        <CardHeader title="Your details" description="Used for agreements, receipts and workspace access." />
        <CardBody className="grid gap-4 pt-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="fullName" error={state.fieldErrors?.fullName}>
            <Input id="fullName" name="fullName" defaultValue={defaultValues.fullName} autoComplete="name" required />
          </Field>
          <Field label="Email address" htmlFor="email" hint="Email changes are managed through your sign-in provider.">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input id="email" value={defaultValues.email} readOnly disabled className="pl-10" />
            </div>
          </Field>
          <Field label="Phone number" htmlFor="phone" hint="Optional" error={state.fieldErrors?.phone}>
            <Input id="phone" name="phone" type="tel" defaultValue={defaultValues.phone} autoComplete="tel" placeholder="+91 98765 43210" />
          </Field>
          <Field label="Business category" htmlFor="businessType">
            <Select id="businessType" name="businessType" defaultValue={defaultValues.businessType}>
              {businessTypes.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Business workspace" description="Shown to your team and on workspace documents." />
        <CardBody className="pt-4">
          <Field label="Business name" htmlFor="businessName" error={state.fieldErrors?.businessName}>
            <Input id="businessName" name="businessName" defaultValue={defaultValues.businessName} autoComplete="organization" required />
          </Field>
        </CardBody>
      </Card>

      {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state.success ? (
        <Alert tone="success" title="Profile updated">
          <span className="flex items-center gap-1.5"><CheckCircle2 className="size-3.5" aria-hidden /> Your changes have been saved.</span>
        </Alert>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner label="Saving profile" /> : <Save className="size-4" aria-hidden />}
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
