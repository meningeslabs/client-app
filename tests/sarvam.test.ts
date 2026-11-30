import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  buildCallSummary,
  maskPhone,
  normalizeSarvamCall,
  normalizeSarvamInteraction,
  summariseCalls,
  verifySarvamWebhook,
} from "../packages/db/src/sarvam";

const NOW = 1_800_000_000;
const SECRET = "whsec_test";

function sign(timestamp: number, body: string) {
  return `sha256=${createHmac("sha256", SECRET).update(`${timestamp}.${body}`).digest("hex")}`;
}

describe("Sarvam webhook signature", () => {
  const body = JSON.stringify({ interaction_id: "20260828/x", app_id: "a" });

  it("accepts a fresh, correctly signed body", () => {
    expect(
      verifySarvamWebhook({ secret: SECRET, timestamp: String(NOW), signature: sign(NOW, body), rawBody: body, nowSeconds: NOW }),
    ).toBe(true);
  });

  it("rejects a tampered body, wrong secret and missing headers", () => {
    expect(
      verifySarvamWebhook({
        secret: SECRET,
        timestamp: String(NOW),
        signature: sign(NOW, body),
        rawBody: body.replace("a", "b"),
        nowSeconds: NOW,
      }),
    ).toBe(false);
    expect(
      verifySarvamWebhook({ secret: "other", timestamp: String(NOW), signature: sign(NOW, body), rawBody: body, nowSeconds: NOW }),
    ).toBe(false);
    expect(verifySarvamWebhook({ secret: SECRET, timestamp: null, signature: null, rawBody: body, nowSeconds: NOW })).toBe(false);
  });

  it("rejects replays older than five minutes", () => {
    const old = NOW - 301;
    expect(
      verifySarvamWebhook({ secret: SECRET, timestamp: String(old), signature: sign(old, body), rawBody: body, nowSeconds: NOW }),
    ).toBe(false);
  });

  it("rejects everything when no secret is configured", () => {
    expect(
      verifySarvamWebhook({ secret: undefined, timestamp: String(NOW), signature: sign(NOW, body), rawBody: body, nowSeconds: NOW }),
    ).toBe(false);
  });
});

describe("Sarvam payload normalisation", () => {
  it("maps the documented inbound webhook payload", () => {
    const call = normalizeSarvamCall({
      app_id: "Conversatio-4889d972-cc49",
      app_version: 3,
      deployment_id: "dep-1",
      interaction_id: "20260828/8448d531",
      user_phone_number: "+917948229484",
      agent_phone_number: "+918044620704",
      duration: 51.58,
      final_agent_variables: { call_outcome: "busy_callback" },
      start_datetime: "2026-08-28T07:16:25Z",
      end_datetime: "2026-08-28T07:17:17Z",
      interaction_transcript: [
        { role: "agent", en_text: "Hello", indic_text: null },
        { role: "user", en_text: "Speaking", indic_text: null },
      ],
      metadata: { ref: "crm-lead-42" },
    });

    expect(call).toMatchObject({
      callId: "20260828/8448d531",
      appId: "Conversatio-4889d972-cc49",
      deploymentId: "dep-1",
      direction: "inbound",
      durationSeconds: 52,
      status: "answered",
      contactMasked: "+91******9484",
    });
    expect(call?.transcript).toHaveLength(2);
    expect(call?.metadata.agentPhoneNumber).toBe("+918044620704");
    expect(JSON.stringify(call)).not.toContain("7948229484");
  });

  it("rejects payloads without an interaction id or start time", () => {
    expect(normalizeSarvamCall({ app_id: "a" })).toBeNull();
    expect(normalizeSarvamCall({ interaction_id: "x" })).toBeNull();
  });

  it("maps an Analytics interaction, including unanswered calls", () => {
    const call = normalizeSarvamInteraction({
      interaction_id: "20261007/9f1c",
      user_contact_masked: "+91******3210",
      duration_in_seconds: 0,
      start_datetime: "2026-10-07T05:12:08",
      end_datetime: null,
      channel_direction: "outbound",
      language_name: "Hindi",
      ended_by: "NO_END_REASON",
      goal_overall_status: "failed",
      agent_variables: { call_outcome: "no_answer" },
      original_transcript: [],
    });

    expect(call).toMatchObject({ status: "unanswered", direction: "outbound", languageName: "Hindi" });
    expect(call?.summary).toContain("no connected time");
    expect(call?.summary).toContain("goal failed");
  });
});

describe("call helpers", () => {
  it("masks phone numbers and refuses short input", () => {
    expect(maskPhone("+919876543210")).toBe("+91******3210");
    expect(maskPhone("123")).toBeNull();
    expect(maskPhone(null)).toBeNull();
  });

  it("summarises calls per agent with integer-safe maths", () => {
    const analytics = summariseCalls([
      { agent_id: "a", duration_seconds: 60, status: "answered", start_time: "2026-11-01T00:00:00Z" },
      { agent_id: "a", duration_seconds: 30, status: "unanswered", start_time: "2026-11-02T00:00:00Z" },
      { agent_id: "b", duration_seconds: 90, status: "answered", start_time: "2026-11-03T00:00:00Z" },
    ]);

    expect(analytics.totalCalls).toBe(3);
    expect(analytics.answerRate).toBeCloseTo(2 / 3);
    expect(analytics.totalMinutes).toBe(3);
    expect(analytics.byAgent).toHaveLength(2);
    expect(analytics.byAgent.find((agent) => agent.agentId === "a")).toMatchObject({
      calls: 2,
      answered: 1,
      averageDurationSeconds: 45,
    });
  });

  it("builds an honest summary without inventing data", () => {
    expect(
      buildCallSummary({ direction: "outbound", durationSeconds: 51, status: "answered", turns: 6 }),
    ).toBe("outbound call · 51s · 6 turns · answered");
    expect(buildCallSummary({ direction: null, durationSeconds: 0, status: "unanswered", turns: null })).toBe(
      "Call · no connected time · unanswered",
    );
  });
});
