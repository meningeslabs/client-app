import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";
import {
  EmptyState,
  PageHeader,
  StatusBadge,
  buttonStyles,
  cn,
} from "@meninges/ui";
import { getSupabaseServer } from "@meninges/db/server";
import { formatINR, daysUntil } from "@meninges/db";
import type { Contract, Offer } from "@meninges/db";
import { requireWorkspace } from "@/lib/session";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Offers" };
export const dynamic = "force-dynamic";

const filters = [
  { key: "all", label: "All" },
  { key: "sent", label: "Awaiting review", statuses: ["sent", "viewed"] },
  { key: "accepted", label: "Accepted", statuses: ["accepted"] },
  { key: "expired", label: "Expired", statuses: ["expired"] },
];

export default async function OffersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const active = filters.find((filter) => filter.key === params.status) ?? filters[0]!;
  const workspace = await requireWorkspace();
  const supabase = await getSupabaseServer();
  if (!supabase) throw new Error("Database unavailable");

  let query = supabase
    .from("offers")
    .select("*")
    .eq("client_id", workspace.client.id)
    .neq("status", "draft")
    .order("created_at", { ascending: false });
  if (active.statuses) query = query.in("status", active.statuses);

  const [{ data: offers, error }, { data: contracts }] = await Promise.all([
    query.returns<Offer[]>(),
    supabase.from("contracts").select("*").eq("client_id", workspace.client.id).returns<Contract[]>(),
  ]);
  if (error) throw new Error("Unable to load offers");

  const contractByOffer = new Map((contracts ?? []).map((contract) => [contract.offer_id, contract]));
  const rows = offers ?? [];

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Offers."
        description="Review your proposals and project agreements."
      />

      <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1 scrollbar-slim" role="tablist" aria-label="Filter offers">
        {filters.map((filter) => {
          const isActive = filter.key === active.key;
          return (
            <Link
              key={filter.key}
              href={filter.key === "all" ? "/offers" : `/offers?status=${filter.key}`}
              role="tab"
              aria-selected={isActive}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors",
                isActive
                  ? "border-secondary bg-secondary text-secondary-foreground"
                  : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground",
              )}
            >
              {filter.label}
            </Link>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-5" aria-hidden />}
          title={active.key === "all" ? "No offers yet" : `No ${active.label.toLowerCase()} offers`}
          description={
            active.key === "all"
              ? "Your project proposals will appear here when Meninges Labs shares them."
              : "Try another filter or view all offers."
          }
          action={
            active.key !== "all" ? (
              <Link href="/offers" className={buttonStyles({ variant: "outline", size: "sm" })}>
                View all offers
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {rows.map((offer, index) => {
            const contract = contractByOffer.get(offer.id);
            const expiryIn = daysUntil(offer.expiry_date);
            const expired = offer.status === "expired" || (expiryIn !== null && expiryIn < 0 && offer.status !== "accepted");
            return (
              <Link
                key={offer.id}
                href={`/offers/${offer.id}`}
                className="group block rounded-[16px] border border-border bg-surface p-4 shadow-card transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lift animate-fade-up sm:p-5"
                style={{ animationDelay: `${Math.min(index * 40, 200)}ms` }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-[11px] border border-border bg-surface-muted text-secondary transition-colors group-hover:border-primary/20 group-hover:bg-primary-soft group-hover:text-primary">
                      <FileText className="size-[18px]" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-[15px] font-semibold">{offer.title}</h2>
                      <p className="mt-0.5 font-mono text-[10.5px] uppercase tracking-wide text-muted-foreground">
                        {offer.reference} · {formatDate(offer.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <StatusBadge status={expired ? "expired" : offer.status} />
                    {contract ? (
                      <span className="text-[9.5px] uppercase tracking-[0.08em] text-muted-foreground">
                        Agreement {contract.status.replaceAll("_", " ")}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-3.5">
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[11.5px] text-muted-foreground">
                    <span>
                      Total <span className="font-mono font-medium text-foreground">{formatINR(offer.total_paise)}</span>
                    </span>
                    <span>
                      Advance <span className="font-mono text-foreground">{formatINR(offer.advance_paise)}</span>
                    </span>
                    <span>
                      {offer.expiry_date ? `Valid until ${formatDate(offer.expiry_date)}` : "No expiry date"}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary">
                    Review offer <ArrowUpRight className="size-3.5" aria-hidden />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
