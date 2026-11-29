"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getClientContext, getSupabaseAdmin } from "@meninges/db/server";

const KEYS = ["project_updates", "offers", "payments", "service_renewals"] as const;

export async function updateNotificationPreferences(formData: FormData): Promise<void> {
  const ctx = await getClientContext();
  const admin = getSupabaseAdmin();
  if (!ctx || !admin) return;

  const preferences = Object.fromEntries(
    KEYS.map((key) => [key, formData.get(key) === "on"]),
  );

  await admin
    .from("profiles")
    .update({ notification_preferences: preferences })
    .eq("id", ctx.userId);
  revalidatePath("/settings/notifications");
  redirect("/settings/notifications?saved=1");
}
