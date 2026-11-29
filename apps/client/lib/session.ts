import { redirect } from "next/navigation";
import { getClientContext } from "@meninges/db/server";
import type { Client, Profile } from "@meninges/db";

export interface Workspace {
  userId: string;
  email: string;
  profile: Profile;
  client: Client;
  role: string;
}

/** Server-side guard for authenticated client pages. */
export async function requireWorkspace(): Promise<Workspace> {
  const ctx = await getClientContext();
  if (!ctx) redirect("/auth/login");
  if (!ctx.client || !ctx.profile?.full_name) redirect("/auth/onboarding");
  return {
    userId: ctx.userId,
    email: ctx.email,
    profile: ctx.profile,
    client: ctx.client,
    role: ctx.membership?.role ?? "member",
  };
}

export async function optionalWorkspace() {
  const ctx = await getClientContext();
  if (!ctx?.client || !ctx.profile?.full_name) return null;
  return {
    userId: ctx.userId,
    email: ctx.email,
    profile: ctx.profile,
    client: ctx.client,
    role: ctx.membership?.role ?? "member",
  } satisfies Workspace;
}
