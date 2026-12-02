"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createNotification, getSupabaseAdmin, recordAudit } from "@meninges/db/server";
import { requireAdminSession } from "@/lib/session";

const clientSchema = z.object({
  businessName: z.string().trim().min(2, "Enter the business name.").max(160),
  businessType: z.string().trim().max(80).optional(),
});

export async function createClient(formData: FormData): Promise<void> {
  const { db: admin, user } = await requireAdminSession();
  const parsed = clientSchema.safeParse({
    businessName: formData.get("businessName"),
    businessType: formData.get("businessType") || undefined,
  });
  if (!parsed.success) {
    redirect(`/clients?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Invalid client.")}`);
  }

  // Double-click guard: a repeated submit within two minutes reuses the row.
  const { data: duplicate } = await admin
    .from("clients")
    .select("id")
    .eq("created_by", user.id)
    .ilike("business_name", parsed.data.businessName)
    .gte("created_at", new Date(Date.now() - 120_000).toISOString())
    .limit(1)
    .maybeSingle<{ id: string }>();
  if (duplicate) redirect("/clients?created=1");
  const { data: client, error } = await admin
    .from("clients")
    .insert({
      business_name: parsed.data.businessName,
      business_type: parsed.data.businessType ?? null,
      created_by: user.id,
    })
    .select("id")
    .single();
  if (error || !client) {
    redirect(`/clients?error=${encodeURIComponent("Could not create the client.")}`);
  }
  await recordAudit(admin, {
    actorUserId: user.id,
    clientId: client.id,
    action: "admin.client_created",
    entityType: "client",
    entityId: client.id,
  });
  revalidatePath("/clients");
  redirect("/clients?created=1");
}

export async function inviteClientMember(formData: FormData): Promise<void> {
  const { db: admin, user } = await requireAdminSession();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const clientId = String(formData.get("clientId") ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !clientId) {
    redirect(`/clients?error=${encodeURIComponent("Enter a valid invitation email.")}`);
  }

  const { data: client } = await admin
    .from("clients")
    .select("id,business_name")
    .eq("id", clientId)
    .maybeSingle<{ id: string; business_name: string }>();
  if (!client) redirect(`/clients?error=${encodeURIComponent("Client not found.")}`);

  const { data: existing } = await admin
    .from("invitations")
    .select("id")
    .eq("client_id", clientId)
    .ilike("email", email)
    .is("accepted_at", null)
    .limit(1)
    .maybeSingle();

  if (!existing) {
    const { error } = await admin.from("invitations").insert({
      client_id: clientId,
      email,
      role: "owner",
      created_by: user.id,
    });
    if (error) redirect(`/clients?error=${encodeURIComponent("Could not create the invitation.")}`);
    await recordAudit(admin, {
      actorUserId: user.id,
      clientId,
      action: "admin.client_invited",
      entityType: "invitation",
      entityId: clientId,
      metadata: { email },
    });
  }

  revalidatePath("/clients");
  redirect(`/clients?invited=${encodeURIComponent(email)}`);
}

export async function adminNotifyClient(formData: FormData): Promise<void> {
  const { db: admin, user } = await requireAdminSession();
  const clientId = String(formData.get("clientId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!clientId || title.length < 2) return;
  await createNotification(admin, {
    clientId,
    title: title.slice(0, 120),
    body: body.slice(0, 500) || undefined,
    type: "admin_message",
  });
  await recordAudit(admin, {
    actorUserId: user.id,
    clientId,
    action: "admin.notification_sent",
    entityType: "notification",
    entityId: clientId,
  });
  revalidatePath("/clients");
  redirect("/clients?notified=1");
}

export async function deleteClient(formData: FormData): Promise<void> {
  const { db: admin, user } = await requireAdminSession();
  const parsed = z.string().uuid().safeParse(formData.get("clientId"));
  if (!parsed.success) {
    redirect("/clients?error=Invalid%20client.");
  }
  const clientId = parsed.data;

  // Offers and contracts use ON DELETE RESTRICT, but payments, projects,
  // agents and call_logs CASCADE. Deleting a client would silently erase
  // financial and audit history, so any commercial record blocks deletion.
  const [offers, contracts, payments, projects, calls] = await Promise.all([
    admin.from("offers").select("id", { count: "exact", head: true }).eq("client_id", clientId),
    admin.from("contracts").select("id", { count: "exact", head: true }).eq("client_id", clientId),
    admin.from("payments").select("id", { count: "exact", head: true }).eq("client_id", clientId),
    admin.from("projects").select("id", { count: "exact", head: true }).eq("client_id", clientId),
    admin.from("call_logs").select("id", { count: "exact", head: true }).eq("client_id", clientId),
  ]);
  const records =
    (offers.count ?? 0) +
    (contracts.count ?? 0) +
    (payments.count ?? 0) +
    (projects.count ?? 0) +
    (calls.count ?? 0);
  if (records > 0) {
    redirect(
      `/clients?error=${encodeURIComponent("This client has offers, contracts, payments, projects or call records. Deletion is blocked so financial history is never erased.")}`,
    );
  }

  // Clear non-financial dependants first so no cascade rule can block a
  // delete that the guard above already approved.
  await admin.from("notifications").delete().eq("client_id", clientId);
  await admin.from("invitations").delete().eq("client_id", clientId);

  const { data: removed, error } = await admin
    .from("clients")
    .delete()
    .eq("id", clientId)
    .select("business_name")
    .maybeSingle<{ business_name: string }>();
  if (error) {
    redirect(`/clients?error=${encodeURIComponent(`Could not remove this client: ${error.message}`)}`);
  }
  if (!removed) {
    redirect(`/clients?error=${encodeURIComponent("That client no longer exists.")}`);
  }

  // client_id is deliberately omitted: the row is gone, so the FK would fail.
  await recordAudit(admin, {
    actorUserId: user.id,
    clientId: null,
    action: "admin.client_deleted",
    entityType: "client",
    entityId: clientId,
    metadata: { business_name: removed?.business_name ?? null },
  });

  revalidatePath("/clients");
  revalidatePath("/dashboard");
  redirect("/clients?deleted=1");
}
