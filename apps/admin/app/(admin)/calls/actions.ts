"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { recordAudit } from "@meninges/db/server";
import { requireAdminSession } from "@/lib/session";
import { importSarvamInteractions, syncSarvamDeployments } from "@/lib/sarvam-admin";

function back(message: string, tone: "error" | "ok" = "error"): never {
  redirect(`/calls?${tone}=${encodeURIComponent(message)}`);
}

export async function syncAgents(): Promise<void> {
  const scope = await requireAdminSession();
  const result = await syncSarvamDeployments(scope);
  if ("error" in result) back(result.error);
  revalidatePath("/calls");
  back(
    `Synced ${result.deployments} deployment(s); ${result.matched} mapped${
      result.unmatched.length ? `; ${result.unmatched.length} awaiting mapping (${result.unmatched.map((d) => d.appId).join(", ")})` : ""
    }.`,
    "ok",
  );
}

const importSchema = z.object({
  agentId: z.string().uuid(),
  days: z.coerce.number().int().min(1).max(90),
});

export async function importCalls(formData: FormData): Promise<void> {
  const scope = await requireAdminSession();
  const parsed = importSchema.safeParse({
    agentId: formData.get("agentId"),
    days: formData.get("days") ?? 7,
  });
  if (!parsed.success) back("Choose an agent and a range between 1 and 90 days.");

  const result = await importSarvamInteractions(scope, parsed.data);
  if ("error" in result) back(result.error);
  revalidatePath("/calls");
  back(`Fetched ${result.fetched} interaction(s); ${result.stored} stored.`, "ok");
}

const mapSchema = z.object({
  agentId: z.string().uuid().optional().or(z.literal("")),
  clientId: z.string().uuid(),
  projectId: z.string().uuid().optional().or(z.literal("")),
  agentName: z.string().trim().min(2, "Enter an agent name.").max(120),
  appId: z.string().trim().max(160).optional(),
  deploymentId: z.string().trim().max(160).optional(),
});

/** Creates or updates the agent/client/project mapping used by the webhook. */
export async function mapAgent(formData: FormData): Promise<void> {
  const { db, user } = await requireAdminSession();
  const parsed = mapSchema.safeParse({
    agentId: formData.get("agentId") ?? "",
    clientId: formData.get("clientId"),
    projectId: formData.get("projectId") ?? "",
    agentName: formData.get("agentName"),
    appId: formData.get("appId") ?? "",
    deploymentId: formData.get("deploymentId") ?? "",
  });
  if (!parsed.success) back(parsed.error.issues[0]?.message ?? "Invalid agent mapping.");

  const { data: client } = await db.from("clients").select("id").eq("id", parsed.data.clientId).maybeSingle();
  if (!client) back("Client not found.");

  if (parsed.data.projectId) {
    const { data: project } = await db
      .from("projects")
      .select("id")
      .eq("id", parsed.data.projectId)
      .eq("client_id", parsed.data.clientId)
      .maybeSingle();
    if (!project) back("That project does not belong to the selected client.");
  }

  const row = {
    client_id: parsed.data.clientId,
    project_id: parsed.data.projectId || null,
    agent_name: parsed.data.agentName,
    sarvam_agent_id: parsed.data.appId || null,
    deployment_id: parsed.data.deploymentId || null,
  };

  const { data: agent, error } = parsed.data.agentId
    ? await db.from("agents").update(row).eq("id", parsed.data.agentId).select("id").single<{ id: string }>()
    : await db.from("agents").insert(row).select("id").single<{ id: string }>();
  if (error || !agent) {
    const message = error?.code === "23505" ? "That Sarvam agent id is already mapped to another agent." : "Could not save the agent mapping.";
    back(message);
  }

  await recordAudit(db, {
    actorUserId: user.id,
    clientId: parsed.data.clientId,
    action: parsed.data.agentId ? "admin.sarvam_agent_mapped" : "admin.sarvam_agent_created",
    entityType: "agent",
    entityId: agent.id,
    metadata: { appId: row.sarvam_agent_id, deploymentId: row.deployment_id },
  });
  revalidatePath("/calls");
  back("Agent mapping saved.", "ok");
}
