import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAdmin } from "@meninges/db/server";
import { normalizeSarvamCall, verifySarvamWebhook } from "@meninges/db/sarvam";

export const runtime = "nodejs";

/**
 * Sarvam call webhook. Provider-specific payload fields are normalised in
 * @meninges/db/sarvam. Do not add outbound Sarvam calls until endpoints are
 * verified against official documentation.
 */
export async function POST(request: NextRequest) {
  const sharedSecret =
    request.headers.get("x-sarvam-signature") ??
    request.headers.get("x-webhook-secret") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    null;

  if (!verifySarvamWebhook(sharedSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: "Unavailable" }, { status: 503 });

  const rawBody = await request.text();
  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const call = normalizeSarvamCall(payload);
  if (!call) return NextResponse.json({ error: "Unrecognised call payload" }, { status: 422 });

  const eventId =
    request.headers.get("x-webhook-id") ??
    createHash("sha256").update(rawBody).digest("hex");

  const { error: insertError } = await admin.from("webhook_events").insert({
    provider: "sarvam",
    event_id: eventId,
    event_type: "call",
    processing_status: "processing",
    payload: payload as Record<string, unknown>,
  });
  if (insertError) {
    if (insertError.code === "23505") return NextResponse.json({ ok: true, duplicate: true });
    return NextResponse.json({ error: "Could not record event" }, { status: 500 });
  }

  try {
    if (!call.agentExternalId) {
      await admin.from("webhook_events").update({ processing_status: "skipped", error: "No agent id", processed_at: new Date().toISOString() }).eq("provider", "sarvam").eq("event_id", eventId);
      return NextResponse.json({ ok: true });
    }
    const { data: agent } = await admin
      .from("agents")
      .select("id,client_id")
      .eq("sarvam_agent_id", call.agentExternalId)
      .maybeSingle<{ id: string; client_id: string }>();
    if (!agent) {
      await admin.from("webhook_events").update({ processing_status: "skipped", error: "Unmapped agent", processed_at: new Date().toISOString() }).eq("provider", "sarvam").eq("event_id", eventId);
      return NextResponse.json({ ok: true });
    }

    await admin.from("call_logs").upsert(
      {
        client_id: agent.client_id,
        agent_id: agent.id,
        call_id: call.callId,
        start_time: call.startedAt,
        end_time: call.endedAt,
        duration_seconds: call.durationSeconds,
        status: call.status,
        outcome: call.outcome,
        recording_available: call.recordingAvailable,
        metadata: call.metadata,
      },
      { onConflict: "call_id", ignoreDuplicates: true },
    );

    await admin
      .from("webhook_events")
      .update({ processing_status: "processed", processed_at: new Date().toISOString() })
      .eq("provider", "sarvam")
      .eq("event_id", eventId);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Sarvam webhook failed", error instanceof Error ? error.message : "unknown");
    await admin
      .from("webhook_events")
      .update({ processing_status: "failed", error: "Processing error", processed_at: new Date().toISOString() })
      .eq("provider", "sarvam")
      .eq("event_id", eventId);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
