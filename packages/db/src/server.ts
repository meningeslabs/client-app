import { createHash } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { canonicalContractJson } from "./contract";
import type {
  AdminUser,
  Client,
  ClientContext,
  ClientMembership,
  CompanyDetails,
  ContractSnapshot,
  Profile,
} from "./types";

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://app.meningeslabs.com";

export function isSupabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function isServiceRoleConfigured() {
  return Boolean(isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Cookie-aware Supabase client for Server Components, Actions and Route Handlers. */
export async function getSupabaseServer(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) return null;
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component: middleware refreshes the session.
          }
        },
      },
    },
  );
}

/**
 * Service-role client. Only use after an explicit server-side authorization
 * check (requireClientContext / requireAdmin / verified webhook).
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isServiceRoleConfigured()) return null;
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

/**
 * Per-request memoised: layout, page and actions in the same render pass share
 * one Supabase auth round trip instead of one per call site.
 */
export const getSessionUser = cache(async (): Promise<User | null> => {
  const supabase = await getSupabaseServer();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user ?? null;
});

export const getClientContext = cache(async (): Promise<ClientContext | null> => {
  const supabase = await getSupabaseServer();
  if (!supabase) return null;
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return null;

  const [{ data: profile }, { data: memberships }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle<Profile>(),
    supabase
      .from("client_members")
      .select("id,client_id,user_id,role,created_at,clients(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .returns<Array<ClientMembership & { clients: Client | null }>>(),
  ]);

  const membership = memberships?.[0] ?? null;
  return {
    userId: user.id,
    email: user.email ?? profile?.email ?? "",
    profile: profile ?? null,
    client: membership?.clients ?? null,
    membership: membership
      ? {
          id: membership.id,
          client_id: membership.client_id,
          user_id: membership.user_id,
          role: membership.role,
          created_at: membership.created_at,
        }
      : null,
  };
});

export const requireAdmin = cache(async (): Promise<
  { user: User; admin: AdminUser; db: SupabaseClient } | null
> => {
  const user = await getSessionUser();
  const db = getSupabaseAdmin();
  if (!user || !db) return null;
  const { data: admin } = await db
    .from("admin_users")
    .select("id,role,created_at")
    .eq("id", user.id)
    .maybeSingle<AdminUser>();
  if (!admin) return null;
  return { user, admin, db };
});

export function hashContractSnapshot(snapshot: ContractSnapshot) {
  return createHash("sha256").update(canonicalContractJson(snapshot)).digest("hex");
}

export function hashAuditPayload(previousHash: string, payload: Record<string, unknown>) {
  return createHash("sha256")
    .update(previousHash)
    .update("|")
    .update(JSON.stringify(payload))
    .digest("hex");
}

export async function recordAudit(
  db: SupabaseClient,
  input: {
    actorUserId: string | null;
    clientId: string | null;
    action: string;
    entityType: string;
    entityId: string;
    metadata?: Record<string, unknown>;
  },
) {
  await db.from("audit_logs").insert({
    actor_user_id: input.actorUserId,
    client_id: input.clientId,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId,
    metadata: input.metadata ?? {},
  });
}

export async function createNotification(
  db: SupabaseClient,
  input: {
    clientId: string;
    userId?: string | null;
    title: string;
    body?: string;
    type: string;
    relatedEntityType?: string | null;
    relatedEntityId?: string | null;
  },
) {
  await db.from("notifications").insert({
    client_id: input.clientId,
    user_id: input.userId ?? null,
    title: input.title,
    body: input.body ?? null,
    type: input.type,
    related_entity_type: input.relatedEntityType ?? null,
    related_entity_id: input.relatedEntityId ?? null,
  });
}

export function getCompanyDetails(): CompanyDetails {
  return {
    legalName: process.env.COMPANY_LEGAL_NAME ?? "",
    address: process.env.COMPANY_ADDRESS ?? "",
    gstin: process.env.COMPANY_GSTIN ?? "",
    jurisdiction: process.env.COMPANY_JURISDICTION ?? "",
    supportEmail: process.env.COMPANY_SUPPORT_EMAIL ?? "",
    supportPhone: process.env.COMPANY_SUPPORT_PHONE ?? "",
  };
}

/** Contract publishing is blocked until legal identity fields are configured. */
export function missingCompanyDetails() {
  const company = getCompanyDetails();
  const missing: string[] = [];
  if (!company.legalName) missing.push("COMPANY_LEGAL_NAME");
  if (!company.address) missing.push("COMPANY_ADDRESS");
  if (!company.jurisdiction) missing.push("COMPANY_JURISDICTION");
  if (!company.supportEmail) missing.push("COMPANY_SUPPORT_EMAIL");
  return missing;
}

export async function getClientScopedRow<T>(
  table: string,
  id: string,
  clientId: string,
): Promise<T | null> {
  const db = getSupabaseAdmin();
  if (!db) return null;
  const { data } = await db.from(table).select("*").eq("id", id).eq("client_id", clientId).maybeSingle<T>();
  return data ?? null;
}
