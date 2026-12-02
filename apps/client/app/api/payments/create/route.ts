import { NextResponse } from "next/server";
import {
  getClientContext,
  getSupabaseAdmin,
  getCompanyDetails,
  recordAudit,
} from "@meninges/db/server";
import { createRazorpayOrder, isRazorpayConfigured } from "@meninges/db/payments";
import { formatINR } from "@meninges/db";
import type { Contract, Offer, Payment } from "@meninges/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ctx = await getClientContext();
  if (!ctx?.client) {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }
  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      { error: "Payments are not configured yet. Please contact Meninges Labs." },
      { status: 503 },
    );
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Payment service unavailable." }, { status: 503 });
  }

  let paymentId: string;
  try {
    const body = (await request.json()) as { paymentId?: unknown };
    if (typeof body.paymentId !== "string") throw new Error("invalid");
    paymentId = body.paymentId;
  } catch {
    return NextResponse.json({ error: "Invalid payment request." }, { status: 400 });
  }

  const { data: payment } = await admin
    .from("payments")
    .select("*")
    .eq("id", paymentId)
    .eq("client_id", ctx.client.id)
    .maybeSingle<Payment>();

  if (!payment) {
    return NextResponse.json({ error: "Payment not found." }, { status: 404 });
  }
  if (payment.status === "successful") {
    return NextResponse.json({ alreadyPaid: true });
  }
  if (!["pending", "processing", "failed"].includes(payment.status)) {
    return NextResponse.json({ error: "This payment cannot be started." }, { status: 409 });
  }

  let description = "Meninges Labs payment";
  let offer: Offer | null = null;
  let contract: Contract | null = null;

  if (payment.payment_type === "advance" || payment.payment_type === "balance") {
    if (!payment.offer_id) {
      return NextResponse.json({ error: "Payment is not linked to an offer." }, { status: 409 });
    }
    const { data: offerRow } = await admin
      .from("offers")
      .select("*")
      .eq("id", payment.offer_id)
      .eq("client_id", ctx.client.id)
      .maybeSingle<Offer>();
    offer = offerRow;
    if (!offer) return NextResponse.json({ error: "Offer not found." }, { status: 404 });
    if (offer.status !== "accepted") {
      return NextResponse.json({ error: "Accept the offer before paying." }, { status: 409 });
    }
    if (offer.expiry_date && new Date(`${offer.expiry_date}T23:59:59+05:30`).getTime() < Date.now()) {
      return NextResponse.json({ error: "This offer has expired." }, { status: 409 });
    }

    // Server-side contract gate. Never trust the UI state.
    const { data: contractRow } = await admin
      .from("contracts")
      .select("*")
      .eq("offer_id", offer.id)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle<Contract>();
    contract = contractRow;
    if (!contract || contract.status !== "executed") {
      return NextResponse.json(
        { error: "Review and sign the agreement before paying." },
        { status: 409 },
      );
    }

    const expected =
      payment.payment_type === "advance" ? offer.advance_paise : offer.balance_paise;
    if (payment.amount_paise !== expected) {
      return NextResponse.json({ error: "Payment amount is out of date." }, { status: 409 });
    }
    if (payment.payment_type === "balance") {
      const { data: project } = await admin
        .from("projects")
        .select("status")
        .eq("id", payment.project_id ?? "")
        .maybeSingle<{ status: string }>();
      if (!project || !["awaiting_balance", "ready_for_handover"].includes(project.status)) {
        return NextResponse.json({ error: "The balance payment is not due yet." }, { status: 409 });
      }
    }
    description =
      payment.payment_type === "advance"
        ? `Advance — ${offer.title}`
        : `Balance — ${offer.title}`;
  }

  if (payment.payment_type === "recharge") {
    if (!payment.subscription_id) {
      return NextResponse.json({ error: "Recharge is not linked to a subscription." }, { status: 409 });
    }
    const { data: subscription } = await admin
      .from("subscriptions")
      .select("id,client_id,amount_paise,status,plan_name")
      .eq("id", payment.subscription_id)
      .eq("client_id", ctx.client.id)
      .maybeSingle<{ id: string; client_id: string; amount_paise: number; status: string; plan_name: string | null }>();
    if (!subscription || ["cancelled", "paused"].includes(subscription.status)) {
      return NextResponse.json({ error: "This subscription cannot be recharged." }, { status: 409 });
    }
    if (subscription.amount_paise !== payment.amount_paise) {
      return NextResponse.json({ error: "Recharge amount is out of date." }, { status: 409 });
    }
    description = `Subscription recharge — ${subscription.plan_name ?? "monthly plan"}`;
  }

  // Reuse the open order. A superseded order stays payable at Razorpay, so
  // minting a second one is how a capture ends up with no ledger row.
  if (payment.status === "processing" && payment.razorpay_order_id) {
    return NextResponse.json({
      orderId: payment.razorpay_order_id,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      amount: payment.amount_paise,
      currency: "INR",
      paymentId: payment.id,
      description: `${description} A� ${formatINR(payment.amount_paise)}`,
      name: "Meninges Labs",
      email: ctx.email,
    });
  }

  try {
    const order = await createRazorpayOrder({
      amountPaise: payment.amount_paise,
      receipt: payment.receipt ?? payment.id.slice(0, 30),
      notes: {
        payment_id: payment.id,
        client_id: ctx.client.id,
        payment_type: payment.payment_type,
      },
    });

    const previousOrders = Array.isArray(
      (payment.notes as Record<string, unknown> | null)?.order_ids,
    )
      ? ((payment.notes as Record<string, unknown>).order_ids as string[])
      : [];

    await admin
      .from("payments")
      .update({
        razorpay_order_id: order.id,
        status: "processing",
        notes: {
          ...(payment.notes ?? {}),
          // Keep every order id so a late capture can still be reconciled.
          order_ids: [...previousOrders, order.id],
          checkout_opened_at: new Date().toISOString(),
        },
      })
      .eq("id", payment.id)
      .in("status", ["pending", "processing", "failed"]);

    await recordAudit(admin, {
      actorUserId: ctx.userId,
      clientId: ctx.client.id,
      action: "payment.order_created",
      entityType: "payment",
      entityId: payment.id,
      metadata: { order_id: order.id, amount_paise: payment.amount_paise, type: payment.payment_type },
    });

    return NextResponse.json({
      orderId: order.id,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: order.currency,
      paymentId: payment.id,
      description: `${description} · ${formatINR(payment.amount_paise)}`,
      name: "Meninges Labs",
      email: ctx.email,
    });
  } catch (error) {
    console.error("Razorpay order creation failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "Secure checkout could not be started. Please try again." },
      { status: 502 },
    );
  }
}
