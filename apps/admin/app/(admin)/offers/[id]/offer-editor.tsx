"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";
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
import { updateOfferConfig, type AdminActionState } from "../../actions";

const initial: AdminActionState = {};

const projectTypes = [
  ["ai_agent", "AI agent"],
  ["website", "Website"],
  ["software", "Software"],
  ["automation", "Automation"],
  ["digital_service", "Digital service"],
  ["other", "Other"],
];

const legalFields: Array<{ key: string; label: string; rows?: number }> = [
  { key: "maintenancePeriod", label: "Included maintenance period" },
  { key: "supportScope", label: "Support scope" },
  { key: "supportAvailability", label: "Support availability" },
  { key: "usageLimits", label: "Usage limits" },
  { key: "suspensionConditions", label: "Suspension conditions", rows: 2 },
  { key: "cancellationConditions", label: "Cancellation conditions", rows: 2 },
  { key: "acceptanceCriteria", label: "Acceptance criteria", rows: 2 },
  { key: "ipTransfer", label: "Intellectual property", rows: 3 },
  { key: "thirdPartyDependencies", label: "Third-party dependencies", rows: 2 },
  { key: "deliveryConditions", label: "Delivery conditions", rows: 2 },
  { key: "confidentiality", label: "Confidentiality", rows: 2 },
  { key: "dataHandling", label: "Data handling", rows: 2 },
  { key: "clientObligations", label: "Client obligations", rows: 2 },
  { key: "providerObligations", label: "Meninges Labs obligations", rows: 2 },
  { key: "refundPolicy", label: "Cancellation & refunds", rows: 2 },
  { key: "limitationOfLiability", label: "Limitation of liability", rows: 2 },
  { key: "disputeResolution", label: "Dispute resolution", rows: 2 },
  { key: "governingLaw", label: "Governing law" },
  { key: "communicationMethod", label: "Communication method", rows: 2 },
  { key: "specialTerms", label: "Special terms", rows: 3 },
];

export interface OfferEditorValues {
  id: string;
  title: string;
  description: string;
  projectType: string;
  timeline: string;
  expiryDate: string;
  amountRupees: number;
  discountRupees: number;
  taxRate: number;
  advancePercent: number;
  monthlyRupees: number;
  revisionRounds: number;
  revisionFeeRupees: number;
  config: Record<string, unknown>;
}

export function OfferEditor({ offer, locked }: { offer: OfferEditorValues; locked: boolean }) {
  const [state, action, pending] = useActionState(updateOfferConfig, initial);
  const config = offer.config;
  const text = (key: string) => String(config[key] ?? "");

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="offerId" value={offer.id} />

      {locked ? (
        <Alert tone="info" title="Read-only">
          This agreement has been executed. Commercial terms are locked.
        </Alert>
      ) : null}

      <Card>
        <CardHeader title="Project information" description="Shown in the offer and the generated agreement." />
        <CardBody className="grid gap-4 pt-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="title">
            <Input id="title" name="title" defaultValue={offer.title} disabled={locked} />
          </Field>
          <Field label="Project type" htmlFor="projectType">
            <Select id="projectType" name="projectType" defaultValue={offer.projectType} disabled={locked}>
              {projectTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
          </Field>
          <Field label="Timeline" htmlFor="timeline">
            <Input id="timeline" name="timeline" defaultValue={offer.timeline} disabled={locked} />
          </Field>
          <Field label="Expiry date" htmlFor="expiryDate">
            <Input id="expiryDate" name="expiryDate" type="date" defaultValue={offer.expiryDate} disabled={locked} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description" htmlFor="description">
              <Textarea id="description" name="description" rows={3} defaultValue={offer.description} disabled={locked} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Scope of work" htmlFor="scope">
              <Textarea id="scope" name="scope" rows={3} defaultValue={text("scope")} disabled={locked} />
            </Field>
          </div>
          <Field label="Deliverables (one per line)" htmlFor="deliverables">
            <Textarea id="deliverables" name="deliverables" rows={4} defaultValue={text("deliverables")} disabled={locked} />
          </Field>
          <Field label="Included features (one per line)" htmlFor="features">
            <Textarea id="features" name="features" rows={4} defaultValue={text("features")} disabled={locked} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Exclusions (one per line)" htmlFor="exclusions">
              <Textarea id="exclusions" name="exclusions" rows={3} defaultValue={text("exclusions")} disabled={locked} />
            </Field>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Pricing & payment terms" />
        <CardBody className="grid gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Project amount (INR)" htmlFor="amountRupees">
            <Input id="amountRupees" name="amountRupees" type="number" min="1" step="1" defaultValue={offer.amountRupees} disabled={locked} />
          </Field>
          <Field label="Discount (INR)" htmlFor="discountRupees">
            <Input id="discountRupees" name="discountRupees" type="number" min="0" step="1" defaultValue={offer.discountRupees} disabled={locked} />
          </Field>
          <Field label="GST rate (%)" htmlFor="taxRate">
            <Input id="taxRate" name="taxRate" type="number" min="0" max="100" step="0.01" defaultValue={offer.taxRate} disabled={locked} />
          </Field>
          <Field label="Advance (%)" htmlFor="advancePercent">
            <Input id="advancePercent" name="advancePercent" type="number" min="0" max="100" step="1" defaultValue={offer.advancePercent} disabled={locked} />
          </Field>
          <Field label="Monthly service fee (INR)" htmlFor="monthlyRupees">
            <Input id="monthlyRupees" name="monthlyRupees" type="number" min="0" step="1" defaultValue={offer.monthlyRupees} disabled={locked} />
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Revision policy" />
        <CardBody className="grid gap-4 pt-4 sm:grid-cols-2">
          <Field label="Included rounds" htmlFor="revisionRounds">
            <Input id="revisionRounds" name="revisionRounds" type="number" min="0" max="50" step="1" defaultValue={offer.revisionRounds} disabled={locked} />
          </Field>
          <Field label="Additional round fee (INR)" htmlFor="revisionFeeRupees">
            <Input id="revisionFeeRupees" name="revisionFeeRupees" type="number" min="0" step="1" defaultValue={offer.revisionFeeRupees} disabled={locked} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="What counts as a revision" htmlFor="revisionDefinition">
              <Textarea id="revisionDefinition" name="revisionDefinition" rows={3} defaultValue={text("revisionDefinition")} disabled={locked} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="How revisions are submitted" htmlFor="revisionSubmissionMethod">
              <Textarea id="revisionSubmissionMethod" name="revisionSubmissionMethod" rows={2} defaultValue={text("revisionSubmissionMethod")} disabled={locked} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Out-of-scope / new feature policy" htmlFor="outOfScopePolicy">
              <Textarea id="outOfScopePolicy" name="outOfScopePolicy" rows={3} defaultValue={text("outOfScopePolicy")} disabled={locked} />
            </Field>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Payment, maintenance & support" />
        <CardBody className="grid gap-4 pt-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Payment terms" htmlFor="paymentTerms">
              <Textarea id="paymentTerms" name="paymentTerms" rows={3} defaultValue={text("paymentTerms")} disabled={locked} />
            </Field>
          </div>
          {legalFields.slice(0, 5).map((field) => (
            <div key={field.key} className={field.rows && field.rows > 2 ? "sm:col-span-2" : undefined}>
              <Field label={field.label} htmlFor={field.key}>
                <Textarea id={field.key} name={field.key} rows={field.rows ?? 1} defaultValue={text(field.key)} disabled={locked} />
              </Field>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Agreement terms" description="Review these before publishing. They become the contract content." />
        <CardBody className="grid gap-4 pt-4 sm:grid-cols-2">
          {legalFields.slice(5).map((field) => (
            <div key={field.key} className={field.rows && field.rows > 2 ? "sm:col-span-2" : undefined}>
              <Field label={field.label} htmlFor={field.key}>
                <Textarea id={field.key} name={field.key} rows={field.rows ?? 1} defaultValue={text(field.key)} disabled={locked} />
              </Field>
            </div>
          ))}
        </CardBody>
      </Card>

      {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state.success ? (
        <Alert tone="success" title="Offer saved">
          Changes are saved. Publish a new agreement version for the client to review them.
        </Alert>
      ) : null}

      {!locked ? (
        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending ? <Spinner label="Saving offer" /> : <Save className="size-4" aria-hidden />}
            {pending ? "Saving…" : "Save offer & terms"}
          </Button>
        </div>
      ) : null}
    </form>
  );
}
