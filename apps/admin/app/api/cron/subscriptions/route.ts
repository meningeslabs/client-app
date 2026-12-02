import { NextResponse } from "next/server";
import { createNotification, getSupabaseAdmin, recordAudit } from "@meninges/db/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Daily: subscriptions past expiry_date are closed and their agent is paused, so a
// lapsed month cannot keep answering calls. Vercel sends the CRON_SECRET as a bearer token.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 503 });
  }
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getSupabaseAdmin();
  if (!db) {
    return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const { data: lapsed, error } = await db
    .from("subscriptions")
    .select("id,client_id,agent_id,plan_name,expiry_date")
    .lte("expiry_date", today)
    .in("status", ["active", "renewal_due", "grace_period"])
    .limit(200);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let expired = 0;
  for (const subscription of lapsed ?? []) {
    const { error: updateError } = await db
      .from("subscriptions")
      .update({ status: "expired", updated_at: new Date().toISOString() })
      .eq("id", subscription.id)
      .in("status", ["active", "renewal_due", "grace_period"]);
    if (updateError) continue;

    if (subscription.agent_id) {
      await db
        .from("agents")
        .update({ status: "paused" })
        .eq("id", subscription.agent_id)
        .eq("status", "active");
    }

    await createNotification(db, {
      clientId: subscription.client_id,
      title: "Subscription ended",
      body: `${subscription.plan_name} ended on ${subscription.expiry_date}. Renew to bring your voice agent back online.`,
      type: "subscription_expired",
      relatedEntityType: "subscription",
      relatedEntityId: subscription.id,
    });

    await recordAudit(db, {
      actorUserId: null,
      clientId: subscription.client_id,
      action: "subscription.expired",
      entityType: "subscription",
      entityId: subscription.id,
      metadata: {
        plan_name: subscription.plan_name,
        expiry_date: subscription.expiry_date,
        agent_paused: Boolean(subscription.agent_id),
      },
    });
    expired += 1;
  }

  return NextResponse.json({ ok: true, expired });
}
