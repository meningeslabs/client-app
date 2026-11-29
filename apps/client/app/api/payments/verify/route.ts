import { NextResponse } from "next/server";
import { getClientContext, getSupabaseAdmin } from "@meninges/db/server";
import {
  fetchRazorpayPayment,
  settleVerifiedPayment,
  verifyCheckoutSignature,
} from "@meninges/db/payments";
import type { Payment } from "@meninges/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ctx = await getClientContext();
  if (!ctx?.client) {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Payment service unavailable." }, { status: 503 });
  }

  let body: { razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return NextResponse.json({ error: "Missing payment details." }, { status: 400 });
  }

  if (
    !verifyCheckoutSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    })
  ) {
    return NextResponse.json({ error: "Payment signature could not be verified." }, { status: 400 });
  }

  const { data: payment } = await admin
    .from("payments")
    .select("*")
    .eq("razorpay_order_id", razorpay_order_id)
    .eq("client_id", ctx.client.id)
    .maybeSingle<Payment>();
  if (!payment) {
    return NextResponse.json({ error: "Payment not found." }, { status: 404 });
  }

  try {
    const entity = await fetchRazorpayPayment(razorpay_payment_id);
    if (entity.order_id !== razorpay_order_id) {
      return NextResponse.json({ error: "Payment does not match the order." }, { status: 400 });
    }
    if (entity.currency !== "INR") {
      return NextResponse.json({ error: "Unexpected payment currency." }, { status: 400 });
    }
    if (entity.status !== "captured") {
      return NextResponse.json(
        { ok: false, pending: true, error: "Payment is not captured yet." },
        { status: 202 },
      );
    }
    if (entity.amount !== payment.amount_paise) {
      return NextResponse.json({ error: "Payment amount does not match." }, { status: 400 });
    }

    const result = await settleVerifiedPayment(admin, {
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      amountPaise: entity.amount,
      source: "checkout_verify",
      rawMetadata: { method: entity.method ?? null },
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.reason ?? "Verification failed." }, { status: 409 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Payment verification failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "Verification is temporarily unavailable. If money was debited, contact support." },
      { status: 502 },
    );
  }
}
