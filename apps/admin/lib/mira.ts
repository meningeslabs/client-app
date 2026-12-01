import type { SupabaseClient, User } from "@supabase/supabase-js";
import { z } from "zod";
import type { ContractConfig } from "@meninges/db/contract";
import { computePricing, rupeesToPaise } from "@meninges/db/money";
import { recordAudit } from "@meninges/db/server";

const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";

export class MiraError extends Error {
  constructor(
    message: string,
    readonly status = 502,
  ) {
    super(message);
    this.name = "MiraError";
  }
}

export function miraConfigured() {
  return Boolean(process.env.DEEPSEEK_API_KEY);
}

export type MiraMessage = { role: "user" | "assistant"; content: string };

/** The model may answer or draft exactly one offer; both fields are validated. */
const offerDraft = z.object({
  clientId: z.string().uuid(),
  title: z.string().trim().min(3).max(160),
  projectType: z.enum(["ai_agent", "website", "software", "automation", "digital_service", "other"]),
  description: z.string().trim().max(2000).optional(),
  scope: z.string().trim().max(4000).optional(),
  deliverables: z.array(z.string().trim().min(1)).max(30).default([]),
  features: z.array(z.string().trim().min(1)).max(30).default([]),
  exclusions: z.array(z.string().trim().min(1)).max(30).default([]),
  timeline: z.string().trim().max(200).optional(),
  amountRupees: z.number().int().min(1),
  discountRupees: z.number().int().min(0).default(0),
  taxRatePercent: z.number().min(0).max(100).default(18),
  advancePercent: z.number().int().min(0).max(100).default(50),
  monthlyRupees: z.number().int().min(0).default(0),
  revisionRounds: z.number().int().min(0).max(50).default(2),
  revisionFeeRupees: z.number().int().min(0).default(750),
  expiryDays: z.number().int().min(1).max(180).default(14),
});

const modelReply = z.object({
  reply: z.string().min(1).max(4000),
  offer: offerDraft.nullable().optional(),
});

type ClientOption = { id: string; business_name: string };

function systemPrompt(clients: ClientOption[], pinnedClientId?: string, context?: string) {
  return `You are Mira, the internal assistant for Meninges Labs (an AI/software studio). You work only inside the admin portal. You help the founder turn a rough request into a precise client offer.

The founder is currently on the admin page: ${context || "/dashboard"}. Use this when they say "this tab", "here" or "this page".

Available clients (use the exact id):
${clients.map((client) => `- ${client.business_name}: ${client.id}`).join("\n") || "(none yet)"}
${pinnedClientId ? `\nThe offer must use clientId ${pinnedClientId}.` : ""}

Rules:
- The founder may attach a photo (screenshot, whiteboard, reference design). Read it and fold what it shows into the brief.
- Money is Indian rupees, whole numbers. GST default 18%. Advance default 50%.
- Never invent a client id that is not listed.
- Keep scope concrete, deliverables short and verb-first, features as client-facing capabilities, exclusions as explicit non-goals.
- If the request is missing a price, ask for it in "reply" and leave "offer" null. Never guess a price.
- If the request is clear, return "offer" filled and "reply" as a two-line summary.
- Reply in the user's tone, plain prose, no markdown tables.

Respond with JSON only, exactly:
{"reply": string, "offer": null | {"clientId","title","projectType","description","scope","deliverables":[],"features":[],"exclusions":[],"timeline","amountRupees","discountRupees","taxRatePercent","advancePercent","monthlyRupees","revisionRounds","revisionFeeRupees","expiryDays"}}`;
}

export async function runMira(scope: { db: SupabaseClient; user: User }, input: { messages: MiraMessage[]; clientId?: string; context?: string; image?: string }) {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new MiraError("Mira is not configured. Add DEEPSEEK_API_KEY in the admin environment.", 503);

  const { data: clients } = await scope.db
    .from("clients")
    .select("id,business_name")
    .order("business_name")
    .returns<ClientOption[]>();
  const options = clients ?? [];

  const response = await fetch(DEEPSEEK_URL, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "deepseek-flash",
      temperature: 0.2,
      max_tokens: 1100,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt(options, input.clientId, input.context) },
        ...input.messages.slice(-12).map((message, index, all) => {
          // Only the newest turn can carry an image; older bytes are never replayed.
          if (input.image && index === all.length - 1) {
            return {
              role: message.role,
              content: [
                { type: "text", text: message.content },
                { type: "image_url", image_url: { url: input.image } },
              ],
            };
          }
          return { role: message.role, content: message.content };
        }),
      ],
    }),
    signal: AbortSignal.timeout(45_000),
  });

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 200);
    throw new MiraError(`DeepSeek ${response.status}: ${detail}`, 502);
  }

  const payload = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const raw = payload.choices?.[0]?.message?.content ?? "";

  let parsed: z.infer<typeof modelReply>;
  try {
    parsed = modelReply.parse(JSON.parse(raw));
  } catch {
    throw new MiraError("Mira returned an unusable answer. Try rephrasing the request.", 502);
  }

  if (!parsed.offer) return { reply: parsed.reply, offer: null };

  const offer = parsed.offer;
  if (!options.some((client) => client.id === offer.clientId)) {
    throw new MiraError("Mira picked a client that does not exist. Name the client explicitly.", 422);
  }

  const pricing = computePricing({
    amountPaise: rupeesToPaise(offer.amountRupees),
    discountPaise: rupeesToPaise(offer.discountRupees),
    taxRatePercent: offer.taxRatePercent,
    advancePercent: offer.advancePercent,
  });

  const contractConfig: ContractConfig = {
    scope: offer.scope ?? "",
    deliverables: offer.deliverables,
    features: offer.features,
    exclusions: offer.exclusions,
    revisionRounds: offer.revisionRounds,
    additionalRevisionFeePaise: rupeesToPaise(offer.revisionFeeRupees),
  };

  const expiry = new Date(Date.now() + offer.expiryDays * 86_400_000).toISOString().slice(0, 10);
  const { data: created, error } = await scope.db
    .from("offers")
    .insert({
      client_id: offer.clientId,
      created_by: scope.user.id,
      title: offer.title,
      reference: `ML-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      description: offer.description ?? null,
      scope: offer.scope ?? null,
      deliverables: offer.deliverables,
      features: offer.features,
      exclusions: offer.exclusions,
      timeline: offer.timeline ?? null,
      project_type: offer.projectType,
      amount_paise: pricing.projectAmountPaise,
      discount_paise: rupeesToPaise(offer.discountRupees),
      tax_rate_percent: offer.taxRatePercent,
      tax_paise: pricing.taxPaise,
      total_paise: pricing.totalPaise,
      advance_percent: offer.advancePercent,
      advance_paise: pricing.advancePaise,
      balance_paise: pricing.balancePaise,
      monthly_fee_paise: offer.monthlyRupees > 0 ? rupeesToPaise(offer.monthlyRupees) : null,
      revision_rounds: offer.revisionRounds,
      additional_revision_fee_paise: rupeesToPaise(offer.revisionFeeRupees),
      expiry_date: expiry,
      status: "draft",
      contract_config: contractConfig,
    })
    .select("id,title,reference,total_paise")
    .single<{ id: string; title: string; reference: string; total_paise: number }>();

  if (error || !created) throw new MiraError("Could not save the offer. Nothing was created.", 500);

  await recordAudit(scope.db, {
    actorUserId: scope.user.id,
    clientId: offer.clientId,
    action: "admin.offer_created_by_mira",
    entityType: "offer",
    entityId: created.id,
    metadata: { reference: created.reference, total_paise: created.total_paise },
  });

  return { reply: parsed.reply, offer: created };
}
