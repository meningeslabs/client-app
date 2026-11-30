import type { SupabaseClient, User } from "@supabase/supabase-js";
import { recordAudit } from "@meninges/db/server";
import {
  SarvamApiError,
  callLogRow,
  listSarvamDeployments,
  listSarvamInteractions,
  normalizeSarvamInteraction,
  sarvamConfig,
  summariseCalls,
  type CallAnalytics,
  type CallStatus,
} from "@meninges/db/sarvam";

/** Authorization is always resolved by the caller (page action or API route). */
export type SarvamScope = { db: SupabaseClient; user: User };

export type SarvamError = { error: string };

export type AdminAgent = {
  id: string;
  client_id: string;
  project_id: string | null;
  sarvam_agent_id: string | null;
  deployment_id: string | null;
  agent_name: string;
  status: string;
  clients: { business_name: string } | null;
};

export type AdminCall = {
  id: string;
  client_id: string;
  agent_id: string;
  call_id: string;
  start_time: string;
  end_time: string | null;
  duration_seconds: number | null;
  status: CallStatus;
  outcome: string | null;
  direction: string | null;
  language_name: string | null;
  summary: string | null;
  user_contact_masked: string | null;
  recording_available: boolean;
  transcript: Array<{ role: string; text: string }> | null;
  metadata: Record<string, unknown> | null;
};

export function isSarvamConfigured() {
  return sarvamConfig() !== null;
}

/** Agent sync: attaches Sarvam deployments to agents already mapped by id. */
export async function syncSarvamDeployments(
  scope: SarvamScope,
): Promise<SarvamError | { deployments: number; matched: number; unmatched: Array<{ appId: string; name: string | null }> }> {
  if (!sarvamConfig()) {
    return { error: "Sarvam is not configured. Set SARVAM_API_KEY, SARVAM_ORG_ID and SARVAM_WORKSPACE_ID." };
  }

  let deployments;
  try {
    deployments = await listSarvamDeployments();
  } catch (error) {
    return { error: error instanceof SarvamApiError ? error.message : "Could not reach Sarvam." };
  }

  const { data: agents } = await scope.db
    .from("agents")
    .select("id,sarvam_agent_id,deployment_id")
    .returns<Array<{ id: string; sarvam_agent_id: string | null; deployment_id: string | null }>>();

  const byApp = new Map((agents ?? []).filter((a) => a.sarvam_agent_id).map((a) => [a.sarvam_agent_id!, a]));
  const byDeployment = new Map((agents ?? []).filter((a) => a.deployment_id).map((a) => [a.deployment_id!, a]));
  let matched = 0;
  const unmatched: Array<{ appId: string; name: string | null }> = [];

  for (const deployment of deployments) {
    const agent = byApp.get(deployment.app_id) ?? byDeployment.get(deployment.deployment_id);
    if (!agent) {
      unmatched.push({ appId: deployment.app_id, name: deployment.name });
      continue;
    }
    await scope.db
      .from("agents")
      .update({
        deployment_id: deployment.deployment_id,
        status: deployment.status === "paused" ? "paused" : "active",
      })
      .eq("id", agent.id);
    matched += 1;
  }

  await recordAudit(scope.db, {
    actorUserId: scope.user.id,
    clientId: null,
    action: "admin.sarvam_agents_synced",
    entityType: "agent",
    entityId: "sarvam-deployments",
    metadata: { matched, unmatched: unmatched.length },
  });

  return { deployments: deployments.length, matched, unmatched };
}

/** Analytics retrieval: pulls one agent's interactions into call_logs. */
export async function importSarvamInteractions(
  scope: SarvamScope,
  input: { agentId: string; days: number },
): Promise<SarvamError | { fetched: number; stored: number }> {
  if (!sarvamConfig()) return { error: "Sarvam is not configured." };
  const days = Math.min(Math.max(Math.round(input.days), 1), 90);

  const { data: agent } = await scope.db
    .from("agents")
    .select("id,client_id,sarvam_agent_id")
    .eq("id", input.agentId)
    .maybeSingle<{ id: string; client_id: string; sarvam_agent_id: string | null }>();
  if (!agent) return { error: "Agent not found." };
  if (!agent.sarvam_agent_id) return { error: "Map a Sarvam agent id to this agent before importing." };

  const to = new Date();
  const from = new Date(to.getTime() - days * 86_400_000);

  let items;
  try {
    items = await listSarvamInteractions(agent.sarvam_agent_id, from, to);
  } catch (error) {
    return { error: error instanceof SarvamApiError ? error.message : "Could not reach Sarvam." };
  }

  const calls = items
    .map((item) => normalizeSarvamInteraction(item))
    .filter((call): call is NonNullable<typeof call> => call !== null);
  if (calls.length) {
    const { error } = await scope.db
      .from("call_logs")
      .upsert(calls.map((call) => callLogRow(call, { clientId: agent.client_id, agentId: agent.id })), {
        onConflict: "call_id",
      });
    if (error) return { error: `Could not store calls: ${error.message}` };
  }

  await recordAudit(scope.db, {
    actorUserId: scope.user.id,
    clientId: agent.client_id,
    action: "admin.sarvam_calls_imported",
    entityType: "agent",
    entityId: agent.id,
    metadata: { days, fetched: items.length, stored: calls.length },
  });

  return { fetched: items.length, stored: calls.length };
}

/** Analytics from our own table; no provider call, no personal data. */
export async function getCallAnalytics(db: SupabaseClient, days: number): Promise<CallAnalytics> {
  const windowDays = Math.min(Math.max(Math.round(days), 1), 365);
  const from = new Date(Date.now() - windowDays * 86_400_000).toISOString();

  type Row = { agent_id: string; duration_seconds: number | null; status: CallStatus; start_time: string };
  const rows: Row[] = [];
  const pageSize = 1000;
  // shortcut: caps at 20k calls per range; move to an SQL aggregate RPC above that.
  for (let offset = 0; offset < pageSize * 20; offset += pageSize) {
    const { data, error } = await db
      .from("call_logs")
      .select("agent_id,duration_seconds,status,start_time")
      .gte("start_time", from)
      .order("start_time", { ascending: false })
      .range(offset, offset + pageSize - 1)
      .returns<Row[]>();
    if (error || !data) break;
    rows.push(...data);
    if (data.length < pageSize) break;
  }

  return summariseCalls(rows);
}

export async function getAdminAgents(db: SupabaseClient): Promise<AdminAgent[]> {
  const { data } = await db
    .from("agents")
    .select("id,client_id,project_id,sarvam_agent_id,deployment_id,agent_name,status,clients(business_name)")
    .order("created_at", { ascending: false })
    .returns<AdminAgent[]>();
  return data ?? [];
}

export async function getRecentCalls(db: SupabaseClient, limit = 50): Promise<AdminCall[]> {
  const { data } = await db
    .from("call_logs")
    .select(
      "id,client_id,agent_id,call_id,start_time,end_time,duration_seconds,status,outcome,direction,language_name,summary,user_contact_masked,recording_available,transcript,metadata",
    )
    .order("start_time", { ascending: false })
    .limit(limit)
    .returns<AdminCall[]>();
  return data ?? [];
}
