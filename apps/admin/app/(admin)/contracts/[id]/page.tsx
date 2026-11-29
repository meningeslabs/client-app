import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  PageHeader,
  StatusBadge,
} from "@meninges/ui";
import { formatINR } from "@meninges/db";
import type { Contract, ContractAuditEvent, ContractSignature } from "@meninges/db";
import { requireAdminSession } from "@/lib/session";
import { formatDate, formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Contract" };
export const dynamic = "force-dynamic";

export default async function AdminContractDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db: admin } = await requireAdminSession();

  const { data: contract } = await admin.from("contracts").select("*").eq("id", id).maybeSingle<Contract>();
  if (!contract) notFound();

  const [{ data: signatures }, { data: events }, { data: client }, { data: offer }] = await Promise.all([
    admin.from("contract_signatures").select("*").eq("contract_id", id).order("signed_at", { ascending: true }).returns<ContractSignature[]>(),
    admin.from("contract_audit_events").select("*").eq("contract_id", id).order("created_at", { ascending: true }).returns<ContractAuditEvent[]>(),
    admin.from("clients").select("*").eq("id", contract.client_id).maybeSingle<{ id: string; business_name: string }>(),
    admin.from("offers").select("id,reference,title").eq("id", contract.offer_id).maybeSingle<{ id: string; reference: string; title: string }>(),
  ]);

  const snapshot = contract.content_snapshot;
  const provider = signatures?.find((signature) => signature.signer_role === "provider");
  const clientSignature = signatures?.find((signature) => signature.signer_role === "client");

  return (
    <div className="animate-fade-up">
      <PageHeader
        back={<Link href="/contracts" className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" aria-hidden /> All contracts</Link>}
        eyebrow={`${contract.contract_number} · Version ${contract.version}`}
        title={offer?.title ?? "Agreement"}
        description={`${client?.business_name ?? "—"} · ${snapshot.client.authorizedName}`}
        actions={<StatusBadge status={contract.status} />}
      />

      <div className="mb-5 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Agreement record" />
          <CardBody className="grid gap-3 pt-4 text-[12px] sm:grid-cols-2">
            <div>
              <p className="text-muted-foreground">Offer</p>
              <Link href={`/offers/${offer?.id ?? ""}`} className="font-medium text-primary hover:underline">
                {offer?.reference ?? "—"}
              </Link>
            </div>
            <div>
              <p className="text-muted-foreground">Version</p>
              <p className="font-medium">v{contract.version}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Published</p>
              <p className="font-medium">{formatDateTime(contract.published_at)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Executed</p>
              <p className="font-medium">{formatDateTime(contract.executed_at)}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-muted-foreground">Document hash (SHA-256)</p>
              <p className="mt-1 break-all rounded-[8px] bg-surface-muted px-3 py-2 font-mono text-[10px]">{contract.content_hash}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Total contract value</p>
              <p className="font-mono font-medium">{formatINR(snapshot.pricing.totalPaise)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Advance</p>
              <p className="font-mono font-medium">{formatINR(snapshot.pricing.advancePaise)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Revision rounds</p>
              <p className="font-medium">{snapshot.revisions.includedRounds}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Additional round</p>
              <p className="font-mono font-medium">{formatINR(snapshot.revisions.additionalRoundFeePaise)}</p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Signature evidence" action={<ShieldCheck className="size-4 text-success" aria-hidden />} />
          <CardBody className="space-y-4 pt-4">
            {[provider, clientSignature].filter(Boolean).map((signature) => (
              <div key={signature!.id} className="rounded-[10px] border border-border p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[12px] font-medium">{signature!.signer_name}</p>
                    <p className="text-[10.5px] text-muted-foreground">{signature!.signer_email}</p>
                  </div>
                  <Badge tone={signature!.signer_role === "client" ? "success" : "neutral"}>
                    {signature!.signer_role}
                  </Badge>
                </div>
                <dl className="mt-2 space-y-1 text-[10.5px]">
                  <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Method</dt><dd className="text-right">{signature!.authentication_method.replaceAll("_", " ")}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Signed</dt><dd className="text-right">{formatDateTime(signature!.signed_at)}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Consent</dt><dd className="text-right">{signature!.consent_given ? "Given" : "Not applicable (inserted image)"}</dd></div>
                </dl>
              </div>
            ))}
            {!signatures?.length ? <p className="text-[12px] text-muted-foreground">No signature records.</p> : null}
            <p className="text-[10px] leading-relaxed text-muted-foreground">
              The provider signature is an inserted image and is distinguished from the client&apos;s
              authenticated electronic signature.
            </p>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Agreement clauses" description={`${snapshot.clauses.length} clauses · template ${snapshot.template} v${snapshot.templateVersion}`} />
          <CardBody className="pt-3">
            <div className="divide-y divide-border">
              {snapshot.clauses.map((clause) => (
                <details key={clause.number} className="group py-2.5">
                  <summary className="cursor-pointer list-none text-[12.5px] font-medium [&::-webkit-details-marker]:hidden">
                    <span className="text-muted-foreground">{clause.number}.</span> {clause.title}
                  </summary>
                  <div className="mt-1.5 space-y-1.5 pl-4 text-[11.5px] leading-relaxed text-muted-foreground">
                    {clause.body.map((line, index) => <p key={index}>{line}</p>)}
                  </div>
                </details>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Audit trail" description="Append-only, hash-chained events." />
          <CardBody className="pt-3">
            {!events?.length ? (
              <p className="text-[12px] text-muted-foreground">No audit events.</p>
            ) : (
              <ol className="space-y-3">
                {events.map((event) => (
                  <li key={event.id} className="relative border-l border-border pl-3.5">
                    <span aria-hidden className="absolute -left-1 top-1.5 size-2 rounded-full bg-primary" />
                    <p className="text-[11.5px] font-medium">{event.event_type.replaceAll(".", " · ")}</p>
                    <p className="text-[10px] text-muted-foreground">{formatDateTime(event.created_at)}</p>
                    <p className="mt-0.5 break-all font-mono text-[8.5px] text-muted-foreground/70">{event.event_hash.slice(0, 32)}…</p>
                  </li>
                ))}
              </ol>
            )}
            {contract.status !== "executed" ? (
              <Alert tone="info" className="mt-4">
                This agreement is not executed. The client can review and sign it from their offer page.
              </Alert>
            ) : null}
          </CardBody>
        </Card>
      </div>

      <p className="mt-5 text-center text-[10px] text-muted-foreground">
        Executed {contract.executed_at ? formatDate(contract.executed_at) : "not yet"} · Version {contract.version} is immutable once signed.
      </p>
    </div>
  );
}
