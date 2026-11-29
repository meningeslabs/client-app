import type { Metadata } from "next";
import Link from "next/link";
import { FileText, Plus } from "lucide-react";
import { EmptyState, PageHeader, StatusBadge, buttonStyles, cn } from "@meninges/ui";
import { formatINR } from "@meninges/db";
import type { Offer } from "@meninges/db";
import { requireAdminSession } from "@/lib/session";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Offers" };
export const dynamic = "force-dynamic";

const filters = [
  { key: "all", label: "All" },
  { key: "draft", label: "Draft", statuses: ["draft"] },
  { key: "sent", label: "Sent", statuses: ["sent", "viewed"] },
  { key: "accepted", label: "Accepted", statuses: ["accepted"] },
];

type Row = Offer & { clients: { business_name: string } | null };

export default async function AdminOffersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const params = await searchParams;
  const active = filters.find((filter) => filter.key === params.status) ?? filters[0]!;
  const { db: admin } = await requireAdminSession();

  let query = admin
    .from("offers")
    .select("*, clients(business_name)")
    .order("created_at", { ascending: false });
  if (active.statuses) query = query.in("status", active.statuses);
  const { data: offers } = await query.returns<Row[]>();
  const rows = offers ?? [];

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Offers."
        description="Proposals, pricing and agreement preparation."
        actions={
          <Link href="/offers/new" className={buttonStyles({ size: "sm" })}>
            <Plus className="size-3.5" aria-hidden />
            New offer
          </Link>
        }
      />

      {params.error === "not_found" ? (
        <p className="mb-3 rounded-[9px] border border-error/20 bg-error-soft px-3 py-2 text-[12px] text-error">Offer not found.</p>
      ) : null}

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 scrollbar-slim" role="tablist" aria-label="Filter offers">
        {filters.map((filter) => (
          <Link
            key={filter.key}
            href={filter.key === "all" ? "/offers" : `/offers?status=${filter.key}`}
            role="tab"
            aria-selected={filter.key === active.key}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors",
              filter.key === active.key
                ? "border-secondary bg-secondary text-secondary-foreground"
                : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground",
            )}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-5" aria-hidden />}
          title="No offers in this view"
          description="Create a new proposal or choose a different filter."
          action={<Link href="/offers/new" className={buttonStyles({ size: "sm" })}>Create offer</Link>}
        />
      ) : (
        <div className="overflow-hidden rounded-[14px] border border-border bg-surface shadow-card">
          <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1fr)_0.8fr_0.8fr_0.6fr] gap-3 border-b border-border bg-surface-muted px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground md:grid">
            <span>Offer</span>
            <span>Client</span>
            <span>Total</span>
            <span>Created</span>
            <span className="text-right">Status</span>
          </div>
          <ul className="divide-y divide-border">
            {rows.map((offer) => (
              <li key={offer.id}>
                <Link href={`/offers/${offer.id}`} className="grid gap-2 px-4 py-3 transition-colors hover:bg-surface-muted md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_0.8fr_0.8fr_0.6fr] md:items-center md:gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium">{offer.title}</p>
                    <p className="truncate font-mono text-[10px] text-muted-foreground">{offer.reference}</p>
                  </div>
                  <p className="truncate text-[11.5px] text-muted-foreground">{offer.clients?.business_name ?? "Unassigned"}</p>
                  <p className="font-mono text-[11.5px]">{formatINR(offer.total_paise)}</p>
                  <p className="text-[11px] text-muted-foreground">{formatDate(offer.created_at)}</p>
                  <div className="md:justify-self-end"><StatusBadge status={offer.status} /></div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
