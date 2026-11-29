import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileSignature,
  Send,
} from "lucide-react";
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  PageHeader,
  StatusBadge,
  buttonStyles,
} from "@meninges/ui";
import { formatINR, resolveContractConfig } from "@meninges/db";
import type { Contract, Offer, Project } from "@meninges/db";
import { missingCompanyDetails } from "@meninges/db/server";
import { requireAdminSession } from "@/lib/session";
import { formatDate, formatDateTime } from "@/lib/format";
import { publishContract, sendOffer } from "../../actions";
import { OfferEditor } from "./offer-editor";

export const metadata: Metadata = { title: "Offer" };
export const dynamic = "force-dynamic";

export default async function AdminOfferDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; published?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const { db: admin } = await requireAdminSession();

  const { data: offer } = await admin.from("offers").select("*").eq("id", id).maybeSingle<Offer>();
  if (!offer) notFound();

  const [{ data: client }, { data: contracts }, { data: project }] = await Promise.all([
    offer.client_id
      ? admin.from("clients").select("id,business_name").eq("id", offer.client_id).maybeSingle<{ id: string; business_name: string }>()
      : Promise.resolve({ data: null }),
    admin.from("contracts").select("*").eq("offer_id", offer.id).order("version", { ascending: false }).returns<Contract[]>(),
    admin.from("projects").select("*").eq("offer_id", offer.id).maybeSingle<Project>(),
  ]);

  const history = contracts ?? [];
  const latest = history[0];
  const executed = latest?.status === "executed";
  const config = resolveContractConfig(offer.contract_config);
  const missing = missingCompanyDetails();

  return (
    <div className="animate-fade-up">
      <PageHeader
        back={<Link href="/offers" className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" aria-hidden /> All offers</Link>}
        eyebrow={`${offer.reference} · ${client?.business_name ?? "Unassigned"}`}
        title={offer.title}
        description={`Created ${formatDate(offer.created_at)}${offer.expiry_date ? ` · Expires ${formatDate(offer.expiry_date)}` : ""}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={offer.status} />
            {latest ? <Badge tone={executed ? "success" : "warning"}>Agreement {latest.status.replaceAll("_", " ")}</Badge> : null}
          </div>
        }
      />

      {query.error ? <Alert tone="error" className="mb-4">{query.error}</Alert> : null}
      {query.published ? (
        <Alert tone="success" className="mb-4" title="Agreement published">
          Version {latest?.version} is now available to the client for review and signature.
        </Alert>
      ) : null}
      {missing.length ? (
        <Alert tone="warning" className="mb-4" title="Company details required before publishing">
          Missing {missing.join(", ")}. Add these environment variables before the agreement can be issued.
        </Alert>
      ) : null}
      {executed ? (
        <Alert tone="success" className="mb-4" title="Executed agreement is locked">
          The signed agreement is immutable. To change commercial terms, create a new offer or issue a
          revised agreement after cancelling this engagement.
        </Alert>
      ) : null}

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Total", value: formatINR(offer.total_paise) },
          { label: "Advance", value: formatINR(offer.advance_paise) },
          { label: "Balance", value: formatINR(offer.balance_paise) },
          { label: "Monthly", value: offer.monthly_fee_paise ? `${formatINR(offer.monthly_fee_paise)}/mo` : "—" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-[12px] border border-border bg-surface p-3.5 shadow-card">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{stat.label}</p>
            <p className="mt-1.5 font-mono text-[14px] font-medium">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div>
          <OfferEditor
            offer={{
              id: offer.id,
              title: offer.title,
              description: offer.description ?? "",
              projectType: offer.project_type,
              timeline: offer.timeline ?? "",
              expiryDate: offer.expiry_date ?? "",
              amountRupees: offer.amount_paise / 100,
              discountRupees: offer.discount_paise / 100,
              taxRate: offer.tax_rate_percent,
              advancePercent: offer.advance_percent,
              monthlyRupees: (offer.monthly_fee_paise ?? 0) / 100,
              revisionRounds: offer.revision_rounds,
              revisionFeeRupees: offer.additional_revision_fee_paise / 100,
              config: {
                ...config,
                deliverables: (offer.deliverables ?? config.deliverables).join("\n"),
                features: (offer.features ?? config.features).join("\n"),
                exclusions: (offer.exclusions ?? config.exclusions).join("\n"),
              },
            }}
            locked={executed}
          />
        </div>

        <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
          <Card>
            <CardHeader title="Publish & access" description="The client sees the agreement after publication." />
            <CardBody className="space-y-3 pt-4">
              <div className="rounded-[10px] border border-border bg-surface-muted p-3 text-[11px] leading-relaxed text-muted-foreground">
                Publishing generates a versioned, hashed agreement and inserts the Meninges Labs
                representative signature image. The version cannot change after the client signs.
                The advance payment stays locked until signing.
              </div>

              <form action={sendOffer}>
                <input type="hidden" name="offerId" value={offer.id} />
                <button
                  type="submit"
                  className={buttonStyles({ variant: "outline", size: "sm", className: "w-full" })}
                >
                  <Send className="size-3.5" aria-hidden />
                  {offer.status === "draft" ? "Send offer to client" : "Resend offer notification"}
                </button>
              </form>

              <form action={publishContract}>
                <input type="hidden" name="offerId" value={offer.id} />
                <button
                  type="submit"
                  disabled={executed || missing.length > 0}
                  className={buttonStyles({ size: "sm", className: "w-full" })}
                >
                  <FileSignature className="size-3.5" aria-hidden />
                  {latest ? "Publish new agreement version" : "Publish agreement"}
                </button>
              </form>

              <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-muted-foreground">
                <AlertTriangle className="mt-0.5 size-3 shrink-0 text-warning" aria-hidden />
                Publishing a new version cancels an unsigned earlier version. Signed versions always
                remain untouched.
              </p>

              {project ? (
                <div className="border-t border-border pt-3 text-[11.5px]">
                  <p className="text-muted-foreground">Project</p>
                  <Link href={`/clients`} className="mt-0.5 inline-flex items-center gap-1 font-medium text-primary hover:underline">
                    {project.title} <ExternalLink className="size-3" aria-hidden />
                  </Link>
                  <div className="mt-1.5"><StatusBadge status={project.status} /></div>
                </div>
              ) : (
                <p className="border-t border-border pt-3 text-[11px] text-muted-foreground">
                  A project is created when the client accepts the offer.
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Agreement history" />
            <CardBody className="pt-3">
              {history.length === 0 ? (
                <p className="text-[11.5px] text-muted-foreground">No agreement published yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {history.map((contract) => (
                    <li key={contract.id} className="py-2.5">
                      <Link href={`/contracts/${contract.id}`} className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-medium">Version {contract.version}</p>
                          <p className="truncate font-mono text-[9.5px] text-muted-foreground">{contract.content_hash.slice(0, 20)}…</p>
                        </div>
                        <StatusBadge status={contract.status} />
                      </Link>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {contract.executed_at ? `Executed ${formatDateTime(contract.executed_at)}` : `Published ${formatDateTime(contract.published_at)}`}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          {executed ? (
            <Alert tone="success" title="Fully executed">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="size-3.5" aria-hidden /> Signature evidence is recorded in the contract audit trail.</span>
            </Alert>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
