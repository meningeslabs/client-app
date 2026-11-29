"use client";

import { useActionState } from "react";
import { ArrowRight, Save } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Input,
  Select,
  Spinner,
  Textarea,
} from "@meninges/ui";
import { createOffer, type AdminActionState } from "../../actions";

const initial: AdminActionState = {};

const projectTypes = [
  ["ai_agent", "AI agent"],
  ["website", "Website"],
  ["software", "Software"],
  ["automation", "Automation"],
  ["digital_service", "Digital service"],
  ["other", "Other"],
];

export function OfferForm({ clients }: { clients: Array<{ id: string; business_name: string }> }) {
  const [state, action, pending] = useActionState(createOffer, initial);

  return (
    <form action={action} className="space-y-4">
      <Card>
        <CardHeader title="Project information" description="The client-facing proposal foundation." />
        <CardBody className="grid gap-4 pt-4 sm:grid-cols-2">
          <Field label="Client" htmlFor="clientId" error={state.fieldErrors?.clientId}>
            <Select id="clientId" name="clientId" required defaultValue="">
              <option value="" disabled>Select a client</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>{client.business_name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Project type" htmlFor="projectType" error={state.fieldErrors?.projectType}>
            <Select id="projectType" name="projectType" defaultValue="website">
              {projectTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
          </Field>
          <Field label="Project title" htmlFor="title" error={state.fieldErrors?.title}>
            <Input id="title" name="title" placeholder="Website redesign & booking system" required />
          </Field>
          <Field label="Reference" htmlFor="reference" hint="Generated automatically after saving.">
            <Input id="reference" value="ML-YYYY-XXXXXX" readOnly disabled />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description" htmlFor="description">
              <Textarea id="description" name="description" rows={3} placeholder="Short project summary shown to the client." />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Scope of work" htmlFor="scope">
              <Textarea id="scope" name="scope" rows={3} placeholder="What is included in this engagement." />
            </Field>
          </div>
          <Field label="Deliverables (one per line)" htmlFor="deliverables">
            <Textarea id="deliverables" name="deliverables" rows={3} />
          </Field>
          <Field label="Included features (one per line)" htmlFor="features">
            <Textarea id="features" name="features" rows={3} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Exclusions (one per line)" htmlFor="exclusions">
              <Textarea id="exclusions" name="exclusions" rows={2} />
            </Field>
          </div>
          <Field label="Timeline description" htmlFor="timeline">
            <Input id="timeline" name="timeline" placeholder="4–6 weeks after kick-off" />
          </Field>
          <Field label="Offer expiry" htmlFor="expiryDate" hint="Optional. Acceptance is blocked after this date.">
            <Input id="expiryDate" name="expiryDate" type="date" />
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Pricing" description="Amounts in rupees. Tax and advances are calculated exactly in paise." />
        <CardBody className="grid gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Project amount (INR)" htmlFor="amountRupees" error={state.fieldErrors?.amountRupees}>
            <Input id="amountRupees" name="amountRupees" type="number" min="1" step="1" required />
          </Field>
          <Field label="Discount (INR)" htmlFor="discountRupees">
            <Input id="discountRupees" name="discountRupees" type="number" min="0" step="1" defaultValue="0" />
          </Field>
          <Field label="GST rate (%)" htmlFor="taxRate">
            <Input id="taxRate" name="taxRate" type="number" min="0" max="100" step="0.01" defaultValue="18" />
          </Field>
          <Field label="Advance (%)" htmlFor="advancePercent">
            <Input id="advancePercent" name="advancePercent" type="number" min="0" max="100" step="1" defaultValue="50" />
          </Field>
          <Field label="Monthly service fee (INR)" htmlFor="monthlyRupees" hint="Set 0 for one-time projects.">
            <Input id="monthlyRupees" name="monthlyRupees" type="number" min="0" step="1" defaultValue="0" />
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Revision policy" description="Included rounds and the rate for additional rounds." />
        <CardBody className="grid gap-4 pt-4 sm:grid-cols-2">
          <Field label="Included revision rounds" htmlFor="revisionRounds">
            <Input id="revisionRounds" name="revisionRounds" type="number" min="0" max="50" step="1" defaultValue="2" />
          </Field>
          <Field label="Additional round fee (INR)" htmlFor="revisionFeeRupees">
            <Input id="revisionFeeRupees" name="revisionFeeRupees" type="number" min="0" step="1" defaultValue="750" />
          </Field>
        </CardBody>
      </Card>

      {state.error ? <Alert tone="error">{state.error}</Alert> : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner label="Creating offer" /> : <Save className="size-4" aria-hidden />}
          {pending ? "Creating…" : "Create offer"}
          {!pending ? <ArrowRight className="size-4" aria-hidden /> : null}
        </Button>
      </div>
    </form>
  );
}
