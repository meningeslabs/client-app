/**
 * Sarvam Voice Agents integration (server only).
 *
 * Endpoints verified against https://docs.sarvam.ai/voice-agents/api on 2026-11-29:
 * - Deployments: https://apps.sarvam.ai/api/app-authoring/v1/orgs/{org}/workspaces/{ws}/deployments
 * - Analytics:   https://apps.sarvam.ai/api/analytics/v1/{org}/{ws}/{app_id}/interactions
 * Auth is the `X-API-Key` header. Never import this module into client components.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const SARVAM_ORIGIN = "https://apps.sarvam.ai";

export interface SarvamConfig {
  apiKey: string;
  orgId: string;
  workspaceId: string;
}

export function sarvamConfig(): SarvamConfig | null {
  const apiKey = process.env.SARVAM_API_KEY;
  const orgId = process.env.SARVAM_ORG_ID;
  const workspaceId = process.env.SARVAM_WORKSPACE_ID;
  if (!apiKey || !orgId || !workspaceId) return null;
  return { apiKey, orgId, workspaceId };
}

export class SarvamApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "SarvamApiError";
  }
}

async function sarvamGet(config: SarvamConfig, path: string, query?: URLSearchParams) {
  const url = new URL(`${SARVAM_ORIGIN}${path}`);
  if (query) url.search = query.toString();
  const response = await fetch(url, {
    headers: { "X-API-Key": config.apiKey, accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const body = await response.text();
  if (!response.ok) {
    // 429 carries Retry-After; surface it instead of hammering the provider.
    const retryAfter = response.headers.get("retry-after");
    throw new SarvamApiError(
      `Sarvam ${response.status}${retryAfter ? ` (retry after ${retryAfter}s)` : ""}: ${body.slice(0, 200)}`,
      response.status,
    );
  }
  return JSON.parse(body) as unknown;
}

/* -------------------------------------------------------------------------- */
/* Provider response shapes (only the fields this app uses)                    */
/* -------------------------------------------------------------------------- */

export interface SarvamDeployment {
  deployment_id: string;
  app_id: string;
  app_version: number;
  phone_numbers: string[];
  channel_direction: "inbound" | "outbound" | "inbound_outbound";
  name: string | null;
  status: "active" | "paused" | null;
  updated_at: string;
}

export interface SarvamInteraction {
  interaction_id: string;
  user_contact_masked: string | null;
  duration_in_seconds: number | null;
  start_datetime: string | null;
  end_datetime: string | null;
  language_name: string | null;
  channel_direction: "inbound" | "outbound" | null;
  deployment_id: string | null;
  is_debug_call: 0 | 1 | null;
  failure_reason: string | null;
  ended_by: string | null;
  audio_url: string | null;
  goal_overall_status: string | null;
  agent_variables: Record<string, unknown> | null;
  original_transcript: Array<{ role: "agent" | "user"; text: string }> | null;
  translate_transcript: Array<{ role: "agent" | "user"; text: string }> | null;
}

export interface SarvamInteractionPage {
  items: SarvamInteraction[];
  total: number;
  limit: number;
  offset: number;
  next_page_uri: string;
}

export async function listSarvamDeployments(limit = 100): Promise<SarvamDeployment[]> {
  const config = sarvamConfig();
  if (!config) throw new SarvamApiError("Sarvam is not configured.", 503);
  const query = new URLSearchParams({ limit: String(Math.min(limit, 100)), offset: "0" });
  const page = (await sarvamGet(
    config,
    `/api/app-authoring/v1/orgs/${encodeURIComponent(config.orgId)}/workspaces/${encodeURIComponent(config.workspaceId)}/deployments`,
    query,
  )) as { items?: SarvamDeployment[] };
  return page.items ?? [];
}

export async function listSarvamInteractions(
  appId: string,
  from: Date,
  to: Date,
  limit = 100,
): Promise<SarvamInteraction[]> {
  const config = sarvamConfig();
  if (!config) throw new SarvamApiError("Sarvam is not configured.", 503);
  const query = new URLSearchParams({
    start_datetime: from.toISOString(),
    end_datetime: to.toISOString(),
    limit: String(Math.min(limit, 1000)),
    offset: "0",
    sort_by: "start_datetime",
    sort_order: "desc",
    include_transcript: "true",
  });
  const page = (await sarvamGet(
    config,
    `/api/analytics/v1/${encodeURIComponent(config.orgId)}/${encodeURIComponent(config.workspaceId)}/${encodeURIComponent(appId)}/interactions`,
    query,
  )) as SarvamInteractionPage;
  return page.items ?? [];
}

/* -------------------------------------------------------------------------- */
/* Normalisation                                                               */
/* -------------------------------------------------------------------------- */

export type CallStatus = "answered" | "unanswered" | "failed" | "abandoned" | "voicemail";
export type TranscriptTurn = { role: "agent" | "user"; text: string };

export interface NormalisedCall {
  /** Sarvam `interaction_id`; unique per conversation. */
  callId: string;
  appId: string | null;
  deploymentId: string | null;
  direction: "inbound" | "outbound" | null;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number;
  status: CallStatus;
  languageName: string | null;
  transcript: TranscriptTurn[] | null;
  contactMasked: string | null;
  summary: string;
  metadata: Record<string, unknown>;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function num(value: unknown): number | null {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function isoOrNull(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

/** Sarvam sends `interaction_transcript` (webhook) or `original_transcript` (Analytics). */
function transcriptFrom(value: unknown): TranscriptTurn[] | null {
  if (!Array.isArray(value)) return null;
  const turns = value.flatMap((turn): TranscriptTurn[] => {
    const record = asRecord(turn);
    const role = record.role === "agent" || record.role === "assistant" ? "agent" : record.role === "user" ? "user" : null;
    const text = str(record.text) ?? str(record.en_text) ?? str(record.indic_text);
    return role && text ? [{ role, text }] : [];
  });
  return turns.length ? turns : null;
}

/** Deterministic digest. No LLM: it only restates fields Sarvam actually returned. */
export function buildCallSummary(input: {
  direction: "inbound" | "outbound" | null;
  durationSeconds: number;
  status: CallStatus;
  turns: number | null;
  endedBy?: string | null;
  goalStatus?: string | null;
  failureReason?: string | null;
  outcome?: string | null;
}): string {
  const parts = [input.direction ? `${input.direction} call` : "Call"];
  parts.push(input.durationSeconds > 0 ? `${input.durationSeconds}s` : "no connected time");
  if (input.turns !== null) parts.push(`${input.turns} turns`);
  if (input.status === "answered") parts.push("answered");
  else parts.push(input.status.replaceAll("_", " "));
  if (input.goalStatus && input.goalStatus !== "no_criteria") parts.push(`goal ${input.goalStatus}`);
  if (input.failureReason && input.failureReason !== "NO_FAILURE_REASON") parts.push(input.failureReason);
  if (input.endedBy && input.endedBy !== "NO_END_REASON") parts.push(`ended by ${input.endedBy.toLowerCase().replaceAll("_", " ")}`);
  if (input.outcome) parts.push(`outcome ${input.outcome}`);
  return parts.join(" · ");
}

function deriveStatus(durationSeconds: number, endedBy: string | null): CallStatus {
  if (endedBy === "VOICEMAIL") return "voicemail";
  // The webhook only fires for finished inbound calls and carries no failure flag.
  return durationSeconds > 0 ? "answered" : "unanswered";
}

/**
 * Normalises the documented inbound-call webhook payload
 * (`app_id`, `deployment_id`, `interaction_id`, `interaction_transcript`, ...).
 */
export function normalizeSarvamCall(payload: unknown): NormalisedCall | null {
  const root = asRecord(payload);
  const callId = str(root.interaction_id);
  const startedAt = isoOrNull(root.start_datetime);
  if (!callId || !startedAt) return null;

  const durationSeconds = Math.max(0, Math.round(num(root.duration) ?? 0));
  const transcript = transcriptFrom(root.interaction_transcript);
  const variables = {
    ...asRecord(root.final_agent_variables),
    ...asRecord(root.output_agent_variables),
  };
  const outcome = str(variables.call_outcome);
  const status = deriveStatus(durationSeconds, null);

  return {
    callId,
    appId: str(root.app_id),
    deploymentId: str(root.deployment_id),
    direction: "inbound",
    startedAt,
    endedAt: isoOrNull(root.end_datetime),
    durationSeconds,
    status,
    languageName: null,
    transcript,
    contactMasked: maskPhone(str(root.user_phone_number)),
    summary: buildCallSummary({
      direction: "inbound",
      durationSeconds,
      status,
      turns: transcript?.length ?? null,
      outcome,
    }),
    metadata: {
      appVersion: num(root.app_version),
      agentPhoneNumber: str(root.agent_phone_number),
      agentVariables: variables,
      webhookMetadata: asRecord(root.metadata),
    },
  };
}

/** Normalises one item from the Analytics API `interactions` list. */
export function normalizeSarvamInteraction(item: unknown): NormalisedCall | null {
  const root = asRecord(item) as Partial<SarvamInteraction>;
  const callId = str(root.interaction_id);
  const startedAt = isoOrNull(root.start_datetime);
  if (!callId || !startedAt) return null;

  const durationSeconds = Math.max(0, Math.round(num(root.duration_in_seconds) ?? 0));
  const transcript = transcriptFrom(root.original_transcript) ?? transcriptFrom(root.translate_transcript);
  const endedBy = str(root.ended_by);
  const status = deriveStatus(durationSeconds, endedBy);
  const variables = asRecord(root.agent_variables);
  const outcome = str(variables.call_outcome);

  return {
    callId,
    appId: null,
    deploymentId: str(root.deployment_id),
    direction: root.channel_direction === "outbound" ? "outbound" : root.channel_direction === "inbound" ? "inbound" : null,
    startedAt,
    endedAt: isoOrNull(root.end_datetime),
    durationSeconds,
    status,
    languageName: str(root.language_name),
    transcript,
    contactMasked: str(root.user_contact_masked),
    summary: buildCallSummary({
      direction: root.channel_direction ?? null,
      durationSeconds,
      status,
      turns: transcript?.length ?? null,
      endedBy,
      goalStatus: str(root.goal_overall_status),
      failureReason: str(root.failure_reason),
      outcome,
    }),
    metadata: {
      agentVariables: variables,
      goalStatus: str(root.goal_overall_status),
      failureReason: str(root.failure_reason),
      recordedAudio: Boolean(root.audio_url),
      contactHash: contactHash(str(root.user_contact_masked)),
      debugCall: root.is_debug_call === 1,
    },
  };
}

/** `+917948229484` -> `+91******9484`; never persist the full number. */
export function maskPhone(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.length < 6) return null;
  return `${phone.startsWith("+") ? "+" : ""}${digits.slice(0, 2)}******${digits.slice(-4)}`;
}

/** Salted hash for de-duplication/tracing without storing personal data. */
export function contactHash(value: string | null): string | null {
  if (!value) return null;
  return createHash("sha256").update(value).digest("hex");
}

export interface CallLogRow {
  client_id: string;
  agent_id: string;
  call_id: string;
  start_time: string;
  end_time: string | null;
  duration_seconds: number;
  status: CallStatus;
  outcome: string | null;
  recording_available: boolean;
  direction: NormalisedCall["direction"];
  language_name: string | null;
  transcript: TranscriptTurn[] | null;
  summary: string;
  user_contact_masked: string | null;
  metadata: Record<string, unknown>;
}

export function callLogRow(call: NormalisedCall, scope: { clientId: string; agentId: string }): CallLogRow {
  return {
    client_id: scope.clientId,
    agent_id: scope.agentId,
    call_id: call.callId,
    start_time: call.startedAt,
    end_time: call.endedAt,
    duration_seconds: call.durationSeconds,
    status: call.status,
    outcome: (call.metadata.agentVariables as Record<string, unknown> | undefined)?.call_outcome
      ? String((call.metadata.agentVariables as Record<string, unknown>).call_outcome)
      : null,
    recording_available: Boolean(call.metadata.recordedAudio),
    direction: call.direction,
    language_name: call.languageName,
    transcript: call.transcript,
    summary: call.summary,
    user_contact_masked: call.contactMasked,
    metadata: call.metadata,
  };
}

/* -------------------------------------------------------------------------- */
/* Analytics                                                                   */
/* -------------------------------------------------------------------------- */

export interface CallAnalyticsRow {
  agent_id: string;
  duration_seconds: number | null;
  status: CallStatus;
  start_time: string;
}

export interface CallAnalytics {
  totalCalls: number;
  answeredCalls: number;
  answerRate: number;
  totalMinutes: number;
  averageDurationSeconds: number;
  byAgent: Array<{
    agentId: string;
    calls: number;
    answered: number;
    answerRate: number;
    averageDurationSeconds: number;
  }>;
}

export function summariseCalls(rows: CallAnalyticsRow[]): CallAnalytics {
  const totalCalls = rows.length;
  const answeredCalls = rows.filter((row) => row.status === "answered").length;
  const totalSeconds = rows.reduce((sum, row) => sum + (row.duration_seconds ?? 0), 0);
  const byAgent = new Map<string, { calls: number; answered: number; seconds: number }>();

  for (const row of rows) {
    const bucket = byAgent.get(row.agent_id) ?? { calls: 0, answered: 0, seconds: 0 };
    bucket.calls += 1;
    if (row.status === "answered") bucket.answered += 1;
    bucket.seconds += row.duration_seconds ?? 0;
    byAgent.set(row.agent_id, bucket);
  }

  return {
    totalCalls,
    answeredCalls,
    answerRate: totalCalls ? answeredCalls / totalCalls : 0,
    totalMinutes: Math.round(totalSeconds / 60),
    averageDurationSeconds: totalCalls ? Math.round(totalSeconds / totalCalls) : 0,
    byAgent: [...byAgent.entries()].map(([agentId, bucket]) => ({
      agentId,
      calls: bucket.calls,
      answered: bucket.answered,
      answerRate: bucket.calls ? bucket.answered / bucket.calls : 0,
      averageDurationSeconds: bucket.calls ? Math.round(bucket.seconds / bucket.calls) : 0,
    })),
  };
}

/* -------------------------------------------------------------------------- */
/* Webhook verification                                                        */
/* -------------------------------------------------------------------------- */

/** Five minutes of clock skew, per Sarvam's replay guidance. */
const WEBHOOK_TOLERANCE_SECONDS = 300;

/**
 * Verifies `Sarvam-Signature: sha256=<hex>` = HMAC-SHA256(`${timestamp}.${rawBody}`).
 * `rawBody` must be the unparsed request body.
 */
export function verifySarvamWebhook(input: {
  secret: string | undefined;
  timestamp: string | null;
  signature: string | null;
  rawBody: string;
  nowSeconds?: number;
}): boolean {
  const { secret, timestamp, signature, rawBody } = input;
  if (!secret || !timestamp || !signature) return false;
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds)) return false;
  const now = input.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - seconds) > WEBHOOK_TOLERANCE_SECONDS) return false;

  const expected = `sha256=${createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex")}`;
  const received = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (received.length !== wanted.length) return false;
  return timingSafeEqual(received, wanted);
}
