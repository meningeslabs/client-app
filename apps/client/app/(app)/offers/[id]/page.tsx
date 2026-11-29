import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock3,
  FileText,
  Layers,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  PageHeader,
  Separator,
  StatusBadge,
  projectTypeMeta,
} from "@meninges/ui";
import { getSupabaseServer, getCompanyDetails, missingCompanyDetails } from "@meninges/db/server";
import { formatINR, resolveContractConfig, daysUntil } from "@meninges/db";
import type { Contract, ContractSignature, Offer, OfferItem, Payment, Project } from "@meninges/db";
import { isRazorpayConfigured } from "@meninges/db/payments";
import { requireWorkspace } from "@/lib/session";
import { formatDate, formatDateTime } from "@/lib/format";
import { ContractJourney } from "./contract-journey";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await getSupabaseServer();
  if (!supabase) return { title: "Offer" };
  const { data } = await supabase.from("offers").select("title").eq("id", id).maybeSingle();
  return { title: data?.title ?? "Offer" };
}

export default async function OfferDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workspace = await requireWorkspace();
  const supabase = await getSupabaseServer();
  if (!supabase) throw new Error("Database unavailable");

  const { data: offer } = await supabase
    .from("offers")
    .select("*")
    .eq("id", id)
    .eq("client_id", workspace.client.id)
    .maybeSingle<Offer>();
  if (!offer) notFound();

  const [itemsResult, contractResult, paymentResult, projectResult] = await Promise.all([
    supabase.from("offer_items").select("*").eq("offer_id", offer.id).order("sort_order").returns<OfferItem[]>(),
    supabase
      .from("contracts")
      .select("*")
      .eq("offer_id", offer.id)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle<Contract>(),
    supabase
      .from("payments")
      .select("*")
      .eq("offer_id", offer.id)
      .eq("payment_type", "advance")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle<Payment>(),
    supabase.from("projects").select("*").eq("offer_id", offer.id).maybeSingle<Project>(),
  ]);

  const items = itemsResult.data ?? [];
  const contract = contractResult.data ?? null;
  const payment = paymentResult.data ?? null;
  const project = projectResult.data ?? null;

  let signatures: ContractSignature[] = [];
  if (contract) {
    const { data } = await supabase
      .from("contract_signatures")
      .select("*")
      .eq("contract_id", contract.id)
      .returns<ContractSignature[]>();
    signatures = data ?? [];
  }

  const config = resolveContractConfig(offer.contract_config);
  const meta = projectTypeMeta[offer.project_type] ?? projectTypeMeta.other!!;
  const company = getCompanyDetails();
  const missing = missingCompanyDetails();
  const clientSignature = signatures.find((signature) => signature.signer_role === "client");
  const expiryIn = daysUntil(offer.expiry_date);
  const expiresSoon = expiryIn !== null && expiryIn >= 0 && expiryIn <= 5;
  const providerSignatoryName =
    process.env.COMPANY_SIGNATORY_NAME ?? "Authorised Representative";

  return (
    <div className="animate-fade-up">
      <PageHeader
        back={
          <Link href="/offers" className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="size-3.5" aria-hidden />
            All offers
          </Link>
        }
        eyebrow="Project proposal"
        title={offer.title}
        description={`Prepared for ${workspace.client.business_name} by Meninges Labs.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={offer.status} />
            {expiresSoon ? <Badge tone="warning">{expiryIn} days left</Badge> : null}
          </div>
        }
      />

      {missing.length > 0 ? (
        <Alert tone="warning" title="Contract publishing needs company details" className="mb-5">
          Set {missing.join(", ")} before the agreement can be issued.
        </Alert>
      ) : null}

      {expiryIn !== null && expiryIn < 0 && offer.status !== "accepted" ? (
        <Alert tone="error" title="This offer has expired" className="mb-5">
          Contact your project team for a revised proposal.
        </Alert>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Project overview" action={<Badge tone="neutral">{meta.label}</Badge>} />
            <CardBody className="space-y-3 pt-4">
              <p className="text-[13.5px] leading-relaxed text-foreground">
                {offer.description ?? "The project is described in the scope below."}
              </p>
              <Separator />
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[12px] sm:grid-cols-4">
                <div>
                  <dt className="text-muted-foreground">Reference</dt>
                  <dd className="mt-0.5 font-mono text-[11px] font-medium">{offer.reference}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Issued</dt>
                  <dd className="mt-0.5 font-medium">{formatDate(offer.created_at)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Valid until</dt>
                  <dd className="mt-0.5 font-medium">{formatDate(offer.expiry_date, "No expiry")}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Project</dt>
                  <dd className="mt-0.5 truncate font-medium">{project ? "Created" : "After acceptance"}</dd>
                </div>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="What you get" description="Scope, deliverables and exclusions for this engagement." />
            <CardBody className="space-y-5 pt-4">
              {offer.scope ? (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Scope of work</p>
                  <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-foreground">{offer.scope}</p>
                </div>
              ) : null}

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    <Check className="size-3.5 text-success" aria-hidden /> Deliverables
                  </p>
                  {offer.deliverables?.length ? (
                    <ul className="mt-2 space-y-1.5">
                      {offer.deliverables.map((item) => (
                        <li key={item} className="flex gap-2 text-[12.5px] leading-relaxed text-muted-foreground">
                          <span className="mt-[7px] size-1 shrink-0 rounded-full bg-primary" aria-hidden />
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-[12px] text-muted-foreground">Listed in the agreement.</p>
                  )}
                </div>
                <div>
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    <Layers className="size-3.5 text-secondary" aria-hidden /> Included features
                  </p>
                  {offer.features?.length ? (
                    <ul className="mt-2 space-y-1.5">
                      {offer.features.map((item) => (
                        <li key={item} className="flex gap-2 text-[12.5px] leading-relaxed text-muted-foreground">
                          <span className="mt-[7px] size-1 shrink-0 rounded-full bg-secondary" aria-hidden />
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-[12px] text-muted-foreground">Defined in the agreement.</p>
                  )}
                </div>
              </div>

              {offer.exclusions?.length ? (
                <div className="rounded-[10px] border border-border bg-surface-muted px-3.5 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Not included</p>
                  <ul className="mt-1.5 space-y-1">
                    {offer.exclusions.map((item) => (
                      <li key={item} className="text-[12px] leading-relaxed text-muted-foreground">• {item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Pricing" description="All amounts in Indian Rupees. Tax is shown separately." />
            <CardBody className="pt-4">
              <dl className="divide-y divide-border text-[12.5px]">
                <div className="flex items-center justify-between py-2">
                  <dt className="text-muted-foreground">Project amount</dt>
                  <dd className="font-mono">{formatINR(offer.amount_paise)}</dd>
                </div>
                {offer.discount_paise > 0 ? (
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-muted-foreground">Discount</dt>
                    <dd className="font-mono text-success">− {formatINR(offer.discount_paise)}</dd>
                  </div>
                ) : null}
                <div className="flex items-center justify-between py-2">
                  <dt className="text-muted-foreground">Taxable amount</dt>
                  <dd className="font-mono">{formatINR(offer.amount_paise - offer.discount_paise)}</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-muted-foreground">GST ({offer.tax_rate_percent}%)</dt>
                  <dd className="font-mono">{formatINR(offer.tax_paise)}</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="font-medium text-foreground">Total</dt>
                  <dd className="font-mono text-[14px] font-semibold">{formatINR(offer.total_paise)}</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-muted-foreground">Advance ({offer.advance_percent}%)</dt>
                  <dd className="font-mono">{formatINR(offer.advance_paise)}</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-muted-foreground">Remaining balance ({100 - offer.advance_percent}%)</dt>
                  <dd className="font-mono">{formatINR(offer.balance_paise)}</dd>
                </div>
                {offer.monthly_fee_paise ? (
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-muted-foreground">Monthly service</dt>
                    <dd className="font-mono">{formatINR(offer.monthly_fee_paise)}/month</dd>
                  </div>
                ) : null}
              </dl>

              {items.length > 0 ? (
                <div className="mt-4 rounded-[10px] border border-border bg-surface-muted p-3.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Line items</p>
                  <ul className="mt-2 space-y-2">
                    {items.map((item) => (
                      <li key={item.id} className="flex items-start justify-between gap-3 text-[12px]">
                        <div>
                          <p className="font-medium">{item.title}</p>
                          {item.description ? <p className="text-[11px] text-muted-foreground">{item.description}</p> : null}
                        </div>
                        {item.amount_paise !== null ? <span className="shrink-0 font-mono">{formatINR(item.amount_paise)}</span> : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </CardBody>
          </Card>

          <div className="grid gap-5 sm:grid-cols-2">
            <Card>
              <CardHeader
                title="Revision policy"
                action={<Badge tone="primary">{config.revisionRounds} rounds</Badge>}
              />
              <CardBody className="space-y-3 pt-4 text-[12px] leading-relaxed text-muted-foreground">
                <p>{config.revisionDefinition}</p>
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <span>Additional revision round</span>
                  <span className="font-mono text-foreground">{formatINR(config.additionalRevisionFeePaise)}</span>
                </div>
                <p className="text-[11px]">{config.revisionSubmissionMethod}</p>
                <p className="rounded-[8px] bg-warning-soft px-3 py-2 text-[11px] text-warning">
                  New features and scope changes are quoted separately as change orders — they are not
                  counted as revisions.
                </p>
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="Project timeline" action={<Clock3 className="size-4 text-muted-foreground" aria-hidden />} />
              <CardBody className="space-y-3 pt-4 text-[12.5px] leading-relaxed text-muted-foreground">
                <p className="text-foreground">{offer.timeline ?? "Timeline to be agreed after kick-off."}</p>
                <Separator />
                <div className="flex items-start gap-2">
                  <CalendarDays className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  <p className="text-[11.5px]">{config.deliveryConditions}</p>
                </div>
                <p className="text-[11px]">
                  Delivery estimates begin after the signed agreement, verified advance payment and
                  required client inputs.
                </p>
              </CardBody>
            </Card>
          </div>

          {contract ? (
            <Card>
              <CardHeader title="Agreement record" description="This record is generated from the agreement snapshot." />
              <CardBody className="space-y-2 pt-4 text-[12px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Contract</span>
                  <span className="font-mono text-[11px]">{contract.contract_number}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Status</span>
                  <StatusBadge status={contract.status} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Version</span>
                  <span>v{contract.version}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Content hash</span>
                  <span className="max-w-[190px] truncate font-mono text-[10px]">{contract.content_hash}</span>
                </div>
                {clientSignature ? (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Signed</span>
                    <span>{formatDateTime(clientSignature.signed_at)}</span>
                  </div>
                ) : null}
                {contract.status === "executed" ? (
                  <Link prefetch={false} href={`/api/contracts/${contract.id}/pdf`} className="mt-1 inline-flex text-[11.5px] font-medium text-primary hover:underline">
                    Download executed PDF
                  </Link>
                ) : null}
              </CardBody>
            </Card>
          ) : null}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Card className="overflow-hidden border-primary/20">
            <div className="bg-secondary px-5 py-4 text-secondary-foreground">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#e8b795]">
                Offer summary
              </p>
              <p className="mt-2 font-display text-[28px] leading-none">{formatINR(offer.total_paise)}</p>
              <p className="mt-1.5 text-[11px] text-secondary-foreground/70">
                {formatINR(offer.advance_paise)} advance · {formatINR(offer.balance_paise)} on delivery
              </p>
            </div>
            <CardBody className="pt-4">
              <ContractJourney
                offer={{
                  id: offer.id,
                  status: offer.status,
                  title: offer.title,
                  reference: offer.reference,
                  advancePaise: offer.advance_paise,
                }}
                contract={
                  contract
                    ? {
                        id: contract.id,
                        status: contract.status,
                        version: contract.version,
                        contentHash: contract.content_hash,
                        snapshot: contract.content_snapshot,
                        executedAt: contract.executed_at,
                      }
                    : null
                }
                payment={payment ? { id: payment.id, status: payment.status } : null}
                paymentsConfigured={isRazorpayConfigured()}
                providerSignatoryName={providerSignatoryName}
                defaultSignerName={
                  clientSignature?.signer_name ?? workspace.profile.full_name ?? ""
                }
              />
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-2.5 text-[11.5px] text-muted-foreground">
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
                The agreement binds to the exact version shown here.
              </p>
              <p className="flex items-start gap-2">
                <RefreshCw className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
                Material changes require a new version and fresh acceptance.
              </p>
              <p className="flex items-start gap-2">
                <FileText className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
                Need a change? Contact your project team before signing.
              </p>
              <p className="border-t border-border pt-2.5 text-[10px]">
                Questions? {company.supportEmail}
              </p>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
