import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  FileSignature,
  FileText,
  FolderKanban,
  Plus,
  ReceiptText,
} from "lucide-react";
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PageHeader,
  StatusBadge,
  buttonStyles,
  cn,
} from "@meninges/ui";
import { formatINR } from "@meninges/db";
import type { Client, Contract, Offer, Payment } from "@meninges/db";
import { requireAdminSession } from "@/lib/session";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

type OfferRow = Offer & { clients: { business_name: string } | null };
type ContractRow = Contract & { clients: { business_name: string } | null; offers: { title: string } | null };
type PaymentRow = Payment & { clients: { business_name: string } | null };

export default async function AdminDashboardPage() {
  const { db: admin } = await requireAdminSession();

  const [
    clientsResult,
    projectsResult,
    offersResult,
    contractsResult,
    paymentsResult,
    recentOffers,
    recentContracts,
  ] = await Promise.all([
    admin.from("clients").select("id", { count: "exact", head: true }),
    admin.from("projects").select("id", { count: "exact", head: true }),
    admin.from("offers").select("id", { count: "exact", head: true }).in("status", ["sent", "viewed"]),
    admin.from("contracts").select("id", { count: "exact", head: true }).in("status", ["published", "viewed", "awaiting_signature"]),
    admin.from("payments").select("*").in("status", ["pending", "processing"]).returns<Payment[]>(),
    admin
      .from("offers")
      .select("*, clients(business_name)")
      .order("created_at", { ascending: false })
      .limit(5)
      .returns<OfferRow[]>(),
    admin
      .from("contracts")
      .select("*, clients(business_name), offers(title)")
      .order("created_at", { ascending: false })
      .limit(5)
      .returns<ContractRow[]>(),
  ]);

  const pendingPayments = paymentsResult.data ?? [];
  const pendingAmount = pendingPayments.reduce((sum, payment) => sum + payment.amount_paise, 0);

  const stats = [
    { label: "Clients", value: clientsResult.count ?? 0, icon: Building2, href: "/clients" },
    { label: "Projects", value: projectsResult.count ?? 0, icon: FolderKanban, href: "/clients" },
    { label: "Offers awaiting review", value: offersResult.count ?? 0, icon: FileText, href: "/offers" },
    { label: "Contracts unsigned", value: contractsResult.count ?? 0, icon: FileSignature, href: "/contracts" },
  ];

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Internal administration"
        title="Workspace overview."
        description="Clients, proposals, agreements and payment state across Meninges Labs."
        actions={
          <Link href="/offers/new" className={buttonStyles({ size: "sm" })}>
            <Plus className="size-3.5" aria-hidden />
            New offer
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link
            key={label}
            href={href}
            className="group rounded-[14px] border border-border bg-surface p-4 shadow-card transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lift"
          >
            <div className="flex items-start justify-between">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
              <Icon className="size-4 text-muted-foreground/60" aria-hidden />
            </div>
            <p className="mt-2.5 font-display text-[30px] leading-none">{value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader
            title="Recent offers"
            action={<Link href="/offers" className="text-[11.5px] font-medium text-primary hover:underline">All offers</Link>}
          />
          <CardBody className="pt-3">
            {(recentOffers.data ?? []).length === 0 ? (
              <EmptyState
                compact
                icon={<FileText className="size-5" aria-hidden />}
                title="No offers yet"
                description="Create the first proposal to get started."
                action={<Link href="/offers/new" className={buttonStyles({ size: "sm" })}>Create offer</Link>}
              />
            ) : (
              <ul className="divide-y divide-border">
                {(recentOffers.data ?? []).map((offer) => (
                  <li key={offer.id}>
                    <Link href={`/offers/${offer.id}`} className="flex items-center gap-3 py-2.5 transition-colors hover:bg-surface-muted">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-medium">{offer.title}</p>
                        <p className="truncate text-[10.5px] text-muted-foreground">
                          {offer.clients?.business_name ?? "Unassigned"} · {offer.reference} · {formatDate(offer.created_at)}
                        </p>
                      </div>
                      <span className="font-mono text-[11px]">{formatINR(offer.total_paise)}</span>
                      <StatusBadge status={offer.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Payment pipeline" action={<ReceiptText className="size-4 text-muted-foreground" aria-hidden />} />
          <CardBody className="pt-4">
            <div className="rounded-[11px] bg-surface-muted px-4 py-3">
              <p className="text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">Pending value</p>
              <p className="mt-1 font-display text-[26px] leading-none">{formatINR(pendingAmount)}</p>
              <p className="mt-1 text-[10.5px] text-muted-foreground">{pendingPayments.length} pending or processing payments</p>
            </div>
            <ul className="mt-3 divide-y divide-border">
              {pendingPayments.slice(0, 4).map((payment) => (
                <li key={payment.id} className="flex items-center justify-between gap-3 py-2 text-[11.5px]">
                  <span className="capitalize text-muted-foreground">{payment.payment_type.replaceAll("_", " ")}</span>
                  <span className="font-mono">{formatINR(payment.amount_paise)}</span>
                  <StatusBadge status={payment.status} className="px-1.5 py-0 text-[9px]" />
                </li>
              ))}
              {pendingPayments.length === 0 ? (
                <li className="py-3 text-[11.5px] text-muted-foreground">No pending payments.</li>
              ) : null}
            </ul>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader
          title="Recent agreements"
          action={<Link href="/contracts" className="text-[11.5px] font-medium text-primary hover:underline">All contracts</Link>}
        />
        <CardBody className="pt-3">
          {(recentContracts.data ?? []).length === 0 ? (
            <p className="py-4 text-center text-[12px] text-muted-foreground">No agreements published yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {(recentContracts.data ?? []).map((contract) => (
                <li key={contract.id}>
                  <Link href={`/contracts/${contract.id}`} className="flex flex-wrap items-center gap-3 py-2.5 transition-colors hover:bg-surface-muted">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium">
                        {contract.offers?.title ?? "Agreement"} · v{contract.version}
                      </p>
                      <p className="truncate font-mono text-[10px] text-muted-foreground">
                        {contract.contract_number} · {contract.clients?.business_name ?? "—"}
                      </p>
                    </div>
                    <StatusBadge status={contract.status} />
                    <ArrowUpRight className="size-3.5 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { href: "/offers/new", label: "Create offer", icon: Plus },
          { href: "/offers", label: "Review offers", icon: FileText },
          { href: "/contracts", label: "Agreement status", icon: FileSignature },
          { href: "/clients", label: "Client directory", icon: Building2 },
        ].map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn("flex items-center gap-2 rounded-[11px] border border-border bg-surface px-3 py-2.5 text-[11.5px] font-medium transition-colors hover:border-border-strong")}
          >
            <Icon className="size-3.5 text-muted-foreground" aria-hidden />
            {label}
            <ArrowRight className="ml-auto size-3 text-muted-foreground/60" aria-hidden />
          </Link>
        ))}
      </div>
    </div>
  );
}
