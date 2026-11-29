"use server";

import { revalidatePath } from "next/cache";
import { getClientContext, getSupabaseAdmin } from "@meninges/db/server";

export async function markNotificationRead(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const ctx = await getClientContext();
  if (!ctx?.client) return;
  const admin = getSupabaseAdmin();
  if (!admin) return;
  await admin
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("client_id", ctx.client.id)
    .is("read_at", null);
  revalidatePath("/notifications");
  revalidatePath("/dashboard");
}

export async function markAllNotificationsRead(): Promise<void> {
  const ctx = await getClientContext();
  if (!ctx?.client) return;
  const admin = getSupabaseAdmin();
  if (!admin) return;
  await admin
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("client_id", ctx.client.id)
    .is("read_at", null);
  revalidatePath("/notifications");
  revalidatePath("/dashboard");
}
