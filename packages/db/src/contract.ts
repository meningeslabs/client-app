import type { CompanyDetails, ContractSnapshot, Offer, ProjectType } from "./types";
import { computePricing } from "./money";

export const CONTRACT_TEMPLATE_KEY = "meninges-service-agreement";
export const CONTRACT_TEMPLATE_VERSION = "1.0";

export interface ContractConfig {
  scope?: string;
  deliverables?: string[];
  features?: string[];
  exclusions?: string[];
  revisionRounds?: number;
  additionalRevisionFeePaise?: number;
  revisionDefinition?: string;
  revisionSubmissionMethod?: string;
  revisionResponseDays?: number;
  outOfScopePolicy?: string;
  maintenancePeriod?: string;
  supportScope?: string;
  supportAvailability?: string;
  usageLimits?: string;
  suspensionConditions?: string;
  cancellationConditions?: string;
  paymentTerms?: string;
  acceptanceCriteria?: string;
  ipTransfer?: string;
  thirdPartyDependencies?: string;
  deliveryConditions?: string;
  confidentiality?: string;
  dataHandling?: string;
  clientObligations?: string;
  providerObligations?: string;
  refundPolicy?: string;
  limitationOfLiability?: string;
  disputeResolution?: string;
  governingLaw?: string;
  communicationMethod?: string;
  specialTerms?: string;
}

export const defaultContractConfig: Required<ContractConfig> = {
  scope: "",
  deliverables: [],
  features: [],
  exclusions: ["Third-party subscription fees, unless quoted separately", "Content and media not listed in this agreement"],
  revisionRounds: 2,
  additionalRevisionFeePaise: 75_000,
  revisionDefinition:
    "A revision is a request to adjust work already included in the agreed scope: copy edits, layout adjustments, colour changes, or correction of a defect. Revisions must stay within the agreed deliverables.",
  revisionSubmissionMethod:
    "Revisions must be submitted in writing through the client portal or by email to the project contact, consolidated into a single list per round.",
  revisionResponseDays: 3,
  outOfScopePolicy:
    "New features, additional pages, integrations, or changes that alter the agreed scope are not revisions. They require a separately approved written quotation or change order and may affect timeline and cost.",
  maintenancePeriod: "30 days of defect support after handover, unless a maintenance plan is purchased.",
  supportScope: "Defect correction and reasonable configuration support within the delivered scope.",
  supportAvailability: "Business days, 10:00–18:00 IST. Response targets are not guaranteed response times.",
  usageLimits: "Third-party usage, API calls, minutes, storage and licences are limited to the plans and quotas quoted in the offer.",
  suspensionConditions:
    "Services may be suspended for overdue undisputed payments, unlawful use, or material breach after written notice and a reasonable cure period.",
  cancellationConditions:
    "Either party may cancel by written notice. Work completed and committed third-party costs remain payable. Advance payments are adjustable against completed work and are not automatically refundable.",
  paymentTerms:
    "The advance payment is due before work commences. The remaining balance is due before final handover or activation. Recurring fees are billed in advance for each renewal period.",
  acceptanceCriteria:
    "Deliverables are deemed accepted when they materially conform to the agreed scope and the client does not raise specific written deficiencies within seven (7) days of delivery.",
  ipTransfer:
    "On receipt of full payment, ownership of final custom deliverables transfers to the client. Meninges Labs retains ownership of pre-existing tools, frameworks, know-how and reusable components, and grants a non-exclusive licence for their use within the deliverables. Third-party assets remain subject to their own licences.",
  thirdPartyDependencies:
    "Delivery may depend on third-party platforms, APIs, hosting and service providers. Their availability, pricing and policies are outside Meninges Labs' control. Third-party costs are payable by the client unless expressly included.",
  deliveryConditions:
    "Timelines begin after the advance payment, signed agreement and all required client inputs are received. Delays in client feedback, approvals or materials extend the timeline reasonably.",
  confidentiality:
    "Each party will keep the other's non-public business information confidential and use it only for this engagement, except where disclosure is required by law.",
  dataHandling:
    "Client data is processed to deliver the services. Production data handling is described in the Privacy Policy. The client is responsible for having a lawful basis for any personal data it provides.",
  clientObligations:
    "The client will provide accurate project information, timely feedback and approvals, necessary access and materials, and a nominated decision-maker.",
  providerObligations:
    "Meninges Labs will perform the services with reasonable skill and care, keep the client informed of material progress, and use suitably qualified personnel.",
  refundPolicy:
    "Fees for completed work and committed third-party costs are non-refundable. Any refund is at Meninges Labs' discretion or as required by applicable law, and is processed to the original payment method.",
  limitationOfLiability:
    "To the extent permitted by law, neither party is liable for indirect or consequential loss. Meninges Labs' aggregate liability under this agreement is limited to the fees paid for the specific services giving rise to the claim.",
  disputeResolution:
    "The parties will first attempt to resolve disputes through good-faith discussion. Unresolved disputes may be referred to mediation before legal proceedings.",
  governingLaw: "The laws of India.",
  communicationMethod:
    "Formal notices may be sent to the email addresses recorded in this agreement. Project communication may take place through the client portal, email or scheduled calls.",
  specialTerms: "",
};

export function resolveContractConfig(raw: Record<string, unknown> | null | undefined): Required<ContractConfig> {
  const input = (raw ?? {}) as ContractConfig;
  return {
    ...defaultContractConfig,
    ...Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined && value !== "")),
    deliverables: input.deliverables?.length ? input.deliverables : defaultContractConfig.deliverables,
    features: input.features?.length ? input.features : defaultContractConfig.features,
    exclusions: input.exclusions?.length ? input.exclusions : defaultContractConfig.exclusions,
  } as Required<ContractConfig>;
}

export function contractNumberFor(reference: string, version: number) {
  return `ML-AGR-${reference.replace(/[^A-Za-z0-9]/g, "").toUpperCase()}-v${version}`;
}

export interface BuildContractInput {
  offer: Offer;
  client: { businessName: string; authorizedName: string; email: string };
  provider: CompanyDetails;
  contractNumber: string;
  version: number;
  effectiveDate?: Date;
}

/**
 * Deterministic snapshot builder: identical inputs produce identical content,
 * which is what the hash and signature bind to.
 */
export function buildContractSnapshot({
  offer,
  client,
  provider,
  contractNumber,
  version,
  effectiveDate = new Date(),
}: BuildContractInput): ContractSnapshot {
  const config = resolveContractConfig(offer.contract_config);
  const pricing = computePricing({
    amountPaise: offer.amount_paise,
    discountPaise: offer.discount_paise,
    taxRatePercent: offer.tax_rate_percent,
    advancePercent: offer.advance_percent,
  });
  const scopeText = config.scope || offer.scope || offer.description || "As described in the offer.";
  const deliverables = config.deliverables.length ? config.deliverables : offer.deliverables ?? [];
  const exclusions = config.exclusions.length ? config.exclusions : offer.exclusions ?? [];
  const timeline = offer.timeline || "To be agreed after the advance payment and project kick-off.";
  const projectType = offer.project_type as ProjectType;

  const clauses: ContractSnapshot["clauses"] = [
    {
      number: 1,
      title: "Parties",
      body: [
        `This Services Agreement is entered into between ${provider.legalName} ("Meninges Labs", "we", "us") and ${client.businessName} ("Client", "you").`,
        `The Client's authorised representative for this agreement is ${client.authorizedName} (${client.email}).`,
        `Meninges Labs contact: ${provider.supportEmail}.`,
      ],
    },
    {
      number: 2,
      title: "Services",
      body: [
        `Meninges Labs will provide the following services: ${offer.title}.`,
        offer.description || "The services are described in the offer and this agreement.",
        `Project type: ${projectType.replaceAll("_", " ")}.`,
      ],
    },
    { number: 3, title: "Scope of work", body: [scopeText] },
    {
      number: 4,
      title: "Deliverables",
      body: deliverables.length
        ? deliverables.map((item) => `• ${item}`)
        : ["Deliverables are as described in the accepted offer."],
    },
    {
      number: 5,
      title: "Features included",
      body: config.features.length ? config.features.map((item) => `• ${item}`) : ["Features are as described in the accepted offer."],
    },
    {
      number: 6,
      title: "Exclusions",
      body: [...exclusions.map((item) => `• ${item}`), config.outOfScopePolicy],
    },
    {
      number: 7,
      title: "Timeline",
      body: [
        timeline,
        config.deliveryConditions,
        "Any delivery estimate is an estimate, not a guaranteed date, unless a fixed date is expressly stated in this agreement.",
      ],
    },
    {
      number: 8,
      title: "Client responsibilities",
      body: [config.clientObligations],
    },
    {
      number: 9,
      title: "Meninges Labs responsibilities",
      body: [config.providerObligations],
    },
    {
      number: 10,
      title: "Pricing and payment schedule",
      body: [
        `Project amount: ${formatPaise(pricing.projectAmountPaise)} (excluding applicable taxes).`,
        ...(pricing.discountPaise ? [`Discount: ${formatPaise(pricing.discountPaise)}.`] : []),
        `Taxable amount: ${formatPaise(pricing.taxablePaise)}.`,
        `GST at ${pricing.taxRatePercent}%: ${formatPaise(pricing.taxPaise)}.`,
        `Total contract value: ${formatPaise(pricing.totalPaise)}.`,
        `Advance (${pricing.advancePercent}%): ${formatPaise(pricing.advancePaise)}.`,
        `Remaining balance (${100 - pricing.advancePercent}%): ${formatPaise(pricing.balancePaise)}.`,
        ...(offer.monthly_fee_paise ? [`Recurring monthly service fee: ${formatPaise(offer.monthly_fee_paise)} per month, billed in advance.`] : []),
        config.paymentTerms,
      ],
    },
    {
      number: 11,
      title: "Taxes and invoicing",
      body: [
        `GST is charged at ${pricing.taxRatePercent}% unless a different rate is required by law.`,
        "Invoices are issued electronically. Applicable tax and invoicing rules under Indian law apply.",
      ],
    },
    {
      number: 12,
      title: "Revision policy",
      body: [
        `Included revision rounds: ${config.revisionRounds}.`,
        `Additional revision round fee: ${formatPaise(config.additionalRevisionFeePaise)} per round.`,
        config.revisionDefinition,
        `Submission: ${config.revisionSubmissionMethod}`,
        `Review response target: ${config.revisionResponseDays} business days.`,
        config.outOfScopePolicy,
        "Defect corrections required to meet the agreed scope are not counted as revisions and are not charged.",
      ],
    },
    {
      number: 13,
      title: "Additional work and change requests",
      body: [
        config.outOfScopePolicy,
        "Changes are effective only when documented and approved by both parties. Approved changes may adjust fees and timelines.",
      ],
    },
    {
      number: 14,
      title: "Review and acceptance",
      body: [config.acceptanceCriteria],
    },
    {
      number: 15,
      title: "Support and maintenance",
      body: [config.maintenancePeriod, config.supportScope, config.supportAvailability],
    },
    {
      number: 16,
      title: "Third-party services",
      body: [config.thirdPartyDependencies, config.usageLimits],
    },
    {
      number: 17,
      title: "Intellectual property",
      body: [config.ipTransfer],
    },
    {
      number: 18,
      title: "Confidentiality",
      body: [config.confidentiality],
    },
    {
      number: 19,
      title: "Data protection",
      body: [config.dataHandling],
    },
    {
      number: 20,
      title: "Service availability and limitations",
      body: [
        "Services may depend on hosting, network and third-party providers. Meninges Labs does not warrant uninterrupted or error-free operation beyond its reasonable control.",
        config.supportAvailability,
      ],
    },
    {
      number: 21,
      title: "Payment default",
      body: [
        "Undisputed invoices not paid by the due date may attract reasonable interest or late fees where permitted by law.",
        config.suspensionConditions,
      ],
    },
    {
      number: 22,
      title: "Suspension and termination",
      body: [config.suspensionConditions, config.cancellationConditions],
    },
    {
      number: 23,
      title: "Cancellation and refunds",
      body: [config.refundPolicy, config.cancellationConditions],
    },
    {
      number: 24,
      title: "Limitation of liability",
      body: [config.limitationOfLiability],
    },
    {
      number: 25,
      title: "Force majeure",
      body: [
        "Neither party is liable for delay or failure caused by events beyond its reasonable control, including natural disasters, network or utility failures, government action, or civil unrest. Affected obligations are suspended for the duration of the event.",
      ],
    },
    {
      number: 26,
      title: "Dispute resolution",
      body: [config.disputeResolution],
    },
    {
      number: 27,
      title: "Governing law and jurisdiction",
      body: [
        `${config.governingLaw} The courts at ${provider.jurisdiction} have jurisdiction, subject to any mandatory consumer protection rights.`,
      ],
    },
    {
      number: 28,
      title: "Electronic execution",
      body: [
        "The parties agree to execute this agreement electronically. The Client's authenticated action of accepting and signing creates an electronic record and electronic signature intended to be legally binding.",
        "Each signature is bound to the agreement version and a cryptographic hash of its contents. A timestamp generated by the server is authoritative.",
        "The Meninges Labs representative signature image is an adopted signature inserted by Meninges Labs; it is identified separately from the Client's authenticated electronic signature.",
      ],
    },
    {
      number: 29,
      title: "Notices",
      body: [
        config.communicationMethod,
        `Notices to Meninges Labs: ${provider.supportEmail}.`,
        `Notices to the Client: ${client.email}.`,
      ],
    },
  ];

  if (config.specialTerms.trim()) {
    clauses.push({ number: 30, title: "Special terms", body: [config.specialTerms] });
  }

  return {
    template: CONTRACT_TEMPLATE_KEY,
    templateVersion: CONTRACT_TEMPLATE_VERSION,
    generatedAt: effectiveDate.toISOString(),
    contractNumber,
    version,
    effectiveDate: effectiveDate.toISOString(),
    provider,
    client,
    offer: {
      reference: offer.reference,
      title: offer.title,
      description: offer.description ?? "",
      projectType,
      timeline,
      expiryDate: offer.expiry_date,
    },
    scope: [scopeText],
    deliverables,
    exclusions,
    pricing: {
      currency: "INR",
      ...pricing,
      monthlyFeePaise: offer.monthly_fee_paise,
      paymentTerms: config.paymentTerms,
    },
    revisions: {
      includedRounds: config.revisionRounds,
      additionalRoundFeePaise: config.additionalRevisionFeePaise,
      definition: config.revisionDefinition,
      submissionMethod: config.revisionSubmissionMethod,
      responseDays: config.revisionResponseDays,
      outOfScope: config.outOfScopePolicy,
    },
    maintenance: {
      includedPeriod: config.maintenancePeriod,
      supportScope: config.supportScope,
      supportAvailability: config.supportAvailability,
      usageLimits: config.usageLimits,
      suspension: config.suspensionConditions,
      cancellation: config.cancellationConditions,
    },
    terms: {
      acceptanceCriteria: config.acceptanceCriteria,
      ipTransfer: config.ipTransfer,
      thirdParty: config.thirdPartyDependencies,
      deliveryConditions: config.deliveryConditions,
      confidentiality: config.confidentiality,
      dataHandling: config.dataHandling,
      clientObligations: config.clientObligations,
      providerObligations: config.providerObligations,
      refundPolicy: config.refundPolicy,
      liability: config.limitationOfLiability,
      disputeResolution: config.disputeResolution,
      governingLaw: config.governingLaw,
      communication: config.communicationMethod,
      specialTerms: config.specialTerms,
    },
    clauses,
  };
}

function formatPaise(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

/** Stable JSON serialisation so the same snapshot always hashes identically. */
export function canonicalContractJson(snapshot: ContractSnapshot) {
  return stableStringify(snapshot);
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, item]) => item !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`).join(",")}}`;
}
