import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock3, CreditCard, XCircle } from "lucide-react";
import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  PageHeader,
  StatusBadge,
  buttonStyles,
} from "@meninges/ui";
import { getSupabaseServer } from "@meninges/db/server";
import { formatINR } from "@meninges/db";
import type { Contract, Offer, Payment, Project } from "@meninges/db";
import { isRazorpayConfigured } from "@meninges/db/payments";
import { requireWorkspace } from "@/lib/session";
import { formatDate, formatDateTime } from "@/lib/format";
import { PayButton } from "@/components/payment-actions";

export const metadata: Metadata = { title: "Payment" };
export const dynamic = "force-dynamic";

export default async function BillingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workspace = await requireWorkspace();
  const supabase = await getSupabaseServer();
  if (!supabase) throw new Error("Database unavailable");

  const { data: payment } = await supabase
    .from("payments")
    .select("*")
    .eq("id", id)
    .eq("client_id", workspace.client.id)
    .maybeSingle<Payment>();
  if (!payment) notFound();

  const [projectResult, offerResult, contractResult] = await Promise.all([
    payment.project_id
      ? supabase.from("projects").select("*").eq("id", payment.project_id).maybeSingle<Project>()
      : Promise.resolve({ data: null }),
    payment.offer_id
      ? supabase.from("offers").select("*").eq("id", payment.offer_id).maybeSingle<Offer>()
      : Promise.resolve({ data: null }),
    payment.offer_id
      ? supabase
          .from("contracts")
          .select("*")
          .eq("offer_id", payment.offer_id)
          .order("version", { ascending: false })
          .limit(1)
          .maybeSingle<Contract>()
      : Promise.resolve({ data: null }),
  ]);

  const project = projectResult.data;
  const offer = offerResult.data;
  const contract = contractResult.data;
  const configReady = isRazorpayConfigured();
  const isPayable = ["pending", "processing", "failed"].includes(payment.status);
  const contractReady = contract?.status === "executed" || payment.payment_type === "recharge";

  const steps = [
    { label: "Created", at: payment.created_at, done: true },
    { label: "Checkout opened", at: payment.razorpay_order_id ? payment.created_at : null, done: Boolean(payment.razorpay_order_id) },
    { label: "Verified", at: payment.paid_at, done: payment.status === "successful" },
  ];

  return (
    <div className="animate-fade-up">
      <PageHeader
        back={
          <Link href="/billing" className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="size-3.5" aria-hidden />
            Billing
          </Link>
        }
        title={`${payment.payment_type.replaceAll("_", " ")} payment`.replace(/^./, (letter) => letter.toUpperCase())}
        description={project?.title ?? offer?.title ?? "Workspace payment"}
        actions={<StatusBadge status={payment.status} />}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card>
            <CardBody>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Amount</p>
                  <p className="mt-1 font-display text-[36px] leading-none tracking-tight">{formatINR(payment.amount_paise)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-muted-foreground">Reference</p>
                  <p className="mt-1 font-mono text-[11px]">{payment.receipt ?? payment.id}</p>
                </div>
              </div>

              <ol className="mt-6 grid gap-3 border-t border-border pt-5 sm:grid-cols-3">
                {steps.map((step) => (
                  <li key={step.label} className="flex items-start gap-2.5">
                    <span className={step.done ? "mt-0.5 flex size-5 items-center justify-center rounded-full bg-success-soft text-success" : "mt-0.5 flex size-5 items-center justify-center rounded-full bg-muted text-muted-foreground"}>
                      {step.done ? <CheckCircle2 className="size-3" aria-hidden /> : <Clock3 className="size-3" aria-hidden />}
                    </span>
                    <div>
                      <p className={`text-[11.5px] font-medium ${step.done ? "text-foreground" : "text-muted-foreground"}`}>{step.label}</p>
                      <p className="text-[10px] text-muted-foreground">{step.at ? formatDateTime(step.at) : "—"}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Payment details" />
            <CardBody className="space-y-2.5 pt-4 text-[12px]">
              {[
                ["Type", payment.payment_type.replaceAll("_", " ")],
                ["Status", payment.status],
                ["Currency", payment.currency],
                ["Created", formatDateTime(payment.created_at)],
                ["Paid", formatDateTime(payment.paid_at)],
                ["Razorpay order", payment.razorpay_order_id ?? "Not created"],
                ["Razorpay payment", payment.razorpay_payment_id ?? "Not available"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4 border-b border-border pb-2.5 last:border-0 last:pb-0">
                  <span className="text-muted-foreground">{label}</span>
                  <span className={`max-w-[65%] break-all text-right font-mono text-[11px] ${label === "Status" ? "capitalize" : ""}`}>{value}</span>
                </div>
              ))}
            </CardBody>
          </Card>

          {payment.status === "failed" ? (
            <Alert tone="error" title="Payment did not complete">
              No verified payment was recorded. You can try again, or contact support if money was debited.
            </Alert>
          ) : null}
          {payment.status === "refunded" ? (
            <Alert tone="info" title="Payment refunded">
              This payment has been recorded as refunded. Refund timelines depend on your bank.
            </Alert>
          ) : null}
          {payment.status === "successful" ? (
            <Alert tone="success" title="Verified payment">
              Verified by our server{payment.paid_at ? ` on ${formatDateTime(payment.paid_at)}` : ""}. This record is the authoritative payment status.
            </Alert>
          ) : null}
        </div>

        <aside className="space-y-4">
          {isPayable ? (
            <Card>
              <CardHeader title="Complete this payment" />
              <CardBody className="pt-4">
                {!contractReady ? (
                  <Alert tone="warning" className="mb-3">
                    Sign the project agreement before paying. The server enforces this gate.
                  </Alert>
                ) : null}
                <PayButton
                  paymentId={payment.id}
                  label={`Pay ${formatINR(payment.amount_paise)}`}
                  disabledReason={
                    !configReady
                      ? "Razorpay credentials are not configured yet."
                      : !contractReady
                        ? "Review and sign the agreement to continue."
                        : undefined
                  }
                />
              </CardBody>
            </Card>
          ) : null}

          {project ? (
            <Card>
              <CardBody className="space-y-2 text-[12px]">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Project</p>
                <Link href={`/projects/${project.id}`} className="block font-medium text-foreground hover:text-primary">
                  {project.title}
                </Link>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Status</span>
                  <StatusBadge status={project.status} />
                </div>
              </CardBody>
            </Card>
          ) : null}

          {offer ? (
            <Card>
              <CardBody className="space-y-2 text-[12px]">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Offer</p>
                <Link href={`/offers/${offer.id}`} className="block font-medium text-foreground hover:text-primary">
                  {offer.title}
                </Link>
                <p className="font-mono text-[10.5px] text-muted-foreground">{offer.reference}</p>
                <p className="text-[11px] text-muted-foreground">Agreement: {contract?.status.replaceAll("_", " ") ?? "not issued"}</p>
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardBody className="space-y-2 text-[11.5px] leading-relaxed text-muted-foreground">
              <p className="flex items-start gap-2">
                <CreditCard className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
                Payments are processed by Razorpay and verified server-side.
              </p>
              <p className="flex items-start gap-2">
                <XCircle className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                Closing the checkout window does not create a payment.
              </p>
              <Link href="/settings/support" className={buttonStyles({ variant: "outline", size: "sm", className: "mt-1 w-full" })}>
                Payment support
              </Link>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
