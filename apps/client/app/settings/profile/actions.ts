"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getClientContext, getSupabaseAdmin, recordAudit } from "@meninges/db/server";

export interface ProfileState {
  error?: string;
  success?: boolean;
  fieldErrors?: Record<string, string>;
}

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(120),
  phone: z
    .string()
    .trim()
    .max(24)
    .optional()
    .refine((value) => !value || /^[+\d][\d\s\-()]{6,}$/.test(value), "Enter a valid phone number."),
  businessName: z.string().trim().min(2, "Enter your business name.").max(160),
  businessType: z.string().trim().max(80).optional(),
});

export async function updateProfile(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const parsed = schema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone") || undefined,
    businessName: formData.get("businessName"),
    businessType: formData.get("businessType") || undefined,
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const ctx = await getClientContext();
  const admin = getSupabaseAdmin();
  if (!ctx?.client || !admin) return { error: "Your session has expired. Sign in again." };

  const { fullName, phone, businessName, businessType } = parsed.data;
  const { error: profileError } = await admin
    .from("profiles")
    .update({ full_name: fullName, phone: phone ?? null })
    .eq("id", ctx.userId);
  const { error: clientError } = await admin
    .from("clients")
    .update({ business_name: businessName, business_type: businessType ?? null })
    .eq("id", ctx.client.id);

  if (profileError || clientError) {
    return { error: "We could not save your changes. Please try again." };
  }

  await recordAudit(admin, {
    actorUserId: ctx.userId,
    clientId: ctx.client.id,
    action: "profile.updated",
    entityType: "client",
    entityId: ctx.client.id,
  });

  revalidatePath("/settings/profile");
  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { success: true };
}
