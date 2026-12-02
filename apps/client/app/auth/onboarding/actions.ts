"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createNotification,
  getSupabaseAdmin,
  getSupabaseServer,
  recordAudit,
} from "@meninges/db/server";
import { safeNextPath } from "@/lib/safe-next";

export interface OnboardingState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(120),
  businessName: z.string().trim().min(2, "Enter your business name.").max(160),
  businessType: z.string().trim().max(80).optional(),
  phone: z
    .string()
    .trim()
    .max(24)
    .optional()
    .refine((value) => !value || /^[+\d][\d\s\-()]{6,}$/.test(value), "Enter a valid phone number."),
  next: z.string().optional(),
  offerId: z.string().uuid().optional(),
});

export async function completeOnboarding(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const parsed = schema.safeParse({
    fullName: formData.get("fullName"),
    businessName: formData.get("businessName"),
    businessType: formData.get("businessType") || undefined,
    phone: formData.get("phone") || undefined,
    next: formData.get("next") || undefined,
    offerId: formData.get("offerId") || undefined,
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const supabase = await getSupabaseServer();
  const { data: userData } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
  const user = userData.user;
  if (!user || !user.email) redirect("/auth/login");

  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      error:
        "The workspace database is not configured yet. Add the Supabase service role key on the server.",
    };
  }

  const email = user.email.toLowerCase();
  const { fullName, businessName, businessType, phone, offerId } = parsed.data;

  const { error: profileError } = await admin.from("profiles").upsert(
    {
      id: user.id,
      full_name: fullName,
      email,
      phone: phone ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (profileError) return { error: "We could not save your profile. Please try again." };

  const { data: existingMembership } = await admin
    .from("client_members")
    .select("client_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  let clientId = existingMembership?.client_id as string | undefined;
  let createdClientId: string | undefined;

  if (!clientId) {
    const { data: invitation } = await admin
      .from("invitations")
      .select("id,client_id,expires_at")
      .ilike("email", email)
      .is("accepted_at", null)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (invitation && new Date(invitation.expires_at).getTime() > Date.now()) {
      clientId = invitation.client_id;
      await admin
        .from("invitations")
        .update({ accepted_at: new Date().toISOString() })
        .eq("id", invitation.id);
    } else {
      const { data: client, error: clientError } = await admin
        .from("clients")
        .insert({
          business_name: businessName,
          business_type: businessType ?? null,
          created_by: user.id,
        })
        .select("id")
        .single();
      if (clientError || !client) {
        return { error: "We could not create your workspace. Please try again." };
      }
      clientId = client.id;
      createdClientId = client.id;
    }

    const { error: memberError } = await admin.from("client_members").insert({
      client_id: clientId,
      user_id: user.id,
      role: "owner",
    });
    if (memberError) {
      // client_members_one_owner_idx makes a double submit fail here instead
      // of creating a second workspace nobody can see.
      if (memberError.code === "23505") {
        const { data: raced } = await admin
          .from("client_members")
          .select("client_id")
          .eq("user_id", user.id)
          .limit(1)
          .maybeSingle();
        if (!raced?.client_id) {
          return { error: "We could not link your workspace. Please try again." };
        }
        if (createdClientId) {
          await admin.from("clients").delete().eq("id", createdClientId).eq("created_by", user.id);
        }
        clientId = raced.client_id;
      } else {
        return { error: "We could not link your workspace. Please try again." };
      }
    }
  }

  if (!clientId) return { error: "We could not create your workspace. Please try again." };

  // Attach any offers addressed to this email but not yet claimed.
  await admin
    .from("offers")
    .update({ client_id: clientId })
    .ilike("invited_email", email)
    .is("client_id", null);

  await recordAudit(admin, {
    actorUserId: user.id,
    clientId,
    action: "workspace.onboarded",
    entityType: "client",
    entityId: clientId,
    metadata: { business_name: businessName },
  });

  await createNotification(admin, {
    clientId,
    userId: user.id,
    title: "Welcome to Meninges Labs",
    body: "Your workspace is ready. Offers, projects and billing will appear here.",
    type: "workspace_ready",
  });

  revalidatePath("/", "layout");

  let target = safeNextPath(parsed.data.next);
  if (offerId) {
    const { data: offer } = await admin
      .from("offers")
      .select("id,client_id")
      .eq("id", offerId)
      .maybeSingle();
    if (offer?.client_id === clientId) target = `/offers/${offerId}`;
  }
  if (target === "/dashboard" && existingMembership) target = "/dashboard";

  redirect(target);
}
