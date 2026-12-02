import { callLogRow, normalizeSarvamCall, verifySarvamWebhook } from "./sarvam";
import { getSupabaseAdmin } from "./server";

/** Sarvam deliveries are short-lived; keep the raw body out of logs. */
const MAX_BODY_BYTES = 512 * 1024;

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

/**
 * Sarvam inbound-call webhook. Shared by both apps so either deployment URL can
 * be configured in Sarvam without duplicating verification or ingestion logic.
 */
export async function handleSarvamWebhook(request: Request): Promise<Response> {
  const secret = process.env.SARVAM_WEBHOOK_SECRET;
  if (!secret) return json({ error: "Sarvam webhook is not configured." }, 503);

  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) return json({ error: "Payload too large." }, 413);

  const signature = request.headers.get("sarvam-signature");
  const timestamp = request.headers.get("sarvam-timestamp");
  if (!verifySarvamWebhook({ secret, timestamp, signature, rawBody })) {
    return json({ error: "Invalid signature." }, 401);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }

  const call = normalizeSarvamCall(payload);
  if (!call) return json({ error: "Unrecognised call payload." }, 422);

  const admin = getSupabaseAdmin();
  if (!admin) return json({ error: "Database is not configured." }, 503);

  // The interaction id is the idempotency key: Sarvam retries reuse it.
  // Reclaim a claim left behind by a crash between insert and completion,
  // otherwise the event stays "processing" and every retry is swallowed.
  const staleBefore = new Date(Date.now() - 10 * 60_000).toISOString();
  await admin
    .from("webhook_events")
    .delete()
    .eq("provider", "sarvam")
    .eq("event_id", call.callId)
    .eq("processing_status", "processing")
    .lt("created_at", staleBefore);

  // Everywhere else phone numbers are masked; never persist the raw one.
  const storedPayload = { ...(payload as Record<string, unknown>) };
  delete storedPayload.user_phone_number;

  const { error: claimError } = await admin.from("webhook_events").insert({
    provider: "sarvam",
    event_id: call.callId,
    event_type: "call.completed",
    processing_status: "processing",
    payload: storedPayload,
  });
  if (claimError) {
    if (claimError.code === "23505") return json({ ok: true, duplicate: true });
    return json({ error: "Could not record the event." }, 500);
  }

  const db = admin;
  const eventId = call.callId;

  async function skip(reason: string) {
    await db
      .from("webhook_events")
      .update({ processing_status: "skipped", error: reason, processed_at: new Date().toISOString() })
      .eq("provider", "sarvam")
      .eq("event_id", eventId);
    return json({ ok: true, skipped: reason });
  }

  if (!call.appId && !call.deploymentId) return skip("No agent or deployment id");

  interface AgentScope {
    id: string;
    client_id: string;
  }
  let agent: AgentScope | null = null;
  if (call.appId) {
    const { data } = await admin
      .from("agents")
      .select("id,client_id")
      .eq("sarvam_agent_id", call.appId)
      .maybeSingle<AgentScope>();
    agent = data;
  }
  if (!agent && call.deploymentId) {
    const { data } = await admin
      .from("agents")
      .select("id,client_id")
      .eq("deployment_id", call.deploymentId)
      .maybeSingle<AgentScope>();
    agent = data;
  }
  if (!agent) return skip("Unmapped agent");

  const { error: upsertError } = await admin
    .from("call_logs")
    .upsert(callLogRow(call, { clientId: agent.client_id, agentId: agent.id }), { onConflict: "call_id" });

  if (upsertError) {
    await admin
      .from("webhook_events")
      .update({ processing_status: "failed", error: upsertError.message, processed_at: new Date().toISOString() })
      .eq("provider", "sarvam")
      .eq("event_id", call.callId);
    return json({ error: "Could not store the call." }, 500);
  }

  await admin
    .from("webhook_events")
    .update({ processing_status: "processed", processed_at: new Date().toISOString() })
    .eq("provider", "sarvam")
    .eq("event_id", call.callId);

  return json({ ok: true });
}
