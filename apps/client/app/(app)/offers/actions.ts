"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import {
  createNotification,
  getClientContext,
  getSupabaseAdmin,
  hashAuditPayload,
  hashContractSnapshot,
  recordAudit,
} from "@meninges/db/server";
import type { Contract, ContractSignature, Offer } from "@meninges/db";
import { verifySignaturePhoto } from "@/lib/signature-check";

type ActionResult = { ok: boolean; error?: string; projectId?: string };

async function authorised() {
  const ctx = await getClientContext();
  if (!ctx?.client) return null;
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  return { ctx, admin };
}

async function appendContractEvent(
  admin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  contractId: string,
  actorUserId: string | null,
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
  const payload = { contract_id: contractId, actor_user_id: actorUserId, event_type: eventType, metadata, created_at: createdAt };
  const eventHash = hashAuditPayload(last?.event_hash ?? "GENESIS", payload);
  await admin.from("contract_audit_events").insert({
    contract_id: contractId,
    actor_user_id: actorUserId,
    event_type: eventType,
    metadata,
    event_hash: eventHash,
    created_at: createdAt,
  });
}

export async function markOfferViewed(offerId: string): Promise<void> {
  const session = await authorised();
  if (!session) return;
  const { ctx, admin } = session;
  const { data: offer } = await admin
    .from("offers")
    .select("id,client_id,status,viewed_at")
    .eq("id", offerId)
    .eq("client_id", ctx.client!.id)
    .maybeSingle<Pick<Offer, "id" | "client_id" | "status" | "viewed_at">>();
  if (!offer || offer.status !== "sent") return;
  await admin
    .from("offers")
    .update({ status: "viewed", viewed_at: new Date().toISOString() })
    .eq("id", offer.id)
    .eq("status", "sent");
}

export async function acceptOffer(offerId: string): Promise<ActionResult> {
  const session = await authorised();
  if (!session) return { ok: false, error: "Your session has expired. Sign in again." };
  const { ctx, admin } = session;
  const clientId = ctx.client!.id;
  if (!["owner", "admin"].includes(ctx.membership?.role ?? "")) {
    return { ok: false, error: "Only a workspace owner or admin can accept offers." };
  }

  const { data: offer } = await admin
    .from("offers")
    .select("*")
    .eq("id", offerId)
    .eq("client_id", clientId)
    .maybeSingle<Offer>();

  if (!offer) return { ok: false, error: "This offer is no longer available." };
  if (offer.status === "accepted") {
    const { data: existing } = await admin
      .from("projects")
      .select("id")
      .eq("offer_id", offer.id)
      .limit(1)
      .maybeSingle();
    return { ok: true, projectId: existing?.id };
  }
  if (!["sent", "viewed"].includes(offer.status)) {
    return { ok: false, error: "This offer can no longer be accepted. Contact your project team." };
  }
  if (offer.expiry_date && new Date(`${offer.expiry_date}T23:59:59+05:30`).getTime() < Date.now()) {
    await admin.from("offers").update({ status: "expired" }).eq("id", offer.id);
    return { ok: false, error: "This offer has expired. Ask your project team for a revised offer." };
  }

  const now = new Date().toISOString();

  // Create the project BEFORE flipping the offer. If this half fails the offer
  // is still acceptable, so a retry recovers instead of dead-ending the client.
  let projectId: string | undefined;
  const { data: existingProject } = await admin
    .from("projects")
    .select("id")
    .eq("offer_id", offer.id)
    .limit(1)
    .maybeSingle();

  if (existingProject) {
    projectId = existingProject.id;
  } else {
    const { data: project, error: projectError } = await admin
      .from("projects")
      .insert({
        client_id: clientId,
        offer_id: offer.id,
        title: offer.title,
        description: offer.description,
        type: offer.project_type,
        status: "contract_pending",
      })
      .select("id")
      .single();

    if (projectError?.code === "23505") {
      // A concurrent submit won; projects_offer_unique guarantees one project.
      const { data: raced } = await admin
        .from("projects")
        .select("id")
        .eq("offer_id", offer.id)
        .limit(1)
        .maybeSingle();
      projectId = raced?.id;
    } else if (projectError || !project) {
      return { ok: false, error: "We could not create your project. Nothing was charged. Please try again." };
    } else {
      projectId = project.id;
    }
  }

  if (!projectId) {
    return { ok: false, error: "We could not create your project. Please try again." };
  }

  const { error: acceptError } = await admin
    .from("offers")
    .update({ status: "accepted", accepted_at: now, viewed_at: offer.viewed_at ?? now })
    .eq("id", offer.id)
    .in("status", ["sent", "viewed"]);
  if (acceptError) return { ok: false, error: "We could not record your acceptance. Please try again." };

  const { data: existingPayment } = await admin
    .from("payments")
    .select("id")
    .eq("offer_id", offer.id)
    .eq("payment_type", "advance")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!existingPayment) {
    await admin.from("payments").insert({
      client_id: clientId,
      project_id: projectId,
      offer_id: offer.id,
      payment_type: "advance",
      amount_paise: offer.advance_paise,
      status: "pending",
      receipt: `${offer.reference}-ADV`,
      notes: { created_from: "offer_acceptance" },
    });
  }

  await recordAudit(admin, {
    actorUserId: ctx.userId,
    clientId,
    action: "offer.accepted",
    entityType: "offer",
    entityId: offer.id,
    metadata: { reference: offer.reference, total_paise: offer.total_paise },
  });
  await createNotification(admin, {
    clientId,
    userId: ctx.userId,
    title: "Offer accepted",
    body: `${offer.title} has been accepted. Review and sign the agreement to continue.`,
    type: "offer_accepted",
    relatedEntityType: "offer",
    relatedEntityId: offer.id,
  });

  revalidatePath("/offers");
  revalidatePath(`/offers/${offer.id}`);
  revalidatePath("/dashboard");
  return { ok: true, projectId };
}

export async function markContractViewed(contractId: string): Promise<void> {
  const session = await authorised();
  if (!session) return;
  const { ctx, admin } = session;
  const { data: contract } = await admin
    .from("contracts")
    .select("id,client_id,status")
    .eq("id", contractId)
    .eq("client_id", ctx.client!.id)
    .maybeSingle<Pick<Contract, "id" | "client_id" | "status">>();
  if (!contract || contract.status !== "published") return;
  await admin.from("contracts").update({ status: "viewed" }).eq("id", contract.id).eq("status", "published");
  await appendContractEvent(admin, contract.id, ctx.userId, "contract.viewed", {
    viewer: ctx.email,
  });
}

export async function signContract(input: {
  contractId: string;
  signerName: string;
  consentAgreement: boolean;
  consentElectronic: boolean;
  signaturePhoto?: string | null;
}): Promise<ActionResult> {
  const session = await authorised();
  if (!session) return { ok: false, error: "Your session has expired. Sign in again." };
  const { ctx, admin } = session;
  const clientId = ctx.client!.id;

  const signerName = input.signerName.trim();
  if (!["owner", "admin"].includes(ctx.membership?.role ?? "")) {
    return { ok: false, error: "Only a workspace owner or admin can sign agreements." };
  }
  if (!input.consentAgreement || !input.consentElectronic) {
    return { ok: false, error: "Both consent confirmations are required to sign." };
  }
  if (signerName.length < 2 || signerName.length > 120) {
    return { ok: false, error: "Enter the full name of the authorised signatory." };
  }

  const { data: contract } = await admin
    .from("contracts")
    .select("*")
    .eq("id", input.contractId)
    .eq("client_id", clientId)
    .maybeSingle<Contract>();
  if (!contract) return { ok: false, error: "Agreement not found." };
  if (contract.status === "executed") return { ok: true };
  if (!["published", "viewed", "awaiting_signature", "partially_signed"].includes(contract.status)) {
    return { ok: false, error: "This agreement cannot be signed in its current state." };
  }

  // Bind the signature to the exact published version and content.
  const expectedHash = hashContractSnapshot(contract.content_snapshot);
  if (expectedHash !== contract.content_hash) {
    return { ok: false, error: "The agreement changed after publication. Ask your project team to reissue it." };
  }

  const { data: offer } = await admin
    .from("offers")
    .select("*")
    .eq("id", contract.offer_id)
    .eq("client_id", clientId)
    .maybeSingle<Offer>();
  if (!offer) return { ok: false, error: "The linked offer is unavailable." };
  if (offer.status !== "accepted") {
    return { ok: false, error: "Accept the offer before signing the agreement." };
  }
  if (offer.expiry_date && new Date(`${offer.expiry_date}T23:59:59+05:30`).getTime() < Date.now()) {
    return { ok: false, error: "The offer linked to this agreement has expired." };
  }

  const { data: providerSignature } = await admin
    .from("contract_signatures")
    .select("id")
    .eq("contract_id", contract.id)
    .eq("signer_role", "provider")
    .maybeSingle<Pick<ContractSignature, "id">>();
  if (!providerSignature) {
    return { ok: false, error: "This agreement is not fully prepared yet. Contact your project team." };
  }

  const headerStore = await headers();
  const signedAt = new Date().toISOString();
  const signerEmail = ctx.email || contract.content_snapshot.client.email;

  // Optional paper signature photo: stored privately and checked by the vision
  // model. A provider outage records "unverified" instead of blocking signing.
  let photoPath: string | null = null;
  let photoVerified: boolean | null = null;
  if (input.signaturePhoto) {
    const dataUrl = input.signaturePhoto;
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(dataUrl) || dataUrl.length > 3_500_000) {
      return { ok: false, error: "That signature photo could not be used. Try taking it again." };
    }
    const path = `signatures/${contract.id}/${Date.now()}.jpg`;
    const { error: uploadError } = await admin.storage
      .from("images")
      .upload(path, Buffer.from(dataUrl.split(",")[1] ?? "", "base64"), { contentType: "image/jpeg" });
    if (uploadError) return { ok: false, error: "Could not upload the signature photo. Try again." };
    const check = await verifySignaturePhoto(dataUrl);
    if (check.isSignature === false) {
      await admin.storage.from("images").remove([path]);
      return {
        ok: false,
        error: "That photo does not look like a handwritten signature. Sign on plain paper and retake it.",
      };
    }
    photoPath = path;
    photoVerified = check.isSignature;
  }

  // Unique(contract_id, signer_role) makes a duplicate submission safe.
  const { error: signatureError } = await admin.from("contract_signatures").insert({
    contract_id: contract.id,
    signer_user_id: ctx.userId,
    signer_name: signerName,
    signer_email: signerEmail,
    signer_role: "client",
    authentication_method: "authenticated_session",
    consent_given: true,
    consent_timestamp: signedAt,
    signed_at: signedAt,
    document_hash: contract.content_hash,
    signature_reference: `sig_${contract.id.slice(0, 8)}_${Date.now()}`,
    audit_metadata: {
      user_agent: headerStore.get("user-agent") ?? "unknown",
      consent_agreement: true,
      consent_electronic: true,
      authentication: "supabase_session",
      signer_role: ctx.membership?.role ?? "member",
      contract_version: contract.version,
      ...(photoPath ? { signature_photo: photoPath, signature_photo_verified: photoVerified } : {}),
    },
  });

  if (signatureError && signatureError.code !== "23505") {
    return { ok: false, error: "We could not record your signature. Please try again." };
  }

  const { data: clientSignature } = await admin
    .from("contract_signatures")
    .select("id,signed_at")
    .eq("contract_id", contract.id)
    .eq("signer_role", "client")
    .maybeSingle<Pick<ContractSignature, "id" | "signed_at">>();

  const effectiveExecutedAt = clientSignature?.signed_at ?? signedAt;
  const { data: executedRows, error: executeError } = await admin
    .from("contracts")
    .update({ status: "executed", executed_at: effectiveExecutedAt })
    .eq("id", contract.id)
    .in("status", ["published", "viewed", "awaiting_signature", "partially_signed"])
    .select("id");

  if (executeError) {
    return {
      ok: false,
      error: `Your signature was saved, but the agreement could not be finalised (${executeError.message}). Contact support with reference ${contract.id.slice(0, 8)}.`,
    };
  }
  if (!executedRows || executedRows.length === 0) {
    const { data: current } = await admin
      .from("contracts")
      .select("status")
      .eq("id", contract.id)
      .maybeSingle<{ status: string }>();
    if (current?.status !== "executed") {
      return {
        ok: false,
        error: `Your signature was saved, but the agreement is still "${current?.status ?? "unknown"}" and was not finalised. Contact support with reference ${contract.id.slice(0, 8)}.`,
      };
    }
  }

  const { data: project } = await admin
    .from("projects")
    .select("id,status")
    .eq("offer_id", offer.id)
    .maybeSingle<{ id: string; status: string }>();
  if (project && ["contract_pending", "offer_pending"].includes(project.status)) {
    await admin.from("projects").update({ status: "awaiting_advance" }).eq("id", project.id);
  }

  await appendContractEvent(admin, contract.id, ctx.userId, "contract.signed", {
    signer_name: signerName,
    signer_email: signerEmail,
    authentication_method: "authenticated_session",
    consent: true,
    document_hash: contract.content_hash,
    contract_version: contract.version,
  });
  await appendContractEvent(admin, contract.id, ctx.userId, "contract.executed", {
    executed_at: effectiveExecutedAt,
    document_hash: contract.content_hash,
  });
  await recordAudit(admin, {
    actorUserId: ctx.userId,
    clientId,
    action: "contract.executed",
    entityType: "contract",
    entityId: contract.id,
    metadata: { offer_id: offer.id, version: contract.version, document_hash: contract.content_hash },
  });
  await createNotification(admin, {
    clientId,
    userId: ctx.userId,
    title: "Agreement signed",
    body: "Your agreement is complete. You can now proceed with the advance payment.",
    type: "contract_executed",
    relatedEntityType: "contract",
    relatedEntityId: contract.id,
  });

  revalidatePath(`/offers/${offer.id}`);
  revalidatePath("/dashboard");
  revalidatePath("/projects");
  return { ok: true };
}

export async function createRechargePayment(
  subscriptionId: string,
): Promise<{ ok: boolean; error?: string; paymentId?: string }> {
  const session = await authorised();
  if (!session) return { ok: false, error: "Your session has expired." };
  const { ctx, admin } = session;
  const { data: subscription } = await admin
    .from("subscriptions")
    .select("*")
    .eq("id", subscriptionId)
    .eq("client_id", ctx.client!.id)
    .maybeSingle<{ id: string; agent_id: string; amount_paise: number; status: string; plan_name: string | null }>();
  if (!subscription) return { ok: false, error: "Subscription not found." };
  if (["cancelled", "paused"].includes(subscription.status)) {
    return { ok: false, error: "This subscription cannot be recharged. Contact support." };
  }

  const { data: existing } = await admin
    .from("payments")
    .select("id")
    .eq("subscription_id", subscription.id)
    .eq("payment_type", "recharge")
    .in("status", ["pending", "processing"])
    .limit(1)
    .maybeSingle();
  if (existing) return { ok: true, paymentId: existing.id };

  const { data: payment, error } = await admin
    .from("payments")
    .insert({
      client_id: ctx.client!.id,
      subscription_id: subscription.id,
      payment_type: "recharge",
      amount_paise: subscription.amount_paise,
      status: "pending",
      receipt: `RCH-${subscription.id.slice(0, 8)}-${Date.now().toString().slice(-6)}`,
      notes: { plan: subscription.plan_name, agent_id: subscription.agent_id },
    })
    .select("id")
    .single();
  if (error || !payment) return { ok: false, error: "Could not create the recharge." };
  revalidatePath("/billing");
  return { ok: true, paymentId: payment.id };
}
