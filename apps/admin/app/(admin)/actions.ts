"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createNotification,
  getCompanyDetails,
  getSupabaseAdmin,
  hashAuditPayload,
  hashContractSnapshot,
  missingCompanyDetails,
  recordAudit,
} from "@meninges/db/server";
import {
  buildContractSnapshot,
  computePricing,
  contractNumberFor,
  resolveContractConfig,
  rupeesToPaise,
} from "@meninges/db";
import type { Contract, ContractConfig } from "@meninges/db";
import { CONTRACT_TEMPLATE_KEY, CONTRACT_TEMPLATE_VERSION } from "@meninges/db/contract";
import { requireAdminSession } from "@/lib/session";

export interface AdminActionState {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: boolean;
}

function lines(value: FormDataEntryValue | null): string[] {
  return String(value ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

const createSchema = z.object({
  clientId: z.string().uuid("Select a client."),
  title: z.string().trim().min(3, "Enter a project title.").max(160),
  projectType: z.enum(["ai_agent", "website", "software", "automation", "digital_service", "other"]),
  description: z.string().trim().max(4000).optional(),
  scope: z.string().trim().max(4000).optional(),
  timeline: z.string().trim().max(500).optional(),
  expiryDate: z.string().optional(),
  amountRupees: z.coerce.number().min(1, "Enter the project amount."),
  discountRupees: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(18),
  advancePercent: z.coerce.number().int().min(0).max(100).default(50),
  monthlyRupees: z.coerce.number().min(0).default(0),
  revisionRounds: z.coerce.number().int().min(0).max(50).default(2),
  revisionFeeRupees: z.coerce.number().min(0).default(750),
});

export async function createOffer(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const { db: admin, user } = await requireAdminSession();
  const parsed = createSchema.safeParse({
    clientId: formData.get("clientId"),
    title: formData.get("title"),
    projectType: formData.get("projectType"),
    description: formData.get("description") || undefined,
    scope: formData.get("scope") || undefined,
    timeline: formData.get("timeline") || undefined,
    expiryDate: formData.get("expiryDate") || undefined,
    amountRupees: formData.get("amountRupees"),
    discountRupees: formData.get("discountRupees") || 0,
    taxRate: formData.get("taxRate") || 18,
    advancePercent: formData.get("advancePercent") || 50,
    monthlyRupees: formData.get("monthlyRupees") || 0,
    revisionRounds: formData.get("revisionRounds") || 2,
    revisionFeeRupees: formData.get("revisionFeeRupees") || 750,
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { error: "Check the highlighted fields.", fieldErrors };
  }

  const input = parsed.data;
  const { data: client } = await admin
    .from("clients")
    .select("id,business_name")
    .eq("id", input.clientId)
    .maybeSingle();
  if (!client) return { error: "Client not found." };

  const pricing = computePricing({
    amountPaise: rupeesToPaise(input.amountRupees),
    discountPaise: rupeesToPaise(input.discountRupees),
    taxRatePercent: input.taxRate,
    advancePercent: input.advancePercent,
  });

  const config: ContractConfig = {
    scope: input.scope,
    deliverables: lines(formData.get("deliverables")),
    features: lines(formData.get("features")),
    exclusions: lines(formData.get("exclusions")),
    revisionRounds: input.revisionRounds,
    additionalRevisionFeePaise: rupeesToPaise(input.revisionFeeRupees),
  };

  const reference = `ML-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const { data: offer, error } = await admin
    .from("offers")
    .insert({
      client_id: client.id,
      created_by: user.id,
      title: input.title,
      reference,
      description: input.description ?? null,
      scope: input.scope ?? null,
      deliverables: config.deliverables,
      features: config.features,
      exclusions: config.exclusions,
      timeline: input.timeline ?? null,
      project_type: input.projectType,
      amount_paise: pricing.projectAmountPaise,
      discount_paise: pricing.discountPaise,
      tax_rate_percent: pricing.taxRatePercent,
      tax_paise: pricing.taxPaise,
      total_paise: pricing.totalPaise,
      advance_percent: pricing.advancePercent,
      advance_paise: pricing.advancePaise,
      balance_paise: pricing.balancePaise,
      monthly_fee_paise: input.monthlyRupees > 0 ? rupeesToPaise(input.monthlyRupees) : null,
      revision_rounds: input.revisionRounds,
      additional_revision_fee_paise: rupeesToPaise(input.revisionFeeRupees),
      contract_config: config,
      status: "draft",
      expiry_date: input.expiryDate || null,
    })
    .select("id")
    .single();

  if (error || !offer) return { error: "Could not create the offer. Please try again." };

  await recordAudit(admin, {
    actorUserId: user.id,
    clientId: client.id,
    action: "admin.offer_created",
    entityType: "offer",
    entityId: offer.id,
    metadata: { reference, total_paise: pricing.totalPaise },
  });

  revalidatePath("/offers");
  redirect(`/offers/${offer.id}`);
}

const stringKeys = [
  "scope", "deliverables", "features", "exclusions", "timeline",
  "revisionDefinition", "revisionSubmissionMethod", "outOfScopePolicy",
  "maintenancePeriod", "supportScope", "supportAvailability", "usageLimits",
  "suspensionConditions", "cancellationConditions", "paymentTerms",
  "acceptanceCriteria", "ipTransfer", "thirdPartyDependencies", "deliveryConditions",
  "confidentiality", "dataHandling", "clientObligations", "providerObligations",
  "refundPolicy", "limitationOfLiability", "disputeResolution", "governingLaw",
  "communicationMethod", "specialTerms",
] as const;

export async function updateOfferConfig(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const { db: admin, user } = await requireAdminSession();
  const offerId = String(formData.get("offerId") ?? "");
  if (!offerId) return { error: "Missing offer." };

  const { data: offer } = await admin
    .from("offers")
    .select("*")
    .eq("id", offerId)
    .maybeSingle<Record<string, unknown> & { id: string; client_id: string; contract_config: Record<string, unknown>; reference: string }>();
  if (!offer) return { error: "Offer not found." };

  const { data: executed } = await admin
    .from("contracts")
    .select("id")
    .eq("offer_id", offerId)
    .eq("status", "executed")
    .limit(1)
    .maybeSingle();
  if (executed) return { error: "The agreement is executed and cannot be edited. Issue a revised offer instead." };

  const amountPaise = rupeesToPaise(Number(formData.get("amountRupees") ?? 0));
  const discountPaise = rupeesToPaise(Number(formData.get("discountRupees") ?? 0));
  const taxRate = Number(formData.get("taxRate") ?? 18);
  const advancePercent = Number(formData.get("advancePercent") ?? 50);
  const monthly = Number(formData.get("monthlyRupees") ?? 0);
  const revisionRounds = Number(formData.get("revisionRounds") ?? 2);
  const revisionFee = rupeesToPaise(Number(formData.get("revisionFeeRupees") ?? 750));
  // Number("") is 0 and Number("abc") is NaN; NaN slips past every `<` check
  // below, so reject non-finite pricing before anything is computed.
  if (
    ![amountPaise, discountPaise, taxRate, advancePercent, monthly, revisionRounds, revisionFee].every(
      Number.isFinite,
    )
  ) {
    return { error: "Enter valid numbers for amount, tax and advance." };
  }
  if (amountPaise < 100) return { error: "Enter a valid project amount." };
  if (taxRate < 0 || taxRate > 100 || advancePercent < 0 || advancePercent > 100) {
    return { error: "Tax and advance percentages must be between 0 and 100." };
  }

  const pricing = computePricing({
    amountPaise,
    discountPaise,
    taxRatePercent: taxRate,
    advancePercent,
  });

  const existingConfig = resolveContractConfig(offer.contract_config);
  const config: Record<string, unknown> = { ...existingConfig };
  for (const key of stringKeys) {
    const value = formData.get(key);
    if (value === null) continue;
    if (key === "deliverables" || key === "features" || key === "exclusions") {
      config[key] = lines(value);
    } else if (key === "scope") {
      config[key] = String(value).trim();
    } else {
      config[key] = String(value).trim();
    }
  }
  config.revisionRounds = revisionRounds;
  config.additionalRevisionFeePaise = revisionFee;

  const title = String(formData.get("title") ?? "").trim();
  const timeline = String(formData.get("timeline") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const projectType = String(formData.get("projectType") ?? "other");
  const expiry = String(formData.get("expiryDate") ?? "").trim();

  const { error } = await admin
    .from("offers")
    .update({
      title: title.length >= 3 ? title : undefined,
      description: description || null,
      scope: String(config.scope || "") || null,
      deliverables: config.deliverables,
      features: config.features,
      exclusions: config.exclusions,
      timeline: timeline || null,
      project_type: projectType,
      amount_paise: pricing.projectAmountPaise,
      discount_paise: pricing.discountPaise,
      tax_rate_percent: pricing.taxRatePercent,
      tax_paise: pricing.taxPaise,
      total_paise: pricing.totalPaise,
      advance_percent: pricing.advancePercent,
      advance_paise: pricing.advancePaise,
      balance_paise: pricing.balancePaise,
      monthly_fee_paise: monthly > 0 ? rupeesToPaise(monthly) : null,
      revision_rounds: revisionRounds,
      additional_revision_fee_paise: revisionFee,
      contract_config: config,
      expiry_date: expiry || null,
    })
    .eq("id", offerId);

  if (error) return { error: "Could not save the offer. Please try again." };

  await recordAudit(admin, {
    actorUserId: user.id,
    clientId: offer.client_id,
    action: "admin.offer_updated",
    entityType: "offer",
    entityId: offerId,
    metadata: { total_paise: pricing.totalPaise },
  });

  revalidatePath(`/offers/${offerId}`);
  return { success: true };
}

export async function sendOffer(formData: FormData): Promise<void> {
  const { db: admin, user } = await requireAdminSession();
  const offerId = String(formData.get("offerId") ?? "");
  const { data: offer } = await admin
    .from("offers")
    .select("id,client_id,title,reference,status")
    .eq("id", offerId)
    .maybeSingle<{ id: string; client_id: string; title: string; reference: string; status: string }>();
  if (!offer) redirect("/offers?error=not_found");

  await admin
    .from("offers")
    .update({ status: offer.status === "draft" ? "sent" : offer.status, sent_at: new Date().toISOString() })
    .eq("id", offer.id);

  await createNotification(admin, {
    clientId: offer.client_id,
    title: "New offer received",
    body: `${offer.title} (${offer.reference}) is ready for review in your workspace.`,
    type: "offer_received",
    relatedEntityType: "offer",
    relatedEntityId: offer.id,
  });
  await recordAudit(admin, {
    actorUserId: user.id,
    clientId: offer.client_id,
    action: "admin.offer_sent",
    entityType: "offer",
    entityId: offer.id,
    metadata: { reference: offer.reference },
  });
  revalidatePath("/offers");
  revalidatePath(`/offers/${offer.id}`);
}

async function appendContractEvent(
  admin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  contractId: string,
  actorUserId: string,
  eventType: string,
  metadata: Record<string, unknown>,
) {
  const { data: last } = await admin
    .from("contract_audit_events")
    .select("event_hash")
    .eq("contract_id", contractId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ event_hash: string }>();
  const createdAt = new Date().toISOString();
  const eventHash = hashAuditPayload(last?.event_hash ?? "GENESIS", {
    contract_id: contractId,
    actor_user_id: actorUserId,
    event_type: eventType,
    metadata,
    created_at: createdAt,
  });
  await admin.from("contract_audit_events").insert({
    contract_id: contractId,
    actor_user_id: actorUserId,
    event_type: eventType,
    metadata,
    event_hash: eventHash,
    created_at: createdAt,
  });
}

export async function publishContract(formData: FormData): Promise<void> {
  const { db: admin, user } = await requireAdminSession();
  const offerId = String(formData.get("offerId") ?? "");
  const back = `/offers/${offerId}`;

  const missing = missingCompanyDetails();
  if (missing.length) {
    redirect(`${back}?error=${encodeURIComponent(`Configure ${missing.join(", ")} before publishing an agreement.`)}`);
  }

  const { data: offer } = await admin.from("offers").select("*").eq("id", offerId).maybeSingle();
  if (!offer) redirect("/offers?error=not_found");
  if (!offer.client_id) redirect(`${back}?error=${encodeURIComponent("Assign a client before publishing.")}`);

  const { data: client } = await admin
    .from("clients")
    .select("id,business_name")
    .eq("id", offer.client_id)
    .maybeSingle<{ id: string; business_name: string }>();
  if (!client) redirect(`${back}?error=${encodeURIComponent("Client not found.")}`);

  const { data: existingContracts } = await admin
    .from("contracts")
    .select("*")
    .eq("offer_id", offerId)
    .order("version", { ascending: false })
    .returns<Contract[]>();
  const latest = existingContracts?.[0];
  if (latest?.status === "executed") {
    redirect(`${back}?error=${encodeURIComponent("The executed agreement is immutable. Create a revised offer for changes.")}`);
  }

  // Two queries, not an embed: client_members references auth.users, not
  // profiles, so PostgREST cannot join them (PGRST200).
  const { data: clientMember } = await admin
    .from("client_members")
    .select("user_id")
    .eq("client_id", client.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle<{ user_id: string }>();
  const { data: clientProfile } = clientMember
    ? await admin
        .from("profiles")
        .select("full_name,email")
        .eq("id", clientMember.user_id)
        .maybeSingle<{ full_name: string | null; email: string | null }>()
    : { data: null };

  const company = getCompanyDetails();
  if (!clientProfile?.email) {
    redirect(`${back}?error=${encodeURIComponent("Invite the client to the workspace before publishing the agreement.")}`);
  }
  const version = (latest?.version ?? 0) + 1;
  const contractNumber = contractNumberFor(offer.reference, version);
  const providerName = process.env.COMPANY_SIGNATORY_NAME ?? "Authorised Representative";
  const now = new Date();

  const snapshot = buildContractSnapshot({
    offer,
    client: {
      businessName: client.business_name,
      authorizedName: clientProfile?.full_name ?? client.business_name,
      email: clientProfile?.email ?? "",
    },
    provider: company,
    contractNumber,
    version,
    effectiveDate: now,
  });
  const contentHash = hashContractSnapshot(snapshot);

  if (latest && ["published", "viewed", "awaiting_signature", "partially_signed"].includes(latest.status)) {
    await admin.from("contracts").update({ status: "cancelled" }).eq("id", latest.id);
    await appendContractEvent(admin, latest.id, user.id, "contract.superseded", { replaced_by_version: version });
  }

  const { data: contract, error } = await admin
    .from("contracts")
    .insert({
      offer_id: offerId,
      client_id: client.id,
      contract_number: contractNumber,
      version,
      template_key: CONTRACT_TEMPLATE_KEY,
      content_snapshot: snapshot,
      content_hash: contentHash,
      status: "published",
      created_by: user.id,
      published_at: now.toISOString(),
    })
    .select("id")
    .single();

  if (error || !contract) {
    redirect(`${back}?error=${encodeURIComponent("Could not publish the agreement.")}`);
  }

  await admin.from("contract_signatures").insert({
    contract_id: contract.id,
    signer_user_id: null,
    signer_name: providerName,
    signer_email: company.supportEmail,
    signer_role: "provider",
    authentication_method: "inserted_signature_image",
    consent_given: false,
    signed_at: now.toISOString(),
    document_hash: contentHash,
    signature_reference: "meninges-signature.png",
    audit_metadata: {
      note: "Company signature image inserted by an administrator; distinct from the client's authenticated electronic signature.",
      added_by: user.id,
    },
  });

  await appendContractEvent(admin, contract.id, user.id, "contract.published", {
    version,
    document_hash: contentHash,
    template: `${CONTRACT_TEMPLATE_KEY} v${CONTRACT_TEMPLATE_VERSION}`,
    provider_signature: "inserted_image",
  });

  const { data: project } = await admin
    .from("projects")
    .select("id,status")
    .eq("offer_id", offerId)
    .maybeSingle<{ id: string; status: string }>();
  if (project) {
    await admin.from("projects").update({ contract_id: contract.id, status: "contract_pending" }).eq("id", project.id);
  }

  await admin
    .from("offers")
    .update({ status: offer.status === "draft" ? "sent" : offer.status, sent_at: offer.sent_at ?? now.toISOString() })
    .eq("id", offer.id);

  await createNotification(admin, {
    clientId: client.id,
    userId: clientMember?.user_id ?? null,
    title: "Agreement ready to review",
    body: `Version ${version} of the agreement for ${offer.title} is ready. Review and sign it to unlock the advance payment.`,
    type: "offer_received",
    relatedEntityType: "offer",
    relatedEntityId: offer.id,
  });

  await recordAudit(admin, {
    actorUserId: user.id,
    clientId: client.id,
    action: "admin.contract_published",
    entityType: "contract",
    entityId: contract.id,
    metadata: { offer_id: offerId, version, document_hash: contentHash },
  });

  revalidatePath(`${back}`);
  revalidatePath("/contracts");
  redirect(`${back}?published=${contract.id}`);
}
