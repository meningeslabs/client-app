/**
 * Sarvam integration boundary.
 *
 * Outbound Sarvam API calls are deliberately NOT implemented: the exact
 * endpoints, auth headers and pause/resume contract must be verified against
 * official documentation before any call is made. This module only normalises
 * inbound call data so the portal can ingest it once the webhook is configured.
 */

export interface NormalisedCall {
  callId: string;
  agentExternalId: string | null;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number | null;
  status: "answered" | "unanswered" | "failed" | "abandoned" | "voicemail";
  outcome: string | null;
  recordingAvailable: boolean;
  metadata: Record<string, unknown>;
}

const statusAliases: Record<string, NormalisedCall["status"]> = {
  answered: "answered",
  completed: "answered",
  success: "answered",
  unanswered: "unanswered",
  no_answer: "unanswered",
  noanswer: "unanswered",
  missed: "unanswered",
  failed: "failed",
  error: "failed",
  abandoned: "abandoned",
  cancelled: "abandoned",
  canceled: "abandoned",
  voicemail: "voicemail",
};

function pick(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

export function normalizeSarvamCall(payload: unknown): NormalisedCall | null {
  if (!payload || typeof payload !== "object") return null;
  const root = payload as Record<string, unknown>;
  const call = (typeof root.data === "object" && root.data !== null ? root.data : root) as Record<string, unknown>;

  const callId = pick(call, ["call_id", "callId", "id", "conversation_id"]);
  const startedAt = pick(call, ["start_time", "startTime", "started_at", "created_at"]);
  if (typeof callId !== "string" || typeof startedAt !== "string") return null;

  const rawStatus = String(pick(call, ["status", "call_status", "disposition"]) ?? "unanswered").toLowerCase();
  const durationRaw = pick(call, ["duration", "duration_seconds", "call_duration"]);
  const duration = Number(durationRaw);

  return {
    callId,
    agentExternalId:
      (pick(call, ["agent_id", "agentId", "assistant_id"]) as string | undefined) ?? null,
    startedAt: new Date(startedAt).toISOString(),
    endedAt: (() => {
      const ended = pick(call, ["end_time", "endTime", "ended_at"]);
      return typeof ended === "string" ? new Date(ended).toISOString() : null;
    })(),
    durationSeconds: Number.isFinite(duration) ? Math.round(duration) : null,
    status: statusAliases[rawStatus] ?? "unanswered",
    outcome: (pick(call, ["outcome", "summary", "disposition"]) as string | undefined) ?? null,
    recordingAvailable: Boolean(pick(call, ["recording_url", "recordingUrl", "recording_available"])),
    metadata: call,
  };
}

/**
 * Verifies the shared secret configured for the Sarvam webhook. The header name
 * must match the provider's dashboard configuration; update this if Sarvam
 * documents a different verification scheme.
 */
export function verifySarvamWebhook(headerValue: string | null) {
  const secret = process.env.SARVAM_WEBHOOK_SECRET;
  if (!secret || !headerValue) return false;
  return headerValue === secret;
}
