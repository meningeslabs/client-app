import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  ReceiptText,
  RefreshCw,
  Wallet,
} from "lucide-react";
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PageHeader,
  StatusBadge,
  buttonStyles,
} from "@meninges/ui";
import { getSupabaseServer } from "@meninges/db/server";
import { formatINR } from "@meninges/db";
import type { Contract, Offer, Payment, Subscription } from "@meninges/db";
import { isRazorpayConfigured } from "@meninges/db/payments";
import { requireWorkspace } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { PayButton, RechargeButton } from "@/components/payment-actions";

export const metadata: Metadata = { title: "Billing" };
export const dynamic = "force-dynamic";

type PaymentWithProject = Payment & { projects: { title: string } | null };
type SubscriptionWithAgent = Subscription & { agents: { agent_name: string } | null };

export default async function BillingPage() {
  const workspace = await requireWorkspace();
  const supabase = await getSupabaseServer();
  if (!supabase) throw new Error("Database unavailable");
  const clientId = workspace.client.id;

  const [paymentsResult, subscriptionsResult, contractsResult, offersResult] = await Promise.all([
    supabase
      .from("payments")
      .select("*, projects(title)")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false })
      .returns<PaymentWithProject[]>(),
    supabase
      .from("subscriptions")
      .select("*, agents(agent_name)")
      .eq("client_id", clientId)
      .order("expiry_date", { ascending: true })
      .returns<SubscriptionWithAgent[]>(),
    supabase.from("contracts").select("*").eq("client_id", clientId).returns<Contract[]>(),
    supabase.from("offers").select("*").eq("client_id", clientId).returns<Offer[]>(),
  ]);

  if (paymentsResult.error || subscriptionsResult.error) throw new Error("Unable to load billing");

  const payments = paymentsResult.data ?? [];
  const subscriptions = subscriptionsResult.data ?? [];
  const executedOffers = new Set(
    (contractsResult.data ?? []).filter((contract) => contract.status === "executed").map((contract) => contract.offer_id),
  );
  const acceptedOffers = new Set(
    (offersResult.data ?? []).filter((offer) => offer.status === "accepted").map((offer) => offer.id),
  );

  const pending = payments.filter((payment) => ["pending", "processing", "failed"].includes(payment.status));
  const history = payments.filter((payment) => !["pending", "processing"].includes(payment.status));
  const paidTotal = payments
    .filter((payment) => payment.status === "successful")
    .reduce((sum, payment) => sum + payment.amount_paise, 0);
  const dueTotal = pending.reduce((sum, payment) => sum + payment.amount_paise, 0);
  const configReady = isRazorpayConfigured();

  function gateReason(payment: PaymentWithProject) {
    if (payment.payment_type === "advance" || payment.payment_type === "balance") {
      if (!payment.offer_id || !acceptedOffers.has(payment.offer_id)) return "Accept the offer in your workspace first.";
      if (!executedOffers.has(payment.offer_id)) return "Sign the project agreement to unlock this payment.";
    }
    if (!configReady) return "Payments will open once Razorpay is configured.";
    return undefined;
  }

  return (
    <div className="animate-fade-up">
      <PageHeader title="Billing." description="Payments, receipts and service renewals — with every payment verified server-side." />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Total paid", value: formatINR(paidTotal), icon: CheckCircle2 },
          { label: "Due now", value: formatINR(dueTotal), icon: CreditCard, accent: dueTotal > 0 },
          { label: "Pending items", value: String(pending.length), icon: ReceiptText },
          { label: "Subscriptions", value: String(subscriptions.length), icon: RefreshCw },
        ].map(({ label, value, icon: Icon, accent }) => (
          <Card key={label} className={accent ? "border-primary/25" : undefined}>
            <CardBody className="p-4 sm:p-5">
              <div className="flex items-start justify-between">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
                <Icon className={accent ? "size-4 text-primary" : "size-4 text-muted-foreground/60"} aria-hidden />
              </div>
              <p className="mt-2 font-display text-[22px] leading-tight tracking-tight sm:text-[26px]">{value}</p>
            </CardBody>
          </Card>
        ))}
      </section>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <section aria-labelledby="pending-heading">
            <h2 id="pending-heading" className="mb-3 font-sans text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              Pending payments
            </h2>
            {pending.length === 0 ? (
              <EmptyState
                compact
                icon={<Wallet className="size-5" aria-hidden />}
                title="Nothing due right now"
                description="Advances, balances and renewals appear here when they are due."
              />
            ) : (
              <div className="space-y-3">
                {pending.map((payment) => {
                  const reason = gateReason(payment);
                  return (
                    <Card key={payment.id}>
                      <CardBody className="p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-[13px] font-semibold capitalize">{payment.payment_type.replaceAll("_", " ")} payment</p>
                              <StatusBadge status={payment.status} />
                            </div>
                            <p className="mt-1 text-[11.5px] text-muted-foreground">
                              {payment.projects?.title ?? "Workspace"} · Created {formatDate(payment.created_at)}
                            </p>
                            {payment.receipt ? (
                              <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{payment.receipt}</p>
                            ) : null}
                          </div>
                          <p className="font-display text-[24px] leading-none">{formatINR(payment.amount_paise)}</p>
                        </div>
                        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                          <PayButton
                            paymentId={payment.id}
                            label={
                              payment.payment_type === "advance"
                                ? "Pay advance"
                                : payment.payment_type === "balance"
                                  ? "Pay balance"
                                  : "Complete payment"
                            }
                            disabledReason={reason}
                            className="w-full sm:w-auto"
                          />
                          <Link href={`/billing/${payment.id}`} className={buttonStyles({ variant: "ghost", size: "sm" })}>
                            Details
                          </Link>
                        </div>
                      </CardBody>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          <section aria-labelledby="history-heading">
            <h2 id="history-heading" className="mb-3 font-sans text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              Payment history
            </h2>
            {history.length === 0 ? (
              <EmptyState compact icon={<ReceiptText className="size-5" aria-hidden />} title="No payment history yet" description="Verified payments and receipts will appear here." />
            ) : (
              <Card>
                <ul className="divide-y divide-border">
                  {history.map((payment) => (
                    <li key={payment.id}>
                      <Link href={`/billing/${payment.id}`} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-muted sm:px-5">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-success-soft text-success">
                          <CheckCircle2 className="size-4" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-medium capitalize">
                            {payment.payment_type.replaceAll("_", " ")} · {payment.projects?.title ?? "Workspace"}
                          </p>
                          <p className="text-[10.5px] text-muted-foreground">
                            {payment.paid_at ? `Paid ${formatDate(payment.paid_at)}` : formatDate(payment.created_at)}
                            {payment.receipt ? ` · ${payment.receipt}` : ""}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-[12px]">{formatINR(payment.amount_paise)}</p>
                          <StatusBadge status={payment.status} className="mt-0.5 px-1.5 py-0 text-[9px]" />
                        </div>
                        <ArrowUpRight className="hidden size-3.5 text-muted-foreground sm:block" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </section>
        </div>

        <div className="space-y-5">
          <section aria-labelledby="subscriptions-heading">
            <h2 id="subscriptions-heading" className="mb-3 font-sans text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              Service subscriptions
            </h2>
            {subscriptions.length === 0 ? (
              <EmptyState compact icon={<RefreshCw className="size-5" aria-hidden />} title="No active subscriptions" description="Recurring services such as AI agents appear here with their renewal dates." />
            ) : (
              <div className="space-y-3">
                {subscriptions.map((subscription) => (
                  <Card key={subscription.id}>
                    <CardBody className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[13px] font-semibold">{subscription.agents?.agent_name ?? subscription.plan_name ?? "Service"}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">{subscription.plan_name ?? "Monthly plan"}</p>
                        </div>
                        <StatusBadge status={subscription.status} />
                      </div>
                      <dl className="mt-3 space-y-1.5 border-t border-border pt-3 text-[11.5px]">
                        <div className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">Amount</dt>
                          <dd className="font-mono">{formatINR(subscription.amount_paise)}/mo</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">Valid until</dt>
                          <dd>{formatDate(subscription.expiry_date)}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">Renewal period</dt>
                          <dd>{subscription.renewal_period_days} days</dd>
                        </div>
                      </dl>
                      <div className="mt-3">
                        <RechargeButton subscriptionId={subscription.id} />
                      </div>
                    </CardBody>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <Card>
            <CardHeader title="How payments work" />
            <CardBody className="space-y-2.5 pt-4 text-[11.5px] leading-relaxed text-muted-foreground">
              <p>Payments are created and verified on our server with Razorpay. A browser redirect never marks a payment successful.</p>
              <p>Your agreement must be executed before the advance payment is unlocked. Balance payments open at handover.</p>
              <p>If money is debited but the status is not updated, contact support with the payment reference.</p>
              <Link href="/settings/support" className="inline-flex items-center gap-1 pt-1 text-[11.5px] font-medium text-primary hover:underline">
                Contact support <ArrowRight className="size-3" aria-hidden />
              </Link>
            </CardBody>
          </Card>

          {!configReady ? (
            <Alert tone="warning" title="Payments not configured">
              Razorpay credentials are required before checkout can open.
            </Alert>
          ) : null}
        </div>
      </div>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-[10.5px] text-muted-foreground">
        <Badge tone="neutral">Secure</Badge>
        All payment statuses are based on verified server-side records.
      </p>
    </div>
  );
}
