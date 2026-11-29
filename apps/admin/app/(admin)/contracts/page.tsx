import type { Metadata } from "next";
import Link from "next/link";
import { FileSignature } from "lucide-react";
import { EmptyState, PageHeader, StatusBadge, cn } from "@meninges/ui";
import type { Contract } from "@meninges/db";
import { requireAdminSession } from "@/lib/session";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Contracts" };
export const dynamic = "force-dynamic";

const filters = [
  { key: "all", label: "All" },
  { key: "unsigned", label: "Awaiting signature", statuses: ["published", "viewed", "awaiting_signature"] },
  { key: "executed", label: "Executed", statuses: ["executed"] },
  { key: "cancelled", label: "Cancelled", statuses: ["cancelled"] },
];

type Row = Contract & { clients: { business_name: string } | null; offers: { title: string } | null };

export default async function AdminContractsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const active = filters.find((filter) => filter.key === params.status) ?? filters[0]!;
  const { db: admin } = await requireAdminSession();

  let query = admin
    .from("contracts")
    .select("*, clients(business_name), offers(title)")
    .order("created_at", { ascending: false });
  if (active.statuses) query = query.in("status", active.statuses);
  const { data } = await query.returns<Row[]>();
  const rows = data ?? [];

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Contracts."
        description="Versioned agreements, signature evidence and audit trails."
      />

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 scrollbar-slim" role="tablist" aria-label="Filter contracts">
        {filters.map((filter) => (
          <Link
            key={filter.key}
            href={filter.key === "all" ? "/contracts" : `/contracts?status=${filter.key}`}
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
          icon={<FileSignature className="size-5" aria-hidden />}
          title="No agreements in this view"
          description="Publish an agreement from an offer to see it here."
        />
      ) : (
        <div className="overflow-hidden rounded-[14px] border border-border bg-surface shadow-card">
          <div className="hidden grid-cols-[1.6fr_1fr_0.7fr_0.8fr_0.6fr] gap-3 border-b border-border bg-surface-muted px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground md:grid">
            <span>Agreement</span>
            <span>Client</span>
            <span>Version</span>
            <span>Created</span>
            <span className="text-right">Status</span>
          </div>
          <ul className="divide-y divide-border">
            {rows.map((contract) => (
              <li key={contract.id}>
                <Link href={`/contracts/${contract.id}`} className="grid gap-2 px-4 py-3 transition-colors hover:bg-surface-muted md:grid-cols-[1.6fr_1fr_0.7fr_0.8fr_0.6fr] md:items-center md:gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium">{contract.offers?.title ?? "Agreement"}</p>
                    <p className="truncate font-mono text-[9.5px] text-muted-foreground">{contract.contract_number}</p>
                  </div>
                  <p className="truncate text-[11.5px] text-muted-foreground">{contract.clients?.business_name ?? "—"}</p>
                  <p className="text-[11.5px]">v{contract.version}</p>
                  <p className="text-[11px] text-muted-foreground">{formatDate(contract.created_at)}</p>
                  <div className="md:justify-self-end"><StatusBadge status={contract.status} /></div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
