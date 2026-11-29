import { NextResponse, type NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { getSupabaseAdmin } from "@meninges/db/server";
import { settleVerifiedPayment, verifyWebhookSignature } from "@meninges/db/payments";
import type { Payment } from "@meninges/db";

export const runtime = "nodejs";

interface RazorpayWebhookBody {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
        method?: string;
      };
    };
  };
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: "Unavailable" }, { status: 503 });

  let body: RazorpayWebhookBody;
  try {
    body = JSON.parse(rawBody) as RazorpayWebhookBody;
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const eventId =
    request.headers.get("x-razorpay-event-id") ??
    createHash("sha256").update(rawBody).digest("hex");
  const eventType = body.event ?? "unknown";

  const { error: insertError } = await admin.from("webhook_events").insert({
    provider: "razorpay",
    event_id: eventId,
    event_type: eventType,
    processing_status: "processing",
    payload: body as unknown as Record<string, unknown>,
  });

  if (insertError) {
    if (insertError.code === "23505") {
      return NextResponse.json({ ok: true, duplicate: true });
    }
    return NextResponse.json({ error: "Could not record event" }, { status: 500 });
  }

  const finish = async (status: "processed" | "failed" | "skipped", error?: string) => {
    await admin
      .from("webhook_events")
      .update({ processing_status: status, processed_at: new Date().toISOString(), error: error ?? null })
      .eq("provider", "razorpay")
      .eq("event_id", eventId);
  };

  try {
    const entity = body.payload?.payment?.entity;
    if (!entity?.id || !entity.order_id || typeof entity.amount !== "number") {
      await finish("skipped", "No payment entity in event");
      return NextResponse.json({ ok: true });
    }

    const { data: payment } = await admin
      .from("payments")
      .select("*")
      .eq("razorpay_order_id", entity.order_id)
      .maybeSingle<Payment>();

    if (!payment) {
      await finish("skipped", "No matching local payment");
      return NextResponse.json({ ok: true });
    }

    if (eventType === "payment.captured" || eventType === "order.paid") {
      if (entity.status !== "captured") {
        await finish("skipped", `Payment status ${entity.status}`);
        return NextResponse.json({ ok: true });
      }
      const result = await settleVerifiedPayment(admin, {
        orderId: entity.order_id,
        paymentId: entity.id,
        amountPaise: entity.amount,
        source: "webhook",
        rawMetadata: { event: eventType, method: entity.method ?? null },
      });
      if (!result.ok) {
        await finish("failed", result.reason);
        return NextResponse.json({ ok: false }, { status: 409 });
      }
    } else if (eventType === "payment.failed") {
      await admin
        .from("payments")
        .update({ status: "failed", notes: { ...(payment.notes ?? {}), failure: "razorpay_webhook" } })
        .eq("id", payment.id)
        .neq("status", "successful");
    } else if (eventType === "payment.refunded" || eventType === "refund.processed") {
      await admin.from("payments").update({ status: "refunded" }).eq("id", payment.id);
    } else {
      await finish("skipped", `Unhandled event ${eventType}`);
      return NextResponse.json({ ok: true });
    }

    await finish("processed");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Razorpay webhook processing failed", error instanceof Error ? error.message : "unknown");
    await finish("failed", "Processing error");
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
