import type { SupabaseClient } from "@supabase/supabase-js";
import { createNotification, recordAudit } from "./server";
import type { Payment } from "./types";

const RAZORPAY_API = "https://api.razorpay.com/v1";

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string | null;
  status: string;
}

export interface RazorpayPaymentEntity {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
  captured?: boolean;
}

export function isRazorpayConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_SECRET,
  );
}

function razorpayAuthHeader() {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !secret) throw new Error("Razorpay is not configured");
  return `Basic ${Buffer.from(`${keyId}:${secret}`).toString("base64")}`;
}

export async function createRazorpayOrder(input: {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder> {
  if (!Number.isInteger(input.amountPaise) || input.amountPaise < 100) {
    throw new Error("Invalid order amount");
  }
  const response = await fetch(`${RAZORPAY_API}/orders`, {
    method: "POST",
    headers: {
      Authorization: razorpayAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: input.amountPaise,
      currency: "INR",
      receipt: input.receipt.slice(0, 40),
      notes: input.notes ?? {},
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Razorpay order creation failed (${response.status})`);
  }
  return (await response.json()) as RazorpayOrder;
}

export async function fetchRazorpayPayment(paymentId: string): Promise<RazorpayPaymentEntity> {
  const response = await fetch(`${RAZORPAY_API}/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: razorpayAuthHeader() },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Razorpay payment lookup failed (${response.status})`);
  }
  return (await response.json()) as RazorpayPaymentEntity;
}

export { verifyCheckoutSignature, verifyWebhookSignature } from "./signatures";

/**
 * Resolve a payment by its Razorpay order. A retry can supersede the order id,
 * so the ids we recorded in notes.order_ids are matched too. Without this a
 * capture on the abandoned order is unbookable.
 */
export async function findPaymentByOrder(db: SupabaseClient, orderId: string) {
  const { data } = await db
    .from("payments")
    .select("*")
    .eq("razorpay_order_id", orderId)
    .maybeSingle<Payment>();
  if (data) return data;
  const { data: superseded } = await db
    .from("payments")
    .select("*")
    .contains("notes", { order_ids: [orderId] })
    .maybeSingle<Payment>();
  return superseded ?? null;
}

/**
 * Single settlement path for checkout verification and webhooks. Idempotent:
 * a duplicate call for an already-successful payment is a no-op.
 */
export async function settleVerifiedPayment(
  db: SupabaseClient,
  input: {
    orderId: string;
    paymentId: string;
    amountPaise: number;
    source: "checkout_verify" | "webhook";
    rawMetadata?: Record<string, unknown>;
  },
): Promise<{ ok: boolean; reason?: string; payment?: Payment }> {
  const payment = await findPaymentByOrder(db, input.orderId);
  if (!payment) return { ok: false, reason: "Unknown payment order" };
  if (payment.amount_paise !== input.amountPaise) {
    await db.from("audit_logs").insert({
      actor_user_id: null,
      client_id: payment.client_id,
      action: "payment.amount_mismatch",
      entity_type: "payment",
      entity_id: payment.id,
      metadata: {
        expected_paise: payment.amount_paise,
        received_paise: input.amountPaise,
        source: input.source,
      },
    });
    return { ok: false, reason: "Payment amount does not match the order" };
  }
  if (payment.status === "successful") {
    return { ok: true, payment };
  }
  // A refunded payment must never be re-settled by a replayed capture.
  if (payment.status === "refunded") {
    return { ok: false, reason: "Payment was refunded" };
  }

  const now = new Date().toISOString();
  const { data: claimed } = await db
    .from("payments")
    .update({
      status: "successful",
      razorpay_order_id: input.orderId,
      razorpay_payment_id: input.paymentId,
      paid_at: now,
      notes: { ...(payment.notes ?? {}), settled_via: input.source },
      updated_at: now,
    })
    .eq("id", payment.id)
    .neq("status", "successful")
    .neq("status", "refunded")
    .select("id");

  // Conditional update is the lock: only the winner applies side effects, so
  // a concurrent verify + webhook cannot extend the subscription twice.
  if (!claimed || claimed.length === 0) {
    return { ok: true };
  }

  if (payment.payment_type === "advance" && payment.project_id) {
    await db
      .from("projects")
      .update({ status: "in_progress", updated_at: now })
      .eq("id", payment.project_id)
      .in("status", ["offer_pending", "contract_pending", "awaiting_advance"]);
  }

  if (payment.payment_type === "balance" && payment.project_id) {
    await db
      .from("projects")
      .update({ status: "active", updated_at: now })
      .eq("id", payment.project_id)
      .in("status", ["awaiting_balance", "ready_for_handover"]);
  }

  if (payment.payment_type === "recharge" && payment.subscription_id) {
    const { data: subscription } = await db
      .from("subscriptions")
      .select("id,agent_id,expiry_date,renewal_period_days,status")
      .eq("id", payment.subscription_id)
      .maybeSingle<{
        id: string;
        agent_id: string | null;
        expiry_date: string;
        renewal_period_days: number;
        status: string;
      }>();
    if (subscription) {
      const base = new Date(subscription.expiry_date).getTime();
      const from = Math.max(base, Date.now());
      const next = new Date(from + subscription.renewal_period_days * 86_400_000).toISOString();
      await db
        .from("subscriptions")
        .update({ expiry_date: next, status: "active", updated_at: now })
        .eq("id", subscription.id);
      // A renewal brings back an agent that the lapse job paused.
      if (subscription.agent_id) {
        await db
          .from("agents")
          .update({ status: "active" })
          .eq("id", subscription.agent_id)
          .eq("status", "paused");
      }
    }
  }

  await createNotification(db, {
    clientId: payment.client_id,
    title: "Payment received",
    body: `We have verified your ${payment.payment_type.replaceAll("_", " ")} payment.`,
    type: "payment_received",
    relatedEntityType: "payment",
    relatedEntityId: payment.id,
  });

  await recordAudit(db, {
    actorUserId: null,
    clientId: payment.client_id,
    action: "payment.verified",
    entityType: "payment",
    entityId: payment.id,
    metadata: {
      source: input.source,
      razorpay_payment_id: input.paymentId,
      amount_paise: input.amountPaise,
      ...(input.rawMetadata ?? {}),
    },
  });

  return { ok: true, payment: { ...payment, status: "successful", razorpay_payment_id: input.paymentId } };
}
